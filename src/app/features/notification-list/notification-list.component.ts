// notification-list.component.ts (version corrigée)
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule,Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { NotificationDTO } from '../../services/models/notification-dto';
import { NotificationWrapperService } from '../../services/services/notification-wrapper.service';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './notification-list.component.html'
})
export class NotificationListComponent implements OnInit {
  notifications: NotificationDTO[] = [];
  loading = false;
  currentPage = 0;
  pageSize = 20;
  totalElements = 0;
  totalPages = 0;

  // Exposer Math au template
  Math = Math;

  constructor(private notificationWrapperService: NotificationWrapperService,private router: Router) {}

  ngOnInit(): void {
    console.log('NotificationListComponent initialisé');
  this.loadNotifications();
  }
loadNotifications(page: number = 0): void {
  this.loading = true;
  this.notificationWrapperService.getMyNotifications(page, this.pageSize)
    .pipe(finalize(() => this.loading = false))
    .subscribe({
      next: (response) => {
        this.notifications = response.content || [];
        this.currentPage = response.number || 0;
        this.totalElements = response.totalElements || 0;
        this.totalPages = response.totalPages || 0;

        // LOG pour déboguer
        console.log('Notifications chargées:', this.notifications);
        this.notifications.forEach((notif, index) => {
          console.log(`Notification ${index}:`, {
            id: notif.id,
            type: notif.type,
            sourceId: notif.sourceId,
            actionUrl: notif.actionUrl,
            leaveId: this.getLeaveIdFromNotification(notif)
          });
        });
      },
      error: (error) => {
        console.error('Erreur lors du chargement des notifications', error);
      }
    });
}

  markAsRead(notification: NotificationDTO): void {
    if (!notification.read && notification.id) {
      this.notificationWrapperService.markAsRead(notification.id).subscribe({
        next: () => {
          notification.read = true;
          this.notificationWrapperService.refreshUnreadCount();
        },
        error: (error) => {
          console.error('Erreur lors du marquage comme lu', error);
        }
      });
    }
  }

  markAllAsRead(): void {
    this.notificationWrapperService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.forEach(notification => notification.read = true);
        this.notificationWrapperService.refreshUnreadCount();
      },
      error: (error) => {
        console.error('Erreur lors du marquage de toutes les notifications comme lues', error);
      }
    });
  }

  onPageChange(page: number): void {
    this.loadNotifications(page);
  }

  getPriorityClass(priority: string | undefined): string {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-800';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'LOW': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  getPriorityLabel(priority: string | undefined): string {
    switch (priority) {
      case 'HIGH': return 'Haute';
      case 'MEDIUM': return 'Moyenne';
      case 'LOW': return 'Basse';
      default: return priority || 'Inconnue';
    }
  }

  getTypeLabel(type: string | undefined): string {
    const typeMap: { [key: string]: string } = {
      'LEAVE_REQUEST': 'Demande de congé',
      'LEAVE_APPROVED': 'Congé approuvé',
      'LEAVE_REJECTED': 'Congé refusé',
      'PAYSLIP_CONFIRMED': 'Bulletin de paie',
      'PAYMENT_PROCESSED': 'Paiement effectué',
      'PAYSLIP_CORRECTION': 'Bulletin corrigé',
      'SYSTEM': 'Système',
      'ANNOUNCEMENT': 'Annonce'
    };
    return typeMap[type || ''] || type || 'Inconnu';
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // Méthode utilitaire pour générer les pages
  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i);
  }

  // CORRECTION : Méthode pour obtenir la route correcte
getNotificationRoute(actionUrl: string | undefined): any[] {
  if (!actionUrl) {
    return [];
  }

  console.log('Action URL reçue:', actionUrl);

  // Nettoyer l'URL des éventuels doubles slashes
  const cleanUrl = actionUrl.replace(/\/+/g, '/');

  // Si l'URL contient "leaves/view", on la traite comme une route de congé
  if (cleanUrl.includes('leaves/view')) {
    const segments = cleanUrl.split('/').filter(segment => segment.length > 0);

    // Extraire l'ID du congé
    const leaveId = segments[segments.length - 1];
    console.log('ID de congé extrait:', leaveId);

    // Retourner la route standard pour les détails de congé
    return ['/admin/leaves/view', leaveId];
  }

  // Pour les autres URLs, garder la logique existante
  if (cleanUrl.startsWith('/admin/')) {
    const segments = cleanUrl.substring(7).split('/');
    return ['/admin', ...segments];
  }

  if (cleanUrl.startsWith('/')) {
    const segments = cleanUrl.substring(1).split('/');
    return ['/', ...segments];
  }

  return cleanUrl.split('/').filter(segment => segment.length > 0);
}

  // NOUVELLE MÉTHODE : Vérifier si c'est une notification de congé
  isLeaveNotification(notification: NotificationDTO): boolean {
    return notification.type === 'LEAVE_REQUEST' ||
           notification.type === 'LEAVE_APPROVED' ||
           notification.type === 'LEAVE_REJECTED';
  }

  // Vérifier si c'est une notification de paie
  isPayslipNotification(notification: NotificationDTO): boolean {
    return notification.type === 'PAYSLIP_CONFIRMED' ||
           notification.type === 'PAYMENT_PROCESSED' ||
           notification.type === 'PAYSLIP_CORRECTION';
  }
// NOUVELLE MÉTHODE : Obtenir l'ID du congé depuis la notification
getLeaveIdFromNotification(notification: NotificationDTO): string | null {
  if (this.isLeaveNotification(notification)) {
    // Priorité 1: Utiliser sourceId
    if (notification.sourceId) {
      return notification.sourceId.toString();
    }

    // Priorité 2: Extraire de l'actionUrl
    if (notification.actionUrl) {
      const matches = notification.actionUrl.match(/\/(\d+)$/);
      if (matches && matches[1]) {
        return matches[1];
      }
    }
  }
  return null;
}
  navigateToLeaveDetails(notification: NotificationDTO): void {
  console.log('Navigation vers détails du congé:', notification);

  const leaveId = this.getLeaveIdFromNotification(notification);

  if (leaveId) {
    console.log('Navigation vers /admin/leaves/view/', leaveId);
    this.router.navigate(['/admin/leaves/view', leaveId]);
  } else {
    console.error('Impossible de trouver l\'ID du congé pour la notification:', notification);
  }
}

  // Navigation vers la gestion des bulletins (admin)
  navigateToPayrollManagement(notification: NotificationDTO): void {
    console.log('Navigation vers gestion paie (admin):', notification);
    
    // Marquer comme lu
    this.markAsRead(notification);
    
    // Naviguer vers la liste des bulletins admin
    this.router.navigate(['/admin/payroll/bulletins']);
  }

}
