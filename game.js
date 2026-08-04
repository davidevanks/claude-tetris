'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#7986cb', // J - indigo
  '#ffb74d', // L - orange
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
];

const LINE_SCORES = [0, 100, 300, 500, 800];

// ---- Skin definitions ----

const SKINS = {
  retro: {
    name: 'Retro',
    colors: COLORS,
    boardBg: null, // use CSS default
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      context.fillStyle = color;
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      // highlight strip
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      context.globalAlpha = 1;
    }
  },

  neon: {
    name: 'Neon',
    colors: [
      null,
      '#00eeff', // I - electric cyan
      '#ffee00', // O - electric yellow
      '#ee00ff', // T - electric magenta
      '#00ff88', // S - electric green
      '#ff2244', // Z - electric red
      '#4488ff', // J - electric blue
      '#ff8800', // L - electric orange
    ],
    boardBg: '#050508',
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      const a = alpha ?? 1;
      context.globalAlpha = a;

      // Glow effect
      context.shadowColor = color;
      context.shadowBlur = alpha != null && alpha < 0.5 ? 4 : 16;

      context.fillStyle = color;
      context.fillRect(x * size + 2, y * size + 2, size - 4, size - 4);

      // Inner brighter center
      context.shadowBlur = 0;
      context.fillStyle = 'rgba(255,255,255,0.25)';
      context.fillRect(x * size + 4, y * size + 4, size - 8, size - 8);

      context.shadowBlur = 0;
      context.globalAlpha = 1;
    }
  },

  pastel: {
    name: 'Pastel',
    colors: [
      null,
      '#a8e6cf', // I - mint
      '#ffd3b6', // O - peach
      '#d4a5e6', // T - lavender
      '#b8e0b8', // S - sage
      '#ffaaa5', // Z - blush
      '#a5c8e1', // J - powder blue
      '#fce4a0', // L - butter
    ],
    boardBg: null,
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';

      const bx = x * size + 1;
      const by = y * size + 1;
      const bw = size - 2;
      const bh = size - 2;
      const r = 5; // corner radius

      // Rounded rectangle via arc
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(bx + r, by);
      context.lineTo(bx + bw - r, by);
      context.arcTo(bx + bw, by, bx + bw, by + r, r);
      context.lineTo(bx + bw, by + bh - r);
      context.arcTo(bx + bw, by + bh, bx + bw - r, by + bh, r);
      context.lineTo(bx + r, by + bh);
      context.arcTo(bx, by + bh, bx, by + bh - r, r);
      context.lineTo(bx, by + r);
      context.arcTo(bx, by, bx + r, by, r);
      context.closePath();
      context.fill();

      // Soft highlight
      context.fillStyle = 'rgba(255,255,255,0.35)';
      context.beginPath();
      context.moveTo(bx + r, by);
      context.lineTo(bx + bw - r, by);
      context.arcTo(bx + bw, by, bx + bw, by + r, r);
      context.lineTo(bx + bw, by + Math.min(6, bh));
      context.lineTo(bx, by + Math.min(6, bh));
      context.lineTo(bx, by + r);
      context.arcTo(bx, by, bx + r, by, r);
      context.closePath();
      context.fill();

      context.globalAlpha = 1;
    }
  },

  pixel: {
    name: 'Pixel Art',
    colors: COLORS,
    boardBg: null,
    drawBlock(context, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      const color = this.colors[colorIndex];
      context.globalAlpha = alpha ?? 1;
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';

      // Base fill
      context.fillStyle = color;
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);

      // Pixel-art detail: bright top-left bevel
      context.fillStyle = 'rgba(255,255,255,0.4)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 3); // top strip
      context.fillRect(x * size + 1, y * size + 1, 3, size - 2); // left strip

      // Dark bottom-right bevel
      context.fillStyle = 'rgba(0,0,0,0.35)';
      context.fillRect(x * size + 1, y * size + size - 4, size - 2, 3); // bottom strip
      context.fillRect(x * size + size - 4, y * size + 1, 3, size - 2); // right strip

      // 2×2 checkerboard inset detail in center
      const cx = x * size + Math.floor(size / 2) - 2;
      const cy = y * size + Math.floor(size / 2) - 2;
      const dotSize = 2;
      context.fillStyle = 'rgba(0,0,0,0.18)';
      context.fillRect(cx, cy, dotSize, dotSize);
      context.fillRect(cx + dotSize, cy + dotSize, dotSize, dotSize);
      context.fillStyle = 'rgba(255,255,255,0.18)';
      context.fillRect(cx + dotSize, cy, dotSize, dotSize);
      context.fillRect(cx, cy + dotSize, dotSize, dotSize);

      context.globalAlpha = 1;
    }
  }
};

