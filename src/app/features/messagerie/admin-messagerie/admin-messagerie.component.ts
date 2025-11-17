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
import { EmployeeDto } from '../../../services/models';
import { ConversationDto } from '../../../services/models/conversation-dto';
import { MessageDto } from '../../../services/models/message-dto';
import { MessagerieService } from '../../../services/services/messagerie.service';
import { WebsocketMessagerieService } from '../../../services/services/websocket-messagerie.service';
import { AuthService } from '../../../services/auth-wrapper-service';
import { EmployeeService } from '../../../services/services';
import { WebSocketMessageDto } from '../../../services/models/websocket-message-dto';
import { MessageCreateDto } from '../../../services/models/message-create-dto';

@Component({
  selector: 'app-admin-messagerie',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-messagerie.component.html',
  styleUrls: ['./admin-messagerie.component.css'],
})
export class AdminMessagerieComponent
  implements OnInit, OnDestroy, AfterViewChecked
{
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  // Données
  employees: EmployeeDto[] = [];
  filteredEmployees: EmployeeDto[] = [];
  conversations: ConversationDto[] = [];
  selectedEmployee: EmployeeDto | null = null;
  selectedConversation: ConversationDto | null = null;
  messages: MessageDto[] = [];

  // États
  newMessage = '';
  searchQuery = '';
  currentUser: any;
  loadingEmployees = false;
  loadingMessages = false;
  loadingConversations = false;
  sending = false;
  isWebSocketConnected = false;
  error: string | null = null;
  success: string | null = null;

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
    private employeeService: EmployeeService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadEmployees();
    this.setupWebSocket();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
    this.websocketService.disconnect();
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
    console.log('👤 Current user:', this.currentUser);

    if (!this.currentUser?.employeeId) {
      console.warn('⚠️ No employee ID found for current user');
    }
  }

  private loadEmployees(): void {
    this.loadingEmployees = true;
    this.employeeService
      .getAllEmployees({
        pageable: { page: 0, size: 100, sort: ['firstName,asc'] },
      })
      .subscribe({
        next: (response) => {
          // Filtrer l'admin de la liste (ne pas afficher sa propre conversation)
          this.employees = (response.content || []).filter(
            (emp) => emp.id !== this.currentUser?.employeeId
          );
          this.filteredEmployees = [...this.employees];
          this.loadingEmployees = false;
          this.loadConversations();
        },
        error: (error) => {
          console.error('❌ Error loading employees:', error);
          this.showError('Erreur lors du chargement des employés');
          this.loadingEmployees = false;
        },
      });
  }

  private loadConversations(): void {
    this.loadingConversations = true;
    this.messagerieService
      .getUserConversations({
        page: 0,
        size: 100,
      })
      .subscribe({
        next: (response) => {
          this.conversations = response.content || [];
          this.loadingConversations = false;
          this.associateConversationsWithEmployees();
          console.log('✅ Conversations loaded:', this.conversations.length);
        },
        error: (error) => {
          console.error('❌ Error loading conversations:', error);
          this.showError('Erreur lors du chargement des conversations');
          this.loadingConversations = false;
        },
      });
  }

  private associateConversationsWithEmployees(): void {
    this.filteredEmployees.forEach((employee) => {
      const conversation = this.conversations.find(
        (conv) => conv.employee?.id === employee.id
      );
      (employee as any).conversation = conversation;
    });
  }

  private setupWebSocket(): void {
    const messageSub = this.websocketService.getMessages().subscribe({
      next: (websocketMessage) => {
        if (websocketMessage) {
          this.handleWebSocketMessage(websocketMessage);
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

  private handleWebSocketMessage(message: MessageDto): void {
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

  selectEmployee(employee: EmployeeDto): void {
    this.selectedEmployee = employee;
    this.error = null;

    const existingConversation = (employee as any).conversation;

    if (existingConversation) {
      this.selectConversation(existingConversation);
    } else {
      this.startNewConversation(employee.id!);
    }
  }

  selectConversation(conversation: ConversationDto): void {
    this.selectedConversation = conversation;
    this.selectedEmployee =
      this.employees.find((emp) => emp.id === conversation.employee?.id) ||
      null;
    this.loadMessages(conversation.id!);
    this.markConversationAsRead(conversation.id!);
  }

  startNewConversation(employeeId: number): void {
    this.messagerieService
      .startConversation({
        employeeId,
      })
      .subscribe({
        next: (conversation) => {
          console.log('✅ Conversation started:', conversation);
          this.conversations.unshift(conversation);
          this.associateConversationsWithEmployees();
          this.selectConversation(conversation);
          this.showSuccess('Conversation démarrée avec succès');
        },
        error: (error) => {
          console.error('❌ Error starting conversation:', error);
          this.showError('Erreur lors du démarrage de la conversation');
        },
      });
  }

  private loadMessages(conversationId: number): void {
    this.loadingMessages = true;
    this.messagerieService
      .getConversationMessages({
        conversationId,
        page: 0,
        size: 100,
      })
      .subscribe({
        next: (response) => {
          // Les messages sont déjà triés du plus récent au plus ancien par le backend
          // On les inverse pour afficher du plus ancien (en haut) au plus récent (en bas)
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

          this.loadingMessages = false;
          console.log('✅ Messages loaded:', this.messages.length);
          this.shouldScrollToBottom = true; // Scroll après chargement messages
        },
        error: (error) => {
          console.error('❌ Error loading messages:', error);
          this.showError('Erreur lors du chargement des messages');
          this.loadingMessages = false;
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
          console.error('❌ Error marking conversation as read:', error);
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
          this.showError("Erreur lors de l'envoi du message");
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

  private showError(message: string): void {
    this.error = message;
    this.success = null;
    setTimeout(() => {
      this.error = null;
    }, 5000);
  }

  private showSuccess(message: string): void {
    this.success = message;
    this.error = null;
    setTimeout(() => {
      this.success = null;
    }, 3000);
  }

  // Méthodes utilitaires pour le template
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

  onMessageInput(): void {
    // Optionnel: Envoyer un indicateur de frappe
    if (this.selectedConversation && this.websocketService.isClientConnected) {
      this.websocketService.sendTypingIndicator(
        this.selectedConversation.id!,
        true
      );
    }
  }

  getLastMessage(employee: EmployeeDto): string {
    const conversation = (employee as any).conversation;
    return conversation?.lastMessage?.content || 'Aucun message';
  }

  getLastMessageTime(employee: EmployeeDto): string {
    const conversation = (employee as any).conversation;
    return conversation?.lastMessageAt
      ? this.formatTime(conversation.lastMessageAt)
      : '';
  }

  hasUnreadMessages(employee: EmployeeDto): boolean {
    const conversation = (employee as any).conversation;
    return conversation?.unreadCount && conversation.unreadCount > 0;
  }

  getUnreadCount(employee: EmployeeDto): number {
    const conversation = (employee as any).conversation;
    return conversation?.unreadCount || 0;
  }

  // Reconnecter manuellement
  reconnectWebSocket(): void {
    this.websocketService.reconnect();
  }

  // Filtrer les conversations
  filterConversations(): void {
    if (!this.searchQuery.trim()) {
      this.filteredEmployees = [...this.employees];
      return;
    }

    const query = this.searchQuery.toLowerCase();
    this.filteredEmployees = this.employees.filter((employee) => {
      const fullName =
        `${employee.firstName} ${employee.lastName}`.toLowerCase();
      const position = employee.position?.title?.toLowerCase() || '';
      const conversation = (employee as any).conversation;
      const lastMessage =
        conversation?.lastMessage?.content?.toLowerCase() || '';

      return (
        fullName.includes(query) ||
        position.includes(query) ||
        lastMessage.includes(query)
      );
    });
  }

  // Générer couleur d'avatar unique pour chaque employé
  getAvatarColor(employee: any): string {
    if (!employee) return '6366f1';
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
      '3b82f6', // Blue
    ];

    const id = employee.id || 0;
    const colorIndex = id % colors.length;
    return colors[colorIndex];
  }

  getAvatarUrl(employee: any): string {
    if (!employee)
      return 'https://ui-avatars.com/api/?name=U&background=6366f1&color=fff&bold=true';
    const name = `${employee.firstName || ''}+${employee.lastName || ''}`;
    const color = this.getAvatarColor(employee);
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
          this.showError('Erreur lors du téléchargement du fichier');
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
              this.showError("Erreur lors de l'upload de certains fichiers");
            }
          },
        });
    });
  }
}
