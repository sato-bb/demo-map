const { getState, setState, resetState } = require('./gameState');

function broadcastCursor(io, cursor) {
  io.volatile.emit('cursor:sync', cursor);
}

function setupSocket(io) {
  io.on('connection', (socket) => {
    const initial = getState();
    socket.emit('state:update', initial);
    if (initial.cursor) broadcastCursor(io, initial.cursor);

    socket.on('game:start', (payload = {}) => {
      const cursor = payload.cursor || { x: 0, y: 0 };
      const state = setState({
        status: 'playing',
        message: 'ゲームスタート',
        cursor,
        progress: payload.progress || 0
      });
      broadcastCursor(io, cursor);
      io.emit('state:update', state);
    });

    socket.on('game:move', (payload = {}) => {
      const current = getState();
      const cursor = payload.cursor || current.cursor;
      const nextMessage = payload.message || (current.status === 'ready' ? current.message : '慎重に進んでください');

      broadcastCursor(io, cursor);
      setState({
        status: current.status === 'ready' ? 'ready' : 'playing',
        message: nextMessage,
        cursor,
        progress: payload.progress ?? current.progress
      });

      if (nextMessage !== current.message) {
        io.emit('state:update', getState());
      }
    });

    socket.on('game:crash', (payload = {}) => {
      const cursor = payload.cursor || getState().cursor;
      const state = setState({
        status: 'crash',
        message: 'ゲームオーバー',
        cursor,
        progress: payload.progress ?? getState().progress
      });
      broadcastCursor(io, cursor);
      io.emit('state:update', state);
    });

    socket.on('game:clear', (payload = {}) => {
      const cursor = payload.cursor || getState().cursor;
      const state = setState({
        status: 'clear',
        message: 'CLEAR!',
        cursor,
        progress: 100
      });
      broadcastCursor(io, cursor);
      io.emit('state:update', state);
    });

    socket.on('game:reset', () => {
      const state = resetState();
      broadcastCursor(io, state.cursor);
      io.emit('state:update', state);
    });
  });
}

module.exports = setupSocket;
