const { Server } = require('socket.io');
const { verifyToken } = require('../utils/token');

const MAX_TIMER = 2 ** 31 - 1; // about 24 days, the longest time setTimeout accepts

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
      const { id, exp } = verifyToken(socket.handshake.auth.token);
      socket.data.userId = id;
      socket.data.expiresAt = exp * 1000; // the token holds seconds
      next();
    } catch {
      next(new Error('Not authorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(roomOf(socket.data.userId));
    // A connection may not outlive the token it was opened with
    const timeLeft = Math.min(socket.data.expiresAt - Date.now(), MAX_TIMER);
    const timer = setTimeout(() => socket.disconnect(true), timeLeft);
    socket.on('disconnect', () => clearTimeout(timer));
  });
  return io;
}

// Tells the user's other tabs and devices to load their data again. The tab that
// made the change (the sender) is left out, because it already shows the change.
function notifyUser(userId, event, senderId) {
  if (!io) return;
  // The id comes from a request header, so check that it really is a tab of this user
  const isOwnTab = io.sockets.sockets.get(senderId)?.data.userId === userId;
  io.to(roomOf(userId))
    .except(isOwnTab ? senderId : [])
    .emit(event);
}

module.exports = { startSocket, notifyUser };
