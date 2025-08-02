# Setup Guide

## Environment Configuration

Create a `.env.local` file in the root directory with the following content:

```env
# OpenAI API Configuration
# Get your API key from: https://platform.openai.com/api-keys
OPENAI_API_KEY=your_openai_api_key_here

# App Configuration
NEXT_PUBLIC_APP_NAME="Coding Junior TTS"
NEXT_PUBLIC_APP_DESCRIPTION="Local speech-to-text and text-to-speech with AI chat"

# Development Settings
NODE_ENV=development
```

## Getting OpenAI API Key

1. Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key and paste it in your `.env.local` file

## Running the App

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start development server:
   ```bash
   npm run dev
   ```

3. Open http://localhost:3000 in your browser

## Testing Without API Key

The app will work in demo mode without an OpenAI API key:
- Speech-to-text will use mock responses
- Text-to-speech will generate beep sounds
- Chat responses will be mock messages

## Adding Real Models

### Whisper Model
1. Download `whisper-tiny.en.wasm` from [Whisper.cpp releases](https://github.com/ggerganov/whisper.cpp/releases)
2. Place in `public/models/whisper-tiny.en.wasm`

### TTS Model
1. Compile or download a Coqui TTS WASM model
2. Place in `public/models/tts-model.wasm`

## PWA Icons

Replace the placeholder icons with actual PNG files:
- `public/icon-192x192.png` (192x192 pixels)
- `public/icon-512x512.png` (512x512 pixels) 