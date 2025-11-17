import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { ChatRequest, ChatResponse, ChatMessage } from '../../services/models/chat-message';

@Injectable({
  providedIn: 'root'
})
export class ChatbotService {
  private apiUrl = 'http://localhost:8089/api/v1/chatbot';
  
  private messagesSubject = new BehaviorSubject<ChatMessage[]>([]);
  public messages$ = this.messagesSubject.asObservable();
  
  private isTypingSubject = new BehaviorSubject<boolean>(false);
  public isTyping$ = this.isTypingSubject.asObservable();
  
  private sessionId: string = this.generateSessionId();

  constructor(private http: HttpClient) {
    this.initializeChat();
  }

  /**
   * Initialise le chat avec un message de bienvenue
   */
  private initializeChat(): void {
    const welcomeMessage: ChatMessage = {
      question: '',
      response: '👋 Bonjour! Je suis votre assistant RH intelligent.\n\n' +
                '💡 **Je peux vous aider sur:**\n' +
                '• 🏖️ Congés: soldes, demandes, politiques et procédures\n' +
                '• 💰 Paie: bulletins, déductions, dates de versement\n' +
                '• 📄 Contrats et informations personnelles\n' +
                '• 👥 Manager et hiérarchie\n' +
                '• 📊 Statistiques RH et effectifs (admins)\n' +
                '• 🎯 Procédures: comment demander un congé, arrêt maladie, etc.\n\n' +
                '✨ Cliquez sur les questions suggérées ci-dessous ou posez votre propre question!',
      timestamp: new Date(),
      isUser: false
    };
    
    this.messagesSubject.next([welcomeMessage]);
  }

  /**
   * Envoie une question au chatbot
   */
  askQuestion(question: string): Observable<ChatResponse> {
    const request: ChatRequest = {
      question: question.trim(),
      sessionId: this.sessionId,
      includeContext: true,
      saveHistory: true
    };

    // Ajouter le message de l'utilisateur immédiatement
    this.addUserMessage(question);
    
    // Afficher l'indicateur de typing
    this.isTypingSubject.next(true);

    return this.http.post<ChatResponse>(`${this.apiUrl}/ask`, request).pipe(
      tap(response => {
        this.isTypingSubject.next(false);
        this.addBotMessage(response.response, response.processingTimeMs);
      }),
      catchError(error => {
        this.isTypingSubject.next(false);
        this.addBotMessage(
          '❌ Désolé, une erreur est survenue. Veuillez réessayer dans quelques instants.',
          0
        );
        throw error;
      })
    );
  }

  /**
   * Récupère l'historique des conversations
   */
  getHistory(page: number = 0, size: number = 20): Observable<any> {
    return this.http.get(`${this.apiUrl}/history?page=${page}&size=${size}`);
  }

  /**
   * Supprime l'historique
   */
  clearHistory(): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/history`).pipe(
      tap(() => {
        // Réinitialiser avec le message de bienvenue
        this.initializeChat();
        this.sessionId = this.generateSessionId();
      })
    );
  }

  /**
   * Ajoute un message utilisateur à la liste
   */
  private addUserMessage(question: string): void {
    const currentMessages = this.messagesSubject.value;
    const userMessage: ChatMessage = {
      question: question,
      response: '',
      timestamp: new Date(),
      isUser: true
    };
    this.messagesSubject.next([...currentMessages, userMessage]);
  }

  /**
   * Ajoute un message du bot à la liste
   */
  private addBotMessage(response: string, processingTime?: number): void {
    const currentMessages = this.messagesSubject.value;
    const botMessage: ChatMessage = {
      question: '',
      response: response,
      timestamp: new Date(),
      processingTimeMs: processingTime,
      isUser: false
    };
    this.messagesSubject.next([...currentMessages, botMessage]);
  }

  /**
   * Génère un ID de session unique
   */
  private generateSessionId(): string {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Réinitialise la conversation
   */
  resetConversation(): void {
    this.initializeChat();
    this.sessionId = this.generateSessionId();
  }

  /**
   * Obtient les messages actuels
   */
  getCurrentMessages(): ChatMessage[] {
    return this.messagesSubject.value;
  }
}
