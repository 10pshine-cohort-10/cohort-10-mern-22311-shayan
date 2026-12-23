import { io } from 'socket.io-client';

// The server sends these when something was changed in another tab or on another device
const EVENTS = ['notes:changed', 'todos:changed'];

let socket = null;

// The hooks listen on "window", so they do not need to know about the socket
export const announce = (name) => window.dispatchEvent(new Event(name));

export const getSocketId = () => socket?.id;

export function connectLive(token) {
  socket = io({ auth: { token } });
  EVENTS.forEach((name) => socket.on(name, () => announce(name)));
  // Something may have changed while the connection was down
  socket.io.on('reconnect', () => EVENTS.forEach(announce));
}

export function disconnectLive() {
  socket?.disconnect();
  socket = null;
}
