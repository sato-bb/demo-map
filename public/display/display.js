const socket = io();

const root = document.getElementById('displayRoot');
const stage = document.getElementById('stage');
const gamePanel = document.getElementById('gamePanel');
const cursorDot = document.getElementById('cursorDot');
const statusText = document.getElementById('statusText');
const messageText = document.getElementById('messageText');

const MAP_WIDTH = 1000;
const MAP_HEIGHT = 560;
const INITIAL_POSITION = { x: 100, y: 280 };

let lastStatus = null;
let pendingCursor = null;
let cursorFrameId = null;

document.querySelector('.display__label').textContent = 'DISPLAY';
document.querySelector('.display__title').textContent = 'イライラ棒チャレンジ';
document.querySelector('.maze__zone-label').textContent = 'SAFE ZONE';
document.querySelector('.maze__text').textContent = 'GOAL';

function setClass(status) {
  root.classList.toggle('is-playing', status === 'playing');
  root.classList.toggle('is-crash', status === 'crash');
  root.classList.toggle('is-clear', status === 'clear');
  gamePanel.classList.toggle('is-crash', status === 'crash');
  gamePanel.classList.toggle('is-clear', status === 'clear');
}

function updateCursor(cursor) {
  const x = cursor?.x ?? INITIAL_POSITION.x;
  const y = cursor?.y ?? INITIAL_POSITION.y;
  cursorDot.style.left = `${(x / MAP_WIDTH) * 100}%`;
  cursorDot.style.top = `${(y / MAP_HEIGHT) * 100}%`;
}

function scheduleCursorUpdate(cursor) {
  pendingCursor = cursor;
  if (cursorFrameId) return;

  cursorFrameId = requestAnimationFrame(() => {
    updateCursor(pendingCursor);
    cursorFrameId = null;
  });
}

function renderState(state) {
  setClass(state.status);
  messageText.textContent = state.message;

  if (state.status === 'ready') statusText.textContent = 'READY';
  if (state.status === 'playing') statusText.textContent = 'PLAYING';
  if (state.status === 'crash') statusText.textContent = 'GAME OVER';
  if (state.status === 'clear') statusText.textContent = 'CLEAR!';

  if (state.status === 'crash' && lastStatus !== 'crash') {
    stage.classList.remove('is-shaking');
    void stage.offsetWidth;
    stage.classList.add('is-shaking');
  }

  lastStatus = state.status;
}

updateCursor(INITIAL_POSITION);
socket.on('cursor:sync', scheduleCursorUpdate);
socket.on('state:update', (state) => {
  if (state.cursor) scheduleCursorUpdate(state.cursor);
  renderState(state);
});
