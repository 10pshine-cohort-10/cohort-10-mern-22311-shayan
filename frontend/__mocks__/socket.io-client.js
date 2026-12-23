// Jest uses this file instead of the real socket.io-client, so the tests need no server
const handlers = {};

export const socket = {
  id: 'this-window',
  on: (name, handler) => {
    handlers[name] = handler;
  },
  io: { on: () => {} },
  disconnect: jest.fn(),
};

export const io = jest.fn(() => socket);

// Pretends that the server sent an event
export const receive = (name) => handlers[name]();
