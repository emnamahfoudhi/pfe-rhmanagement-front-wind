export interface ChatMessage {
  id?: number;
  question: string;
  response: string;
  timestamp: Date;
  processingTimeMs?: number;
  isSuccessful?: boolean;
  isUser: boolean; // true si c'est le message de l'utilisateur
}

export interface ChatRequest {
  question: string;
  sessionId?: string;
  includeContext?: boolean;
  saveHistory?: boolean;
}

export interface ChatResponse {
  response: string;
  processingTimeMs: number;
  timestamp: string;
  sessionId: string;
  fromCache: boolean;
  tokensUsed?: number;
}

export interface ChatHistory {
  id: number;
  question: string;
  response: string;
  timestamp: string;
  processingTimeMs: number;
  isSuccessful: boolean;
}
