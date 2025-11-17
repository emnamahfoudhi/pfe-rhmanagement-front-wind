import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { MessagerieService } from '../../../../services/services/messagerie.service';
import { WebsocketMessagerieService } from '../../../../services/services/websocket-messagerie.service';
import { ConversationDto } from '../../../../services/models/conversation-dto';
import { MessageDto } from '../../../../services/models/message-dto';
import { MessageCreateDto } from '../../../../services/models/message-create-dto';
import { WebSocketMessageDto } from '../../../../services/models/websocket-message-dto';
import { AuthService } from '../../../../services/auth-wrapper-service';

@Component({
  selector: 'app-employee-messagerie',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employee-messagerie.component.html',
  styleUrls: ['./employee-messagerie.component.css'],
})
export class EmployeeMessagerieComponent
  implements OnInit, OnDestroy, AfterViewChecked
{
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  conversations: ConversationDto[] = [];
  selectedConversation: ConversationDto | null = null;
  messages: MessageDto[] = [];

  newMessage = '';
  currentUser: any;

  loading = false;
  sending = false;
  isWebSocketConnected = false;

  // Upload fichiers
  selectedFiles: File[] = [];
  uploadingFiles = false;

  // Scroll management
  private shouldScrollToBottom = true;

  private subscriptions: Subscription[] = [];

  constructor(
    private messagerieService: MessagerieService,
    private websocketService: WebsocketMessagerieService,
    private authService: AuthService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadConversations();
    this.setupWebSocket();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  ngAfterViewChecked(): void {
    // Ne scroller vers le bas que si nécessaire
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  private loadCurrentUser(): void {
    this.currentUser = this.authService.getUser();
  }

  private loadConversations(): void {
    this.loading = true;
    this.messagerieService
      .getUserConversations({
        page: 0,
        size: 50,
      })
      .subscribe({
        next: (response) => {
          this.conversations = response.content || [];

          // 🔍 DEBUG: Afficher compteurs
          console.log('📊 Conversations chargées:', this.conversations.length);
          this.conversations.forEach((conv) => {
            console.log(
              `  - Conversation ${conv.id}: unreadCount = ${
                conv.unreadCount
              }, lastMessage = ${
                conv.lastMessage?.content?.substring(0, 30) || 'null'
              }`
            );
          });

          // Auto-select first conversation if exists
          if (this.conversations.length > 0 && !this.selectedConversation) {
            this.selectConversation(this.conversations[0]);
          }
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading conversations:', error);
          this.loading = false;
        },
      });
  }

  private setupWebSocket(): void {
    const messageSub = this.websocketService.getMessages().subscribe({
      next: (message) => {
        if (message) {
          this.handleNewMessage(message);
        }
      },
    });

    const connectionSub = this.websocketService
      .isWebSocketConnected()
      .subscribe({
        next: (connected) => {
          this.isWebSocketConnected = connected;
          console.log('🌐 WebSocket connection status:', connected);
        },
      });

    this.subscriptions.push(messageSub, connectionSub);
  }

  private handleNewMessage(message: MessageDto): void {
    console.log('📨 Handling WebSocket message:', message);

    // Vérifier si le message appartient à la conversation sélectionnée
    if (
      this.selectedConversation &&
      message.conversationId === this.selectedConversation.id
    ) {
      // Ajouter le message à la liste si ce n'est pas un doublon
      const exists = this.messages.some((m) => m.id === message.id);
      if (!exists) {
        this.messages.push(message); // Ajouter à la fin pour ordre chronologique
        console.log('✅ New message added to conversation');
        this.shouldScrollToBottom = true; // Scroll pour nouveau message WebSocket

        // Charger les documents pour ce message
        if (message.id) {
          this.http
            .get<any[]>(
              `http://localhost:8089/api/v1/documents/messages/${message.id}`
            )
            .subscribe({
              next: (documents) => {
                (message as any).attachments = documents;
                console.log(
                  '📎 Documents chargés pour message WebSocket:',
                  documents.length
                );
              },
              error: (error) => {
                console.error(
                  '❌ Erreur chargement documents message WebSocket:',
                  error
                );
              },
            });
        }

        // Marquer comme lu si l'utilisateur ne l'a pas envoyé
        if (!this.isCurrentUser(message.sender)) {
          this.markConversationAsRead(this.selectedConversation.id!);
        }
      }
    }

    // Mettre à jour la conversation dans la liste
    const conversation = this.conversations.find(
      (c) => c.id === message.conversationId
    );
    if (conversation) {
      conversation.lastMessage = message;
      conversation.lastMessageAt = message.createdDate;

      // NE PAS incrémenter le compteur ici car le backend l'a déjà fait
      // Recharger les conversations pour obtenir le bon compteur
      if (
        !this.isCurrentUser(message.sender) &&
        (!this.selectedConversation ||
          this.selectedConversation.id !== conversation.id)
      ) {
        // Le compteur sera mis à jour au prochain rechargement
        this.loadConversations();
      }

      // Trier les conversations par date de dernier message
      this.conversations.sort((a, b) => {
        const dateA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const dateB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return dateB - dateA;
      });
    }
  }

  selectConversation(conversation: ConversationDto): void {
    this.selectedConversation = conversation;
    this.shouldScrollToBottom = true; // Scroll au changement de conversation
    this.loadMessages(conversation.id!);
    this.markConversationAsRead(conversation.id!);
  }

  private loadMessages(conversationId: number): void {
    this.loading = true;
    this.messagerieService
      .getConversationMessages({
        conversationId,
        page: 0,
        size: 100,
      })
      .subscribe({
        next: (response) => {
          // Inverser l'ordre pour afficher les messages du plus ancien au plus récent
          this.messages = (response.content || []).reverse();

          // Charger les documents pour chaque message
          this.messages.forEach((message) => {
            if (message.id) {
              this.http
                .get<any[]>(
                  `http://localhost:8089/api/v1/documents/messages/${message.id}`
                )
                .subscribe({
                  next: (documents) => {
                    (message as any).attachments = documents;
                  },
                  error: (error) => {
                    console.error(
                      `Erreur chargement documents pour message ${message.id}:`,
                      error
                    );
                  },
                });
            }
          });

          this.loading = false;
          console.log('✅ Messages loaded:', this.messages.length);
          this.shouldScrollToBottom = true; // Scroll après chargement messages
        },
        error: (error) => {
          console.error('❌ Error loading messages:', error);
          this.loading = false;
        },
      });
  }

  sendMessage(): void {
    // Vérifier qu'il y a du contenu (texte ou fichiers)
    if (
      (!this.newMessage.trim() && this.selectedFiles.length === 0) ||
      !this.selectedConversation ||
      this.sending
    ) {
      return;
    }

    this.sending = true;
    const messageContent =
      this.newMessage.trim() ||
      (this.selectedFiles.length > 0 ? '[Fichier(s) joint(s)]' : '');
    const hasFiles = this.selectedFiles.length > 0;

    const messageCreateDto: MessageCreateDto = {
      content: messageContent,
      conversationId: this.selectedConversation.id,
      messageType: hasFiles ? 'FILE' : 'TEXT',
    };

    this.messagerieService
      .sendMessage({
        body: messageCreateDto,
      })
      .subscribe({
        next: (message) => {
          this.newMessage = '';

          // Vérifier si le message n'existe pas déjà (peut arriver avec WebSocket)
          const exists = this.messages.some((m) => m.id === message.id);
          if (!exists) {
            this.messages.push(message); // Ajouter à la fin pour ordre chronologique
          }

          if (this.selectedConversation) {
            this.selectedConversation.lastMessage = message;
            this.selectedConversation.lastMessageAt = message.createdDate;

            // Mettre à jour la conversation dans la liste
            const conv = this.conversations.find(
              (c) => c.id === this.selectedConversation!.id
            );
            if (conv) {
              conv.lastMessage = message;
              conv.lastMessageAt = message.createdDate;
            }
          }

          console.log('✅ Message sent successfully');

          // Upload des fichiers si présents
          if (hasFiles && message.id) {
            this.uploadFilesForMessage(message.id);
          } else {
            this.sending = false;
          }

          this.shouldScrollToBottom = true; // Scroll après envoi message
        },
        error: (error) => {
          console.error('❌ Error sending message:', error);
          this.sending = false;
        },
      });
  }

  private markConversationAsRead(conversationId: number): void {
    this.messagerieService
      .markConversationAsRead({
        conversationId,
      })
      .subscribe({
        next: () => {
          if (this.selectedConversation) {
            this.selectedConversation.unreadCount = 0;
          }

          const conversation = this.conversations.find(
            (c) => c.id === conversationId
          );
          if (conversation) {
            conversation.unreadCount = 0;
          }
        },
        error: (error) => {
          console.error('Error marking conversation as read:', error);
        },
      });
  }

  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        setTimeout(() => {
          this.messagesContainer.nativeElement.scrollTop =
            this.messagesContainer.nativeElement.scrollHeight;
        }, 100);
      }
    } catch (err) {
      console.error('❌ Error scrolling to bottom:', err);
    }
  }

  formatTime(dateString: string | null | undefined): string {
    if (!dateString) return '';
    return new Date(dateString).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  formatMessageTime(dateString: string | null | undefined): string {
    if (!dateString) return '';

    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } else {
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
      });
    }
  }

  // Formater date et heure complète pour afficher au-dessus des messages
  formatMessageDateTime(dateString: string | null | undefined): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Si c'est aujourd'hui
    if (date.toDateString() === today.toDateString()) {
      return (
        "Aujourd'hui à " +
        date.toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    }
    // Si c'est hier
    else if (date.toDateString() === yesterday.toDateString()) {
      return (
        'Hier à ' +
        date.toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    }
    // Sinon afficher la date complète
    else {
      return date.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  }

  isCurrentUser(sender: any): boolean {
    if (!sender || !this.currentUser) return false;
    return sender.id === this.currentUser.employeeId;
  }

  reconnectWebSocket(): void {
    this.websocketService.reconnect();
  }

  // Générer couleur d'avatar unique pour chaque utilisateur
  getAvatarColor(user: any): string {
    const colors = [
      '6366f1', // Indigo
      'ec4899', // Pink
      '10b981', // Green
      'f59e0b', // Amber
      '8b5cf6', // Purple
      'ef4444', // Red
      '06b6d4', // Cyan
      'f97316', // Orange
      '14b8a6', // Teal
      '6366f1', // Blue
    ];

    const id = user?.id || 0;
    const colorIndex = id % colors.length;
    return colors[colorIndex];
  }

  getAvatarUrl(user: any): string {
    const name = `${user?.firstName || ''}+${user?.lastName || ''}`;
    const color = this.getAvatarColor(user);
    return `https://ui-avatars.com/api/?name=${name}&background=${color}&color=fff&bold=true`;
  }

  // Gestion upload fichiers
  onFileSelected(event: any): void {
    const files: FileList = event.target.files;
    if (files && files.length > 0) {
      this.selectedFiles = Array.from(files);
      console.log(
        '📎 Fichiers sélectionnés:',
        this.selectedFiles.map((f) => f.name)
      );
    }
  }

  removeFile(index: number): void {
    this.selectedFiles.splice(index, 1);
  }

  formatFileSize(bytes: number): string {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  getAttachments(message: any): any[] {
    return message.attachments || [];
  }

  hasAttachments(message: any): boolean {
    return message.attachments && message.attachments.length > 0;
  }

  downloadFile(documentId: number, fileName: string): void {
    console.log('📥 Téléchargement fichier:', documentId, fileName);

    // Utiliser HttpClient pour envoyer le token JWT
    const url = `http://localhost:8089/api/v1/documents/${documentId}/content`;

    this.http
      .get(url, {
        responseType: 'blob',
        observe: 'response',
      })
      .subscribe({
        next: (response) => {
          const blob = response.body;
          if (blob) {
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            console.log('✅ Fichier téléchargé:', fileName);
          }
        },
        error: (error) => {
          console.error('❌ Erreur téléchargement:', error);
        },
      });
  }

  private uploadFilesForMessage(messageId: number): void {
    if (this.selectedFiles.length === 0) {
      this.sending = false;
      return;
    }

    this.uploadingFiles = true;
    let uploadedCount = 0;
    const totalFiles = this.selectedFiles.length;

    this.selectedFiles.forEach((file, index) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'OTHER');
      formData.append('name', file.name);

      this.http
        .post(
          `http://localhost:8089/api/v1/documents/messages/${messageId}`,
          formData
        )
        .subscribe({
          next: (document) => {
            uploadedCount++;
            console.log(
              `✅ Fichier ${uploadedCount}/${totalFiles} uploadé:`,
              document
            );

            if (uploadedCount === totalFiles) {
              this.uploadingFiles = false;
              this.selectedFiles = [];
              this.sending = false;

              // Rafraîchir les messages pour afficher les fichiers
              if (this.selectedConversation) {
                this.loadMessages(this.selectedConversation.id!);
              }
            }
          },
          error: (error) => {
            console.error('❌ Erreur upload fichier:', error);
            uploadedCount++;

            if (uploadedCount === totalFiles) {
              this.uploadingFiles = false;
              this.selectedFiles = [];
              this.sending = false;
            }
          },
        });
    });
  }
}
