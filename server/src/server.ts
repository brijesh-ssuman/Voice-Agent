import http from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { registerVoiceGateway } from './websocket/voice.gateway';

const app = createApp();
const server = http.createServer(app);
registerVoiceGateway(server);

server.listen(env.PORT,'0.0.0.0', () => {
  console.log(`AI Voice Agent server listening on port ${env.PORT}`);
});