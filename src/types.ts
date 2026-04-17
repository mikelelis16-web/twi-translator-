export type Language = 'en' | 'tw';

export interface Translation {
  id: string;
  originalText: string;
  translatedText: string;
  from: Language;
  to: Language;
  timestamp: number;
  audioUrl?: string; // Base64 or Blob URL
}

export interface ConversationMessage extends Translation {
  speaker: 'A' | 'B';
}
