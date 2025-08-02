import { TranscriptionResult, ProcessingState, PerformanceMetrics } from '@/types';
import { performanceMonitor } from '@/utils/performance';

export class AudioService {
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private whisperWorker: Worker | null = null;
  private ttsWorker: Worker | null = null;
  private audioChunks: Blob[] = [];
  private isRecording = false;
  private transcriptionCallback?: (result: TranscriptionResult) => void;
  private stateCallback?: (state: ProcessingState) => void;
  private performanceCallback?: (metrics: PerformanceMetrics) => void;

  constructor() {
    this.initializeWorkers();
  }

  private initializeWorkers() {
    // Initialize Whisper worker
    this.whisperWorker = new Worker('/workers/whisper-worker.js');
    this.whisperWorker.onmessage = this.handleWhisperMessage.bind(this);

    // Initialize TTS worker
    this.ttsWorker = new Worker('/workers/tts-worker.js');
    this.ttsWorker.onmessage = this.handleTTSMessage.bind(this);
  }

  private handleWhisperMessage(event: MessageEvent) {
    const { type, result, error } = event.data;

    if (type === 'transcription' || type === 'transcriptionStream') {
      if (this.transcriptionCallback) {
        this.transcriptionCallback(result);
      }
    } else if (type === 'error') {
      console.error('Whisper error:', error);
    }
  }

  private handleTTSMessage(event: MessageEvent) {
    const { type, result, error } = event.data;

    if (type === 'synthesis') {
      this.playAudioBuffer(result.audioBuffer);
    } else if (type === 'error') {
      console.error('TTS error:', error);
    }
  }

  async startRecording(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true
        } 
      });

      this.audioContext = new AudioContext({ sampleRate: 16000 });
      this.mediaRecorder = new MediaRecorder(stream);
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
          this.processAudioChunk(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        this.processFinalAudio();
      };

      this.mediaRecorder.start(1000); // Collect data every second
      this.isRecording = true;

      // Start performance monitoring
      performanceMonitor.startSession();

      this.updateState({
        isRecording: true,
        isTranscribing: false,
        isGeneratingResponse: false,
        isSynthesizing: false,
        isPlaying: false
      });

    } catch (error) {
      console.error('Failed to start recording:', error);
      throw error;
    }
  }

  stopRecording(): void {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      this.isRecording = false;

      this.updateState({
        isRecording: false,
        isTranscribing: true,
        isGeneratingResponse: false,
        isSynthesizing: false,
        isPlaying: false
      });
    }
  }

  private async processAudioChunk(chunk: Blob) {
    if (!this.whisperWorker) return;

    const arrayBuffer = await chunk.arrayBuffer();
    this.whisperWorker.postMessage({
      type: 'transcribeStream',
      data: {
        audioData: arrayBuffer,
        config: {
          language: 'en',
          task: 'transcribe'
        }
      }
    }, [arrayBuffer]);
  }

  private async processFinalAudio() {
    if (!this.whisperWorker || this.audioChunks.length === 0) return;

    performanceMonitor.startSTT();
    const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
    const arrayBuffer = await audioBlob.arrayBuffer();

    this.whisperWorker.postMessage({
      type: 'transcribe',
      data: {
        audioData: arrayBuffer,
        config: {
          language: 'en',
          task: 'transcribe'
        }
      }
    }, [arrayBuffer]);
  }

  async processWithLLM(transcript: string): Promise<string> {
    performanceMonitor.startLLM();
    
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: transcript,
          model: 'gpt-3.5-turbo',
          maxTokens: 150
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      performanceMonitor.endLLM();
      
      return data.response;
    } catch (error) {
      console.error('LLM processing error:', error);
      throw error;
    }
  }

  async synthesizeSpeech(text: string): Promise<void> {
    if (!this.ttsWorker) return;

    performanceMonitor.startTTS();

    this.updateState({
      isRecording: false,
      isTranscribing: false,
      isGeneratingResponse: false,
      isSynthesizing: true,
      isPlaying: false
    });

    this.ttsWorker.postMessage({
      type: 'synthesize',
      data: {
        text,
        config: {
          voice: 'default',
          speed: 1.0
        }
      }
    });
  }

  private playAudioBuffer(audioBuffer: AudioBuffer): void {
    if (!this.audioContext) return;

    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.audioContext.destination);
    
    this.updateState({
      isRecording: false,
      isTranscribing: false,
      isGeneratingResponse: false,
      isSynthesizing: false,
      isPlaying: true
    });

    source.onended = () => {
      this.updateState({
        isRecording: false,
        isTranscribing: false,
        isGeneratingResponse: false,
        isSynthesizing: false,
        isPlaying: false
      });
    };

    source.start();
  }

  private updateState(state: ProcessingState): void {
    if (this.stateCallback) {
      this.stateCallback(state);
    }
  }

  private recordPerformance(metrics: PerformanceMetrics): void {
    if (this.performanceCallback) {
      this.performanceCallback(metrics);
    }
  }

  // Event handlers
  onTranscriptionUpdate(callback: (result: TranscriptionResult) => void): void {
    this.transcriptionCallback = callback;
  }

  onStateChange(callback: (state: ProcessingState) => void): void {
    this.stateCallback = callback;
  }

  onPerformanceUpdate(callback: (metrics: PerformanceMetrics) => void): void {
    this.performanceCallback = callback;
  }

  // Cleanup
  destroy(): void {
    if (this.mediaRecorder) {
      this.mediaRecorder.stop();
    }
    if (this.audioContext) {
      this.audioContext.close();
    }
    if (this.whisperWorker) {
      this.whisperWorker.terminate();
    }
    if (this.ttsWorker) {
      this.ttsWorker.terminate();
    }
  }
} 