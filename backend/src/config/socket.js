const { Server } = require('socket.io');
const { verifyToken } = require('../utils/token');

let io = null;

const roomOf = (userId) => `user:${userId}`;

// Keeps a live connection to every open tab. Each user has a private room.
function startSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173' },
  });

  // The same check as in the auth middleware, once per connection
  io.use((socket, next) => {
    try {
      socket.data.userId = verifyToken(socket.handshake.auth.token).id;
      next();
    } catch {
      next(new Error('Not authorized'));
    }
  });

  io.on('connection', (socket) => socket.join(roomOf(socket.data.userId)));
  return io;
}

// Tells the user's other tabs and devices to load their data again. The tab that
// made the change (the sender) is left out, because it already shows the change.
function notifyUser(userId, event, senderId) {
  if (!io) return;
  io.to(roomOf(userId))
    .except(senderId || [])
    .emit(event);
}

module.exports = { startSocket, notifyUser };
