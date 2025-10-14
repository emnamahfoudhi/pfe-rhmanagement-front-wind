// services/notification-wrapper.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, interval } from 'rxjs';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationWrapperService {
  private unreadCountSubject = new BehaviorSubject<number>(0);
  public unreadCount$ = this.unreadCountSubject.asObservable();

  constructor(private notificationService: NotificationService) {
    // Rafraîchir le compteur toutes les 30 secondes
    interval(30000).subscribe(() => {
      this.refreshUnreadCount();
    });

    // Initialiser le compteur
    this.refreshUnreadCount();
  }

  // Récupérer les notifications de l'utilisateur connecté
  getMyNotifications(page: number = 0, size: number = 20) {
    return this.notificationService.getMyNotifications({ page, size });
  }

  // Récupérer les notifications non lues
  getUnreadNotifications(page: number = 0, size: number = 20) {
    return this.notificationService.getUnreadNotifications({ page, size });
  }

  // Compter les notifications non lues
  countUnreadNotifications() {
    return this.notificationService.countUnreadNotifications({});
  }

  // Marquer une notification comme lue
  markAsRead(notificationId: number) {
    return this.notificationService.markAsRead({ id: notificationId });
  }

  // Marquer toutes les notifications comme lues
  markAllAsRead() {
    return this.notificationService.markAllAsRead({});
  }

  // Rafraîchir le compteur
  refreshUnreadCount(): void {
    this.countUnreadNotifications().subscribe({
      next: (response) => {
        this.unreadCountSubject.next(response.count || 0);
      },
      error: (error) => {
        console.error('Erreur lors du rafraîchissement du compteur de notifications', error);
      }
    });
  }
}
