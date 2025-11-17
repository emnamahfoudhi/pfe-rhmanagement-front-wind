// unread-messages.service.ts
import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Subscription } from 'rxjs';
import { MessagerieService } from './messagerie.service';
import { WebsocketMessagerieService } from './websocket-messagerie.service';
import { AuthService } from '../auth-wrapper-service';
import { MessageDto } from '../models/message-dto';

@Injectable({
  providedIn: 'root'
})
export class UnreadMessagesService implements OnDestroy {
  private unreadCountSubject = new BehaviorSubject<number>(0);
  public unreadCount$ = this.unreadCountSubject.asObservable();

  private subscriptions: Subscription[] = [];
  private currentUser: any;

  constructor(
    private messagerieService: MessagerieService,
    private websocketService: WebsocketMessagerieService,
    private authService: AuthService
  ) {
    this.loadCurrentUser();
    this.initializeUnreadCount();
    this.setupWebSocketListener();
  }

  private loadCurrentUser(): void {
    this.currentUser = this.authService.getUser();
    console.log('👤 Current user for UnreadMessagesService:', this.currentUser);
  }

  private initializeUnreadCount(): void {
    this.messagerieService.getUnreadConversationsCount({}).subscribe({
      next: (count) => {
        console.log('📊 Initial unread count from backend:', count);
        this.unreadCountSubject.next(count);
      },
      error: (error) => {
        console.error('❌ Error loading unread count:', error);
        this.unreadCountSubject.next(0);
      }
    });
  }

  private setupWebSocketListener(): void {
    const messageSub = this.websocketService.getMessages().subscribe({
      next: (message: MessageDto) => {
        if (message && !this.isCurrentUserMessage(message)) {
          console.log('📨 New message from WebSocket, incrementing count');
          this.incrementUnreadCount();
        } else {
          console.log('📨 Message from current user, ignoring:', message);
        }
      }
    });

    this.subscriptions.push(messageSub);
  }

  private isCurrentUserMessage(message: MessageDto): boolean {
    if (!this.currentUser || !message.sender) {
      console.log('❌ Cannot determine message owner - missing user or sender');
      return false;
    }

    // Vérification détaillée pour le debugging
    const currentUserId = this.currentUser.id;
    const senderId = message.sender.id;
    const isCurrentUser = currentUserId === senderId;

    console.log('🔍 Message ownership check:', {
      currentUserId,
      senderId,
      isCurrentUser,
      currentUser: this.currentUser,
      sender: message.sender
    });

    return isCurrentUser;
  }

  public incrementUnreadCount(): void {
    const currentCount = this.unreadCountSubject.value;
    this.unreadCountSubject.next(currentCount + 1);
    console.log('➕ Unread count incremented to:', currentCount + 1);
  }

  public decrementUnreadCount(): void {
    const currentCount = this.unreadCountSubject.value;
    const newCount = Math.max(0, currentCount - 1);
    this.unreadCountSubject.next(newCount);
    console.log('➖ Unread count decremented to:', newCount);
  }

  public resetUnreadCount(): void {
    this.unreadCountSubject.next(0);
    console.log('🔄 Unread count reset to 0');
  }

  public refreshUnreadCount(): void {
    console.log('🔄 Refreshing unread count from server');
    this.initializeUnreadCount();
  }

  public getCurrentCount(): number {
    return this.unreadCountSubject.value;
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
}
