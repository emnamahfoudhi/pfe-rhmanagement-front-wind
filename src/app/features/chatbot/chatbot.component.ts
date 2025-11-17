import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatbotService } from './chatbot.service';
import { ChatMessage } from '../../services/models/chat-message';
import { ChatbotStateService } from '../../services/chatbot-state.service';
import { RoleService } from '../../services/services/role.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chatbot.component.html',
  styleUrls: ['./chatbot.component.scss']
})
export class ChatbotComponent implements OnInit, AfterViewChecked, OnDestroy {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  @ViewChild('inputField') private inputField!: ElementRef;

  messages: ChatMessage[] = [];
  isTyping = false;
  isOpen = false;
  isSending = false;
  currentQuestion = '';
  
  // Badge de notification pour les nouveaux messages
  unreadCount = 0;
  
  private stateSubscription?: Subscription;

  constructor(
    public chatbotService: ChatbotService,
    private chatbotStateService: ChatbotStateService,
    private roleService: RoleService
  ) {}

  ngOnInit(): void {
    // S'abonner à l'état du chatbot depuis le service global
    this.stateSubscription = this.chatbotStateService.isOpen$.subscribe(isOpen => {
      this.isOpen = isOpen;
      if (isOpen) {
        this.unreadCount = 0;
        setTimeout(() => {
          this.inputField?.nativeElement.focus();
        }, 300);
      }
    });
    
    // S'abonner aux messages
    this.chatbotService.messages$.subscribe(messages => {
      this.messages = messages;
      
      // Incrémenter le compteur si le chat est fermé et c'est un message du bot
      if (!this.isOpen && messages.length > 0) {
        const lastMessage = messages[messages.length - 1];
        if (!lastMessage.isUser) {
          this.unreadCount++;
        }
      }
    });

    // S'abonner au statut typing
    this.chatbotService.isTyping$.subscribe(typing => {
      this.isTyping = typing;
    });
  }
  
  ngOnDestroy(): void {
    if (this.stateSubscription) {
      this.stateSubscription.unsubscribe();
    }
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  /**
   * Toggle l'affichage du chat (via le service global)
   */
  toggleChat(): void {
    this.chatbotStateService.toggle();
  }

  /**
   * Envoie une question
   */
  sendMessage(): void {
    const question = this.currentQuestion.trim();
    
    if (!question || this.isSending) {
      return;
    }

    this.isSending = true;
    
    this.chatbotService.askQuestion(question).subscribe({
      next: () => {
        this.currentQuestion = '';
        this.isSending = false;
      },
      error: (error) => {
        console.error('Erreur lors de l\'envoi du message:', error);
        this.isSending = false;
      }
    });
  }

  /**
   * Gère l'appui sur Entrée
   */
  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  /**
   * Scroll vers le bas des messages
   */
  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop = 
          this.messagesContainer.nativeElement.scrollHeight;
      }
    } catch (err) {
      console.error('Erreur scroll:', err);
    }
  }

  /**
   * Efface l'historique
   */
  clearHistory(): void {
    if (confirm('Êtes-vous sûr de vouloir effacer tout l\'historique de conversation?')) {
      this.chatbotService.clearHistory().subscribe({
        next: () => {
          console.log('✅ Historique effacé');
        },
        error: (error) => {
          console.error('❌ Erreur lors de la suppression:', error);
        }
      });
    }
  }

  /**
   * Réinitialise la conversation
   */
  resetConversation(): void {
    this.chatbotService.resetConversation();
  }

  /**
   * Formate le timestamp
   */
  formatTime(timestamp: Date): string {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  /**
   * Questions rapides pour les employés
   */
  employeeQuestions = [
    {
      icon: '🏖️',
      text: 'Mes congés restants',
      question: 'Combien de jours de congé me reste-t-il cette année par type de congé?'
    },
    {
      icon: '💰',
      text: 'Mon dernier bulletin',
      question: 'Affiche-moi mon dernier bulletin de paie avec détails et explications des déductions'
    },
    {
      icon: '📄',
      text: 'Mon contrat',
      question: 'Quelles sont les informations de mon contrat de travail actuel?'
    },
    {
      icon: '👤',
      text: 'Qui est mon manager?',
      question: 'Qui est mon manager et comment le contacter?'
    },
    {
      icon: '❓',
      text: 'Comment demander un congé?',
      question: 'Quelle est la procédure pour demander un congé?'
    },
    {
      icon: '🏥',
      text: 'Arrêt maladie',
      question: 'Quelle est la procédure pour un arrêt maladie?'
    },
    {
      icon: '📊',
      text: 'Résumé de mes congés',
      question: 'Affiche-moi un résumé de mes congés avec types et soldes disponibles'
    },
    {
      icon: '📆',
      text: 'Date de versement salaire',
      question: 'Quand sera versé mon salaire?'
    },
    {
      icon: '📝',
      text: 'Comprendre ma fiche de paie',
      question: 'Comment comprendre ma fiche de paie et les déductions fiscales?'
    },
    {
      icon: '💼',
      text: 'Types de congés disponibles',
      question: 'Quels sont tous les types de congés disponibles et leurs politiques?'
    }
  ];

  /**
   * Questions rapides pour les admins
   */
  adminQuestions = [
    {
      icon: '🏢',
      text: 'Employés actifs',
      question: 'Combien d\'employés actifs avons-nous actuellement?'
    },
    {
      icon: '📊',
      text: 'Statistiques RH complètes',
      question: 'Donne-moi un résumé complet des statistiques RH: effectifs, congés, contrats'
    },
    {
      icon: '📅',
      text: 'Taux d\'absentéisme',
      question: 'Quel est le taux d\'absentéisme ce mois-ci avec les détails de calcul?'
    },
    {
      icon: '🏖️',
      text: 'Congés en attente',
      question: 'Quelles sont les demandes de congé en attente avec noms, types et périodes?'
    },
    {
      icon: '🔴',
      text: 'Employés en congé',
      question: 'Quels employés sont actuellement en congé et quand reviennent-ils?'
    },
    {
      icon: '💼',
      text: 'Contrats à renouveler',
      question: 'Quels sont les contrats qui arrivent à expiration ce mois-ci avec les détails?'
    },
    {
      icon: '📈',
      text: 'Turnover',
      question: 'Quel est le taux de turnover cette année et qui sont les employés partis?'
    },
    {
      icon: '🎉',
      text: 'Anniversaires du mois',
      question: 'Quels employés ont un anniversaire ce mois-ci?'
    },
    {
      icon: '👥',
      text: 'Nouvelles embauches',
      question: 'Combien d\'employés ont été embauchés ce trimestre et qui sont-ils?'
    }
  ];

  /**
   * Retourne les questions appropriées selon le rôle
   */
  get quickQuestions() {
    return this.roleService.isAdmin() ? this.adminQuestions : this.employeeQuestions;
  }

  /**
   * Envoie une question rapide
   */
  sendQuickQuestion(question: string): void {
    this.currentQuestion = question;
    this.sendMessage();
  }
}
