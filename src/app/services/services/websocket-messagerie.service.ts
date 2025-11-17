import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { WebSocketMessageDto } from '../models/websocket-message-dto';
import { MessageDto } from '../models/message-dto';
import { AuthService } from '../auth-wrapper-service';
import { Client, Message, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

@Injectable({
  providedIn: 'root'
})
export class WebsocketMessagerieService {
  private stompClient: Client | null = null;
  private messageSubject = new Subject<MessageDto>();
  private isConnected = new BehaviorSubject<boolean>(false);
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private isBrowser: boolean;
  private reconnectTimeout: any;
  private currentUser: any;
  private subscriptions: StompSubscription[] = [];

  constructor(
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: any
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
    if (this.isBrowser) {
      this.loadCurrentUser();
      this.initializeWebSocket();
    }
  }

  private loadCurrentUser(): void {
    this.currentUser = this.authService.getUser();
    console.log('👤 Current user for WebSocket:', this.currentUser);
  }

  private initializeWebSocket(): void {
    if (!this.isBrowser) return;

    try {
      console.log('🔄 Initializing STOMP WebSocket connection...');

      // Créer le client STOMP
      this.stompClient = new Client({
        webSocketFactory: () => {
          return new SockJS('http://localhost:8089/api/v1/ws') as any;
        },
        reconnectDelay: 5000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        debug: (str) => {
          console.log('🔍 STOMP Debug:', str);
        },
        onConnect: (frame) => {
          console.log('✅ STOMP connected successfully', frame);
          this.isConnected.next(true);
          this.reconnectAttempts = 0;
          this.subscribeToMessages();
        },
        onStompError: (frame) => {
          console.error('❌ STOMP error:', frame);
          this.isConnected.next(false);
        },
        onWebSocketClose: (event) => {
          console.log('🔌 WebSocket disconnected:', event);
          this.isConnected.next(false);
          this.handleReconnection();
        },
        onWebSocketError: (error) => {
          console.error('❌ WebSocket error:', error);
          this.isConnected.next(false);
        }
      });

      // Activer la connexion
      this.stompClient.activate();

    } catch (error) {
      console.error('❌ Error initializing STOMP WebSocket:', error);
      this.handleReconnection();
    }
  }

  private subscribeToMessages(): void {
    if (!this.stompClient || !this.currentUser?.email) {
      console.warn('⚠️ Cannot subscribe: STOMP client not ready or no email');
      return;
    }

    try {
      // S'abonner aux messages privés de l'utilisateur (utiliser email au lieu de username)
      const subscription = this.stompClient.subscribe(
        `/user/${this.currentUser.email}/queue/messages`,
        (message: Message) => {
          console.log('📨 STOMP message received:', message);
          try {
            const messageDto: WebSocketMessageDto = JSON.parse(message.body);
            console.log('📨 Parsed message:', messageDto);
            
            // Si c'est un nouveau message, l'émettre
            if (messageDto.type === 'NEW_MESSAGE' && messageDto.message) {
              this.messageSubject.next(messageDto.message);
            }
          } catch (error) {
            console.error('❌ Error parsing message:', error);
          }
        }
      );

      this.subscriptions.push(subscription);
      console.log('✅ Subscribed to user messages queue');

      // Envoyer un message de test
      this.sendTestPing();

    } catch (error) {
      console.error('❌ Error subscribing to messages:', error);
    }
  }

  private sendTestPing(): void {
    if (this.stompClient?.connected) {
      try {
        this.stompClient.publish({
          destination: '/app/chat.ping',
          body: JSON.stringify({
            userId: this.currentUser?.id,
            timestamp: new Date().toISOString()
          })
        });
        console.log('📤 Test ping sent');
      } catch (error) {
        console.error('❌ Error sending test ping:', error);
      }
    }
  }

  sendMessage(destination: string, message: any): void {
    if (this.stompClient?.connected) {
      try {
        // Ajouter l'ID utilisateur si disponible
        if (this.currentUser?.employeeId && !message.senderId) {
          message.senderId = this.currentUser.employeeId;
        }

        this.stompClient.publish({
          destination: destination,
          body: JSON.stringify(message)
        });
        console.log('📤 STOMP message sent to', destination, ':', message);
      } catch (error) {
        console.error('❌ Error sending STOMP message:', error);
      }
    } else {
      console.warn('⚠️ STOMP not connected, cannot send message');
    }
  }

  // Méthode spécifique pour envoyer des messages de chat
  sendChatMessage(content: string, conversationId: number): void {
    if (!this.currentUser?.employeeId) {
      console.error('❌ No current user or employee ID for sending chat message');
      return;
    }

    const chatMessage = {
      content: content,
      conversationId: conversationId,
      senderId: this.currentUser.employeeId,
      timestamp: new Date().toISOString()
    };

    this.sendMessage('/app/chat.send', chatMessage);
  }

  // Envoyer un indicateur de frappe
  sendTypingIndicator(conversationId: number, isTyping: boolean): void {
    if (!this.currentUser?.employeeId) return;

    const typingMessage = {
      conversationId: conversationId,
      userId: this.currentUser.employeeId,
      isTyping: isTyping
    };

    this.sendMessage('/app/chat.typing', typingMessage);
  }

  private handleReconnection(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);

    console.log(`🔄 Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`);

    this.reconnectTimeout = setTimeout(() => {
      this.initializeWebSocket();
    }, delay);
  }

  getMessages(): Observable<MessageDto> {
    return this.messageSubject.asObservable();
  }

  isWebSocketConnected(): Observable<boolean> {
    return this.isConnected.asObservable();
  }

  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }
    
    // Désabonner de tous les topics
    this.subscriptions.forEach(sub => {
      try {
        sub.unsubscribe();
      } catch (error) {
        console.warn('⚠️ Error unsubscribing:', error);
      }
    });
    this.subscriptions = [];

    if (this.stompClient) {
      this.stompClient.deactivate();
      this.stompClient = null;
      console.log('🔌 STOMP manually disconnected');
    }
  }

  reconnect(): void {
    this.disconnect();
    this.reconnectAttempts = 0;
    setTimeout(() => {
      this.loadCurrentUser();
      this.initializeWebSocket();
    }, 1000);
  }

  // Getter pour l'état actuel de connexion
  get connectionState(): string {
    if (!this.stompClient) return 'DISCONNECTED';
    return this.stompClient.connected ? 'CONNECTED' : 'DISCONNECTED';
  }

  // Vérifier si le client est connecté
  get isClientConnected(): boolean {
    return this.stompClient?.connected || false;
  }
}
