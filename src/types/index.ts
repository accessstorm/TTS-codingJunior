export interface TranscriptionResult {
  text: string;
  isFinal: boolean;
  confidence?: number;
  timestamp: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface PerformanceMetrics {
  sttTime: number;
  llmTime: number;
  ttsTime: number;
  totalTime: number;
  timestamp: number;
}

export interface AudioConfig {
  sampleRate: number;
  channels: number;
  bitDepth: number;
}

export interface ProcessingState {
  isRecording: boolean;
  isTranscribing: boolean;
  isGeneratingResponse: boolean;
  isSynthesizing: boolean;
  isPlaying: boolean;
}

export interface WhisperConfig {
  model: string;
  language?: string;
  task?: 'transcribe' | 'translate';
}

export interface TTSConfig {
  model: string;
  voice?: string;
  speed?: number;
}

export interface AppConfig {
  whisper: WhisperConfig;
  tts: TTSConfig;
  openai: {
    apiKey: string;
    model: string;
    maxTokens: number;
  };
} 