// ---- Active skin state ----

let activeSkin = SKINS.retro;

// ---- Core game variables ----

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const pauseOverlay = document.getElementById('pause-overlay');
const resumeBtn = document.getElementById('resume-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const controlsBtn = document.getElementById('controls-btn');
const controlsList = document.getElementById('controls-list');
const startLevelSelect = document.getElementById('start-level-select');

// Persist startLevel in localStorage
let startLevel = parseInt(localStorage.getItem('tetris.startLevel'), 10) || 1;
startLevel = Math.min(Math.max(startLevel, 1), 15);
localStorage.setItem('tetris.startLevel', String(startLevel));
startLevelSelect.value = String(startLevel);

startLevelSelect.addEventListener('change', () => {
  startLevel = parseInt(startLevelSelect.value, 10);
  localStorage.setItem('tetris.startLevel', String(startLevel));
});

// applySkin and loadSkin are declared after canvas so canvas is never in TDZ when called.
function applySkin(skinKey) {
  activeSkin = SKINS[skinKey] || SKINS.retro;
  // Update board background for neon skin
  if (activeSkin.boardBg) {
    canvas.style.background = activeSkin.boardBg;
  } else {
    canvas.style.background = '';
  }
}

function loadSkin() {
  const saved = localStorage.getItem('tetris.skin');
  const skinEl = document.getElementById('skin-select');
  if (saved && SKINS[saved]) {
    skinEl.value = saved;
    applySkin(saved);
  } else {
    skinEl.value = 'retro';
    applySkin('retro');
  }
}

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.floor(Math.random() * 7) + 1;
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    level = startLevel + Math.floor(lines / 10);
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    updateHUD();
  }
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  merge();
  clearLines();
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  activeSkin.drawBlock(context, x, y, colorIndex, size, alpha);
}

function drawGrid() {
  ctx.strokeStyle = activeSkin.boardBg ? '#0d0d14' : '#22222e';
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
}

function showPauseMenu() {
  cancelAnimationFrame(animId);
  pauseOverlay.classList.remove('hidden');
}

function hidePauseMenu() {
  pauseOverlay.classList.add('hidden');
  // Also collapse the controls list when hiding the menu
  controlsList.classList.add('hidden');
  controlsBtn.textContent = 'Ver controles';
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    hidePauseMenu();
    lastTime = performance.now();
    loop(lastTime);
  } else {
    showPauseMenu();
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = startLevel;
  paused = false;
  gameOver = false;
  dropInterval = Math.max(100, 1000 - (startLevel - 1) * 90);
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  hidePauseMenu();
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

// Pause menu button handlers
resumeBtn.addEventListener('click', () => {
  if (paused) togglePause();
});

pauseRestartBtn.addEventListener('click', () => {
  init();
});

controlsBtn.addEventListener('click', () => {
  const isHidden = controlsList.classList.toggle('hidden');
  controlsBtn.textContent = isHidden ? 'Ver controles' : 'Ocultar controles';
});

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP' || e.code === 'Escape') {
    // Allow P/Escape to toggle pause only when not in game over state
    if (!gameOver) {
      togglePause();
    }
    return;
  }
  // Block all gameplay inputs when paused or game over
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      e.preventDefault();
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

// ---- Skin selector wiring ----

const skinSelect = document.getElementById('skin-select');
skinSelect.addEventListener('change', () => {
  const key = skinSelect.value;
  localStorage.setItem('tetris.skin', key);
  applySkin(key);
  if (current) draw();
  if (next) drawNext();
});

// Load persisted skin before first init
loadSkin();
init();
