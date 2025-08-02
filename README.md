# Coding Junior TTS

A progressive web app (PWA) that provides local speech-to-text and text-to-speech capabilities with AI-powered conversation. Built with Next.js, TypeScript, and WebAssembly for offline functionality.

## Features

- 🎤 **Local Speech-to-Text**: Uses Whisper.cpp compiled to WebAssembly for offline transcription
- 🤖 **AI Chat Integration**: Connects to OpenAI's Chat Completion API for intelligent responses
- 🔊 **Local Text-to-Speech**: Uses Coqui-style TTS models in WebAssembly for offline synthesis
- 📱 **Progressive Web App**: Installable, works offline after first load
- ⚡ **Performance Optimized**: Targets <1.2s total processing time
- 🎯 **Real-time Processing**: Live transcription with immediate response playback

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Microphone    │───▶│  Whisper WASM   │───▶│  OpenAI API     │
│   Input         │    │   (Web Worker)  │    │   (Chat GPT)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                       │
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Audio Output  │◀───│   TTS WASM      │◀───│   Response      │
│   (Speakers)    │    │  (Web Worker)   │    │   Text          │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Setup Instructions

### Prerequisites

- Node.js 18+ 
- npm or yarn
- OpenAI API key

### Installation

1. **Clone and install dependencies:**
   ```bash
   cd coding-junior-tts
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env.local` file in the root directory:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   NEXT_PUBLIC_APP_NAME="Coding Junior TTS"
   NEXT_PUBLIC_APP_DESCRIPTION="Local speech-to-text and text-to-speech with AI chat"
   ```

3. **Add WASM models:**
   Place the following files in the `public/models/` directory:
   - `whisper-tiny.en.wasm` - Whisper.cpp compiled model
   - `tts-model.wasm` - Coqui TTS compiled model

4. **Add PWA icons:**
   Place the following files in the `public/` directory:
   - `icon-192x192.png` - 192x192 app icon
   - `icon-512x512.png` - 512x512 app icon

5. **Start development server:**
   ```bash
   npm run dev
   ```

6. **Build for production:**
   ```bash
   npm run build
   npm start
   ```

## Usage

### Basic Workflow

1. **Grant microphone permissions** when prompted
2. **Click "Start Recording"** to begin speech input
3. **Speak clearly** - the app will show live transcription
4. **Click "Stop Recording"** when finished
5. **Wait for processing** - the app will:
   - Complete transcription
   - Send to OpenAI for response
   - Synthesize speech locally
   - Play back the response

### Offline Behavior

- **First Load**: Downloads and caches WASM models
- **Subsequent Loads**: Works completely offline
- **PWA Installation**: Can be installed as a native app
- **Service Worker**: Handles caching and offline functionality

### Performance Targets

- **STT Time**: <300ms
- **LLM Call Time**: <500ms  
- **TTS Time**: <400ms
- **Total Time**: <1.2s

## Technical Details

### Web Workers

- **Whisper Worker**: Handles speech-to-text processing
- **TTS Worker**: Handles text-to-speech synthesis
- **Background Processing**: Prevents UI blocking

### PWA Features

- **Service Worker**: Caches resources for offline use
- **Manifest**: App installation and native behavior
- **Responsive Design**: Works on mobile and desktop

### Audio Processing

- **Sample Rate**: 16kHz for optimal Whisper performance
- **Channels**: Mono for reduced processing
- **Format**: PCM for direct WASM processing

## Development

### Project Structure

```
src/
├── app/                 # Next.js App Router
│   ├── api/            # API routes
│   ├── globals.css     # Global styles
│   ├── layout.tsx      # Root layout
│   └── page.tsx        # Home page
├── components/         # React components
│   └── SpeechInterface.tsx
├── services/           # Business logic
│   └── AudioService.ts
└── types/              # TypeScript interfaces
    └── index.ts
public/
├── workers/            # Web Workers
│   ├── whisper-worker.js
│   └── tts-worker.js
├── models/             # WASM models
│   ├── whisper-tiny.en.wasm
│   └── tts-model.wasm
└── manifest.json       # PWA manifest
```

### Key Components

- **AudioService**: Manages audio recording and processing pipeline
- **SpeechInterface**: Main UI component with state management
- **Web Workers**: Handle CPU-intensive WASM operations
- **API Routes**: Proxy OpenAI requests with proper error handling

## Performance Monitoring

The app tracks and displays:
- Individual processing times (STT, LLM, TTS)
- Total conversation time
- Real-time status updates
- Error handling and recovery

## Troubleshooting

### Common Issues

1. **Microphone not working**
   - Check browser permissions
   - Ensure HTTPS in production
   - Try refreshing the page

2. **WASM models not loading**
   - Check network connectivity for first load
   - Verify model files are in correct location
   - Check browser console for errors

3. **OpenAI API errors**
   - Verify API key is set correctly
   - Check API key has sufficient credits
   - Review network connectivity

### Debug Mode

Enable debug logging by setting:
```env
NODE_ENV=development
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Acknowledgments

- [Whisper.cpp](https://github.com/ggerganov/whisper.cpp) for local STT
- [Coqui TTS](https://github.com/coqui-ai/TTS) for local TTS
- [Next.js](https://nextjs.org/) for the framework
- [OpenAI](https://openai.com/) for the chat API
