import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { registerSocketHandlers } from './socket/handlers.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

// Serve built client (for ngrok / production)
const distPath = path.join(__dirname, '../client/dist');
app.use(express.static(distPath));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', game: 'Undercover' });
});

// SPA fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// Store rooms in memory
const rooms = new Map();

io.on('connection', (socket) => {
  console.log(`[+] ${socket.id} connected`);
  registerSocketHandlers(io, socket, rooms);
});

httpServer.listen(PORT, () => {
  console.log(`Undercover server running on port ${PORT}`);
});
