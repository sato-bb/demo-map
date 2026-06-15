const initialState = {
  status: 'ready',
  message: '安全地帯で位置を合わせてください',
  cursor: { x: 100, y: 280 },
  progress: 0,
  updatedAt: Date.now()
};

let state = { ...initialState };

function getState() {
  return state;
}

function setState(nextState) {
  state = {
    ...state,
    ...nextState,
    updatedAt: Date.now()
  };
  return state;
}

function resetState() {
  state = { ...initialState, updatedAt: Date.now() };
  return state;
}

module.exports = {
  getState,
  setState,
  resetState
};
