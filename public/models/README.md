# WASM Models Directory

This directory should contain the compiled WebAssembly models for speech processing.

## Required Files

### Whisper Model
- **File**: `whisper-tiny.en.wasm`
- **Source**: Compiled from [Whisper.cpp](https://github.com/ggerganov/whisper.cpp)
- **Size**: ~39MB (tiny.en model)
- **Usage**: Local speech-to-text processing

### TTS Model  
- **File**: `tts-model.wasm`
- **Source**: Compiled from Coqui TTS or similar
- **Size**: ~50-100MB (depending on model)
- **Usage**: Local text-to-speech synthesis

## Getting the Models

### Option 1: Download Pre-compiled
1. Visit the Whisper.cpp releases page
2. Download the appropriate WASM model
3. Rename to `whisper-tiny.en.wasm`
4. Place in this directory

### Option 2: Compile from Source
1. Clone Whisper.cpp repository
2. Follow WASM compilation instructions
3. Copy the generated WASM file
4. Place in this directory

## Model Configuration

The models are loaded by the Web Workers:
- `whisper-worker.js` loads the Whisper model
- `tts-worker.js` loads the TTS model

## Caching

These models are cached by the service worker for offline use.
The first load will download the models, subsequent loads will use cached versions. 