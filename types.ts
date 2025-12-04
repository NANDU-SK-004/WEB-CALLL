export interface TranscriptSegment {
  id: string;
  speaker: string;
  text: string;
  timestamp: string;
  isFinal: boolean;
}

export interface GestureEvent {
  id: string;
  type: 'THUMBS_UP' | 'RAISED_HAND' | 'OK_SIGN' | 'UNKNOWN';
  confidence: number;
  timestamp: string;
  meaning: string;
}

export interface AppSettings {
  fontSize: 'small' | 'medium' | 'large';
  highContrast: boolean;
  language: string;
  gestureEnabled: boolean;
  transcriptionEnabled: boolean;
  ttsEnabled: boolean;
}

export enum ExtensionTab {
  TRANSCRIPT = 'TRANSCRIPT',
  GESTURES = 'GESTURES',
  AI_INSIGHTS = 'AI_INSIGHTS',
  SETTINGS = 'SETTINGS'
}