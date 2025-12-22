import {
  Component,
  EventEmitter,
  OnInit,
  Output,
  Input,
  OnDestroy,
  HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { UserDto } from '../../../services/models';
import { AuthService } from '../../../services/auth-wrapper-service';
import { NotificationDTO } from '../../../services/models/notification-dto';
import { Subscription, interval } from 'rxjs';
import { NotificationWrapperService } from '../../../services/services/notification-wrapper.service';
import { ChatbotStateService } from '../../../services/chatbot-state.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent implements OnInit, OnDestroy {
  @Output() toggleSidebar = new EventEmitter<void>();

  userDropdownOpen = false;
  notificationsOpen = false;
  chatbotOpen = false;
  currentUser: UserDto | null = null;

  // Notifications
  unreadNotifications: NotificationDTO[] = [];
  unreadCount = 0;
  loadingNotifications = false;
  private refreshSubscription?: Subscription;
  private chatbotSubscription?: Subscription;

  constructor(
    private authService: AuthService,
    private notificationWrapperService: NotificationWrapperService,
    private chatbotStateService: ChatbotStateService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getUser();

    // Optionally refresh user data
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
      },
      error: (err) => {
        console.error('Error fetching current user', err);
      },
    });

    // S'abonner au compteur de notifications
    this.notificationWrapperService.unreadCount$.subscribe((count) => {
      this.unreadCount = count;
    });

    // S'abonner à l'état du chatbot
    this.chatbotSubscription = this.chatbotStateService.isOpen$.subscribe(
      (isOpen) => {
        this.chatbotOpen = isOpen;
      }
    );

    // Rafraîchir les notifications toutes les 30 secondes
    this.refreshSubscription = interval(30000).subscribe(() => {
      if (this.notificationsOpen) {
        this.loadUnreadNotifications();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }
    if (this.chatbotSubscription) {
      this.chatbotSubscription.unsubscribe();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const clickedInside =
      target.closest('.relative.flex-shrink-0') ||
      target.closest('.relative.ml-4');

    if (!clickedInside) {
      this.userDropdownOpen = false;
      this.notificationsOpen = false;
    }
  }

  loadUnreadNotifications(): void {
    this.loadingNotifications = true;
    this.notificationWrapperService.getUnreadNotifications(0, 5).subscribe({
      next: (response) => {
        this.unreadNotifications = response.content || [];
        this.loadingNotifications = false;
      },
      error: (err) => {
        console.error('Error loading unread notifications', err);
        this.loadingNotifications = false;
      },
    });
  }

  toggleUserDropdown(): void {
    this.userDropdownOpen = !this.userDropdownOpen;
    if (this.userDropdownOpen) {
      this.notificationsOpen = false;
    }
  }

  toggleNotifications(): void {
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) {
      this.userDropdownOpen = false;
      this.loadUnreadNotifications();
    }
  }

  toggleChatbot(): void {
    this.chatbotStateService.toggle();
    // Fermer les autres dropdowns
    if (this.chatbotOpen) {
      this.userDropdownOpen = false;
      this.notificationsOpen = false;
    }
  }

  markNotificationAsRead(notification: NotificationDTO): void {
    if (notification.id) {
      this.notificationWrapperService.markAsRead(notification.id).subscribe({
        next: () => {
          notification.read = true;
          this.unreadNotifications = this.unreadNotifications.filter(
            (n) => n.id !== notification.id
          );
          this.notificationWrapperService.refreshUnreadCount();
        },
        error: (err) => {
          console.error('Error marking notification as read', err);
        },
      });
    }
  }

  markAllNotificationsAsRead(): void {
    this.notificationWrapperService.markAllAsRead().subscribe({
      next: () => {
        this.unreadNotifications = [];
        this.notificationWrapperService.refreshUnreadCount();
      },
      error: (err) => {
        console.error('Error marking all notifications as read', err);
      },
    });
  }

  getNotificationIcon(type: string | undefined): string {
    switch (type) {
      case 'LEAVE_REQUEST':
        return 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z';
      case 'LEAVE_APPROVED':
        return 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z';
      case 'LEAVE_REJECTED':
        return 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z';
      case 'NEW_MESSAGE':
      case 'MESSAGE_REPLY':
        return 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z';
      default:
        return 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9';
    }
  }

  getNotificationColor(type: string | undefined): string {
    switch (type) {
      case 'LEAVE_REQUEST':
        return 'text-blue-500';
      case 'LEAVE_APPROVED':
        return 'text-green-500';
      case 'LEAVE_REJECTED':
        return 'text-red-500';
      case 'NEW_MESSAGE':
      case 'MESSAGE_REPLY':
        return 'text-indigo-500';
      default:
        return 'text-gray-500';
    }
  }
  // Dans navbar.component.ts - Ajoutez ces méthodes
  getNotificationRoute(actionUrl: string | undefined): any[] {
    if (!actionUrl) {
      return [];
    }

    console.log('Action URL reçue dans navbar:', actionUrl);

    // Si l'URL commence par "/admin/", on la traite comme une route Angular
    if (actionUrl.startsWith('/admin/')) {
      // Extraire les segments après "/admin/"
      const segments = actionUrl.substring(7).split('/'); // 7 = longueur de "/admin/"
      return ['/admin', ...segments];
    }

    // Si l'URL commence par "/", on la traite comme une route absolue
    if (actionUrl.startsWith('/')) {
      const segments = actionUrl.substring(1).split('/');
      return ['/', ...segments];
    }

    // Sinon, on traite comme une route relative
    return actionUrl.split('/').filter((segment) => segment.length > 0);
  }

  isLeaveNotification(notification: NotificationDTO): boolean {
    return (
      notification.type === 'LEAVE_REQUEST' ||
      notification.type === 'LEAVE_APPROVED' ||
      notification.type === 'LEAVE_REJECTED'
    );
  }

  getLeaveIdFromNotification(notification: NotificationDTO): string | null {
    if (this.isLeaveNotification(notification) && notification.sourceId) {
      return notification.sourceId.toString();
    }
    return null;
  }

  isMessageNotification(notification: NotificationDTO): boolean {
    return (
      notification.type === 'NEW_MESSAGE' ||
      notification.type === 'MESSAGE_REPLY'
    );
  }

  getMessageIdFromNotification(notification: NotificationDTO): string | null {
    if (this.isMessageNotification(notification) && notification.sourceId) {
      return notification.sourceId.toString();
    }
    return null;
  }

  formatNotificationDate(dateString: string | undefined): string {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    if (diffDays < 7) return `Il y a ${diffDays} j`;
    return date.toLocaleDateString('fr-FR');
  }

  logout(): void {
    this.userDropdownOpen = false;
    this.authService.logout().subscribe();
  }
}
