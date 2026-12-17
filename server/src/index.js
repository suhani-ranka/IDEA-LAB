import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import { connectDB } from './config/db.js';
import { seedIfEmpty } from './seed/seedData.js';
import { setSocketIO } from './services/socketService.js';

import authRoutes from './routes/authRoutes.js';
import ownerAuthRoutes from './routes/ownerAuthRoutes.js';
import restaurantRoutes from './routes/restaurantRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import tableRoutes from './routes/tableRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import queueRoutes from './routes/queueRoutes.js';
import qrRoutes from './routes/qrRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});
setSocketIO(io);

io.on('connection', (socket) => {
  socket.emit('connected', { message: 'DINEZY Live Sync connected' });
});

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'DINEZY API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/owner', ownerAuthRoutes);
app.use('/api/restaurant', restaurantRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/feedback', feedbackRoutes);

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await connectDB();
  await seedIfEmpty();
  server.listen(PORT, () => {
    console.log(`[Server] DINEZY API & Socket.IO listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[Startup Failed]', err);
  process.exit(1);
});
