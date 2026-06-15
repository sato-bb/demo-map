const socket = io();

const panel = document.getElementById('controlPanel');
const playerIcon = document.getElementById('playerIcon');
const controlHint = document.getElementById('controlHint');
const safePath = document.getElementById('safePath');
const statusText = document.getElementById('statusText');
const resetButton = document.getElementById('resetButton');

const MAP_WIDTH = 1000;
const MAP_HEIGHT = 560;
const PATH_WIDTH = 34;
const GOAL = { x: 910, y: 280 };
const GOAL_RADIUS = 48;
const HIT_MARGIN = 3;
const SAFE_ZONE_WIDTH = MAP_WIDTH * 0.2;
const INITIAL_POSITION = { x: SAFE_ZONE_WIDTH / 2, y: MAP_HEIGHT / 2 };

let localStatus = 'ready';
let pathSamples = [];
let cursorPosition = { ...INITIAL_POSITION };
let activePointer = null;

document.querySelector('.controller__label').textContent = 'CONTROLLER';
document.querySelector('.controller__title').textContent = 'イライラ棒';
document.querySelector('.controller__text').textContent =
  '左20%は安全地帯。道に合わせてから右へ進み、GOALを目指してください。';
document.getElementById('resetButton').textContent = 'RESET';
controlHint.textContent = 'ドラッグ / スワイプで操作';

function buildPathSamples() {
  const length = safePath.getTotalLength();
  const samples = [];

  for (let i = 0; i <= length; i += 3) {
    const point = safePath.getPointAtLength(i);
    samples.push({ x: point.x, y: point.y, length: i });
  }

  pathSamples = samples;
}

function getDistance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function getNearestPathInfo(point) {
  let nearest = pathSamples[0];
  let minDistance = Infinity;

  for (const sample of pathSamples) {
    const distance = getDistance(point, sample);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = sample;
    }
  }

  const totalLength = safePath.getTotalLength();
  const progress = Math.min(100, Math.max(0, (nearest.length / totalLength) * 100));

  return { distance: minDistance, progress };
}

function isOnPath(point) {
  return getNearestPathInfo(point).distance <= PATH_WIDTH / 2 + HIT_MARGIN;
}

function isInSafeZone(point) {
  return point.x <= SAFE_ZONE_WIDTH;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function mapToPanelPosition(point) {
  const rect = panel.getBoundingClientRect();
  return {
    x: (point.x / MAP_WIDTH) * rect.width,
    y: (point.y / MAP_HEIGHT) * rect.height
  };
}

function applyPointerDelta(clientX, clientY) {
  if (!activePointer) return;

  const rect = panel.getBoundingClientRect();
  const scaleX = MAP_WIDTH / rect.width;
  const scaleY = MAP_HEIGHT / rect.height;
  const dx = (clientX - activePointer.x) * scaleX;
  const dy = (clientY - activePointer.y) * scaleY;

  activePointer.x = clientX;
  activePointer.y = clientY;

  if (dx === 0 && dy === 0) return;

  processCursorMove({
    x: clamp(cursorPosition.x + dx, 0, MAP_WIDTH),
    y: clamp(cursorPosition.y + dy, 0, MAP_HEIGHT)
  });
}

function updateIconPosition() {
  const pos = mapToPanelPosition(cursorPosition);
  playerIcon.style.left = `${pos.x}px`;
  playerIcon.style.top = `${pos.y}px`;
}

function emitMove(payload) {
  socket.volatile.emit('game:move', payload);
}

function setLocalStatus(status, message) {
  localStatus = status;
  panel.classList.toggle('is-crash', status === 'crash');
  panel.classList.toggle('is-clear', status === 'clear');
  panel.classList.toggle('is-playing', status === 'playing');
  panel.classList.toggle('is-ready', status === 'ready');
  statusText.textContent = message;
}

function processCursorMove(point) {
  cursorPosition = point;
  updateIconPosition();

  if (localStatus === 'crash' || localStatus === 'clear') return;

  const distanceFromGoal = getDistance(point, GOAL);
  const pathInfo = getNearestPathInfo(point);
  const cursor = { x: point.x, y: point.y };
  const onPath = isOnPath(point);
  const inSafeZone = isInSafeZone(point);

  if (localStatus === 'ready') {
    if (inSafeZone) {
      const message = '安全地帯：自由に動かして道に合わせてください';
      statusText.textContent = message;
      emitMove({ cursor, progress: pathInfo.progress, message });
      return;
    }

    if (onPath) {
      setLocalStatus('playing', 'ゲームスタート');
      socket.emit('game:start', { cursor, progress: pathInfo.progress });
    } else {
      const message = '道を外れています。安全地帯に戻って位置を調整してください';
      statusText.textContent = message;
      emitMove({ cursor, progress: pathInfo.progress, message });
      return;
    }
  }

  if (localStatus === 'playing') {
    if (distanceFromGoal <= GOAL_RADIUS) {
      setLocalStatus('clear', 'CLEAR!');
      socket.emit('game:clear', { cursor, progress: 100 });
      return;
    }

    if (!onPath && !inSafeZone) {
      setLocalStatus('crash', 'ゲームオーバー');
      socket.emit('game:crash', { cursor, progress: pathInfo.progress });
      return;
    }

    emitMove({ cursor, progress: pathInfo.progress });
  }
}

function handlePointerDown(event) {
  if (localStatus === 'crash' || localStatus === 'clear') return;

  event.preventDefault();
  panel.setPointerCapture(event.pointerId);
  activePointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
}

function handlePointerMove(event) {
  if (localStatus === 'crash' || localStatus === 'clear') return;
  if (!activePointer || activePointer.id !== event.pointerId) return;

  applyPointerDelta(event.clientX, event.clientY);
}

function handlePointerUp(event) {
  if (activePointer?.id === event.pointerId) {
    activePointer = null;
  }

  if (panel.hasPointerCapture(event.pointerId)) {
    panel.releasePointerCapture(event.pointerId);
  }
}

function resetGame() {
  cursorPosition = { ...INITIAL_POSITION };
  setLocalStatus('ready', '安全地帯で位置を合わせてください');
  updateIconPosition();
  socket.emit('game:reset');
}

socket.on('state:update', (state) => {
  if (state.status === 'ready') {
    cursorPosition = { ...INITIAL_POSITION };
    setLocalStatus('ready', state.message);
    updateIconPosition();
    return;
  }

  if (state.status === 'crash' || state.status === 'clear') {
    setLocalStatus(state.status, state.message);
  }
});

buildPathSamples();
setLocalStatus('ready', '安全地帯で位置を合わせてください');
updateIconPosition();
panel.addEventListener('pointerdown', handlePointerDown);
panel.addEventListener('pointermove', handlePointerMove);
panel.addEventListener('pointerup', handlePointerUp);
panel.addEventListener('pointercancel', handlePointerUp);
resetButton.addEventListener('click', resetGame);
window.addEventListener('resize', () => {
  buildPathSamples();
  updateIconPosition();
});
