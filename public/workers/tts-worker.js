// TTS Web Worker for local text-to-speech processing
let ttsModule = null;
let isInitialized = false;

// Initialize TTS WASM module
async function initTTS() {
  try {
    // Load TTS WASM module
    // This would be the compiled Coqui TTS WASM file
    const response = await fetch('/models/tts-model.wasm');
    
    if (!response.ok) {
      console.warn('TTS WASM file not found, using mock implementation');
      // Mock implementation for development
      ttsModule = {
        synthesize: (text, config = {}) => {
          // Simulate TTS synthesis with beep sound
          const sampleRate = 22050;
          const duration = 1.0; // 1 second
          const samples = Math.floor(sampleRate * duration);
          const audioData = new ArrayBuffer(samples * 2); // 16-bit samples
          const view = new Int16Array(audioData);
          
          // Generate a simple beep tone
          for (let i = 0; i < samples; i++) {
            const t = i / sampleRate;
            const frequency = 440; // A4 note
            view[i] = Math.sin(2 * Math.PI * frequency * t) * 8000;
          }
          
          return {
            audioData,
            sampleRate,
            duration
          };
        }
      };
    } else {
      const wasmBuffer = await response.arrayBuffer();
      
      // Initialize the WASM module
      // Note: This is a placeholder - actual implementation would use the compiled TTS model
      ttsModule = {
        // Mock implementation for now
        synthesize: (text, config = {}) => {
          // Simulate TTS synthesis
          return {
            audioData: new ArrayBuffer(1024), // Mock audio data
            sampleRate: 22050,
            duration: 2.0
          };
        }
      };
    }
    
    isInitialized = true;
    self.postMessage({ type: 'initialized' });
  } catch (error) {
    console.warn('Failed to initialize TTS, using mock implementation:', error);
    // Fallback to mock implementation
    ttsModule = {
      synthesize: (text, config = {}) => {
        const sampleRate = 22050;
        const duration = 0.5; // 0.5 second
        const samples = Math.floor(sampleRate * duration);
        const audioData = new ArrayBuffer(samples * 2);
        const view = new Int16Array(audioData);
        
        // Generate a simple beep tone
        for (let i = 0; i < samples; i++) {
          const t = i / sampleRate;
          const frequency = 440; // A4 note
          view[i] = Math.sin(2 * Math.PI * frequency * t) * 8000;
        }
        
        return {
          audioData,
          sampleRate,
          duration
        };
      }
    };
    isInitialized = true;
    self.postMessage({ type: 'initialized' });
  }
}

// Process text to speech
async function synthesizeSpeech(text, config = {}) {
  if (!isInitialized || !ttsModule) {
    throw new Error('TTS not initialized');
  }
  
  try {
    const startTime = performance.now();
    
    // Preprocess text
    const processedText = preprocessText(text);
    
    // Run synthesis
    const result = ttsModule.synthesize(processedText, config);
    
    const endTime = performance.now();
    
    return {
      audioData: result.audioData,
      sampleRate: result.sampleRate,
      duration: result.duration,
      processingTime: endTime - startTime
    };
  } catch (error) {
    throw new Error('TTS synthesis failed: ' + error.message);
  }
}

// Preprocess text for TTS
function preprocessText(text) {
  // Clean and normalize text for TTS
  return text
    .trim()
    .replace(/[^\w\s.,!?-]/g, '') // Remove special characters
    .toLowerCase();
}

// Convert audio data to AudioBuffer
async function createAudioBuffer(audioData, sampleRate) {
  const audioContext = new OfflineAudioContext(1, audioData.byteLength / 2, sampleRate);
  const audioBuffer = audioContext.createBuffer(1, audioData.byteLength / 2, sampleRate);
  const channelData = audioBuffer.getChannelData(0);
  
  // Convert ArrayBuffer to Float32Array
  const int16Array = new Int16Array(audioData);
  for (let i = 0; i < int16Array.length; i++) {
    channelData[i] = int16Array[i] / 32768.0; // Normalize to [-1, 1]
  }
  
  return audioBuffer;
}

// Handle messages from main thread
self.onmessage = async function(e) {
  const { type, data } = e.data;
  
  switch (type) {
    case 'init':
      await initTTS();
      break;
      
    case 'synthesize':
      try {
        const result = await synthesizeSpeech(data.text, data.config);
        
        // Convert to AudioBuffer
        const audioBuffer = await createAudioBuffer(result.audioData, result.sampleRate);
        
        self.postMessage({
          type: 'synthesis',
          result: {
            audioBuffer: audioBuffer,
            duration: result.duration,
            processingTime: result.processingTime,
            timestamp: Date.now()
          }
        }, [audioBuffer]); // Transfer ownership
      } catch (error) {
        self.postMessage({
          type: 'error',
          error: error.message
        });
      }
      break;
      
    default:
      self.postMessage({
        type: 'error',
        error: 'Unknown message type: ' + type
      });
  }
};

// Initialize on load
initTTS(); 