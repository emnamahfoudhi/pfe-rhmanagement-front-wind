import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Service pour gérer l'état global du chatbot
 * Permet d'ouvrir/fermer le chatbot depuis n'importe où dans l'application
 */
@Injectable({
  providedIn: 'root'
})
export class ChatbotStateService {
  private isOpenSubject = new BehaviorSubject<boolean>(false);
  public isOpen$: Observable<boolean> = this.isOpenSubject.asObservable();

  constructor() {}

  /**
   * Ouvre le chatbot
   */
  open(): void {
    this.isOpenSubject.next(true);
  }

  /**
   * Ferme le chatbot
   */
  close(): void {
    this.isOpenSubject.next(false);
  }

  /**
   * Toggle l'état du chatbot
   */
  toggle(): void {
    this.isOpenSubject.next(!this.isOpenSubject.value);
  }

  /**
   * Retourne l'état actuel du chatbot
   */
  isCurrentlyOpen(): boolean {
    return this.isOpenSubject.value;
  }
}
