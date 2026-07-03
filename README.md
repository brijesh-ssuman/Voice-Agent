# AI Voice Agent

Phase 1 of a production-oriented AI voice assistant built with Express, Vite, Socket.IO, Supabase Auth, Google Gemini, and Sarvam AI.

## Prerequisites

- Node.js 22 or newer
- npm 10 or newer
- A Supabase project with Google OAuth enabled
- Gemini and Sarvam API credentials
- An Ubuntu VPS with Nginx and PM2 for deployment

## Environment Setup

1. Copy `.env.example` to `.env`.
2. Fill in every variable.
3. Configure Google OAuth in Supabase and set the redirect URL to your `APP_BASE_URL`.

## Local Development

```bash
npm install
npm run dev
```

The server runs the API and Socket.IO namespace. The client connects to the backend through the Vite proxy during development.

## Production Build

```bash
npm install
npm run build
```

## PM2 Start

```bash
pm2 start ecosystem.config.js --env production
```

Nginx should proxy all traffic to the Express server, which serves the built client, API routes, and WebSocket traffic.

## Phase 2 Readiness

The voice pipeline is separated from telephony concerns so Phase 2 can add Plivo or another telephony adapter without changing the core transcription, LLM, or TTS flow.