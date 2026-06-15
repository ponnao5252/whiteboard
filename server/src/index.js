const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const httpServer = createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
  },
});

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Store canvas state so new users can see existing drawings
const rooms = new Map();

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('join-room', (roomId) => {
    socket.join(roomId);
    socket.data.roomId = roomId;

    // Send existing canvas state to newly joined user
    const state = rooms.get(roomId);
    if (state) {
      socket.emit('canvas-state', state);
    }
    console.log(`${socket.id} joined room: ${roomId}`);
  });

  socket.on('draw-start', (data) => {
    const { roomId, ...drawData } = data;
    socket.to(roomId).emit('draw-start', drawData);
  });

  socket.on('draw-move', (data) => {
    const { roomId, ...drawData } = data;
    socket.to(roomId).emit('draw-move', drawData);
  });

  socket.on('draw-end', (data) => {
    const { roomId } = data;
    socket.to(roomId).emit('draw-end');
  });

  socket.on('canvas-snapshot', ({ roomId, imageData }) => {
    rooms.set(roomId, imageData);
  });

  socket.on('clear-canvas', ({ roomId }) => {
    rooms.delete(roomId);
    socket.to(roomId).emit('clear-canvas');
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Allowing connections from: ${CLIENT_URL}`);
});
