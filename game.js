'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const SKINS = {
  retro: {
    name: 'Retro',
    colors: [null, '#4dd0e1', '#ffd54f', '#ba68c8', '#81c784', '#e57373', '#7986cb', '#ffb74d'],
    boardBg: '#1a1a25',
    gridColor: '#22222e',
    drawBlock(ctx, x, y, colorIndex, size, alpha) {
      ctx.globalAlpha = alpha ?? 1;
      ctx.fillStyle = this.colors[colorIndex];
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      ctx.globalAlpha = 1;
    }
  },
  neon: {
    name: 'Neon',
    colors: [null, '#00ffff', '#ffff00', '#ff00ff', '#00ff88', '#ff4444', '#8888ff', '#ff8800'],
    boardBg: '#000005',
    gridColor: '#0d0d15',
    drawBlock(ctx, x, y, colorIndex, size, alpha) {
      const color = this.colors[colorIndex];
      const a = alpha ?? 1;
      ctx.globalAlpha = a;
      ctx.shadowColor = color;
      ctx.shadowBlur = a < 0.5 ? 6 : 18;
      ctx.fillStyle = color;
      ctx.fillRect(x * size + 2, y * size + 2, size - 4, size - 4);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(x * size + 4, y * size + 4, size - 8, size - 8);
      ctx.globalAlpha = 1;
    }
  },
  pastel: {
    name: 'Pastel',
    colors: [null, '#a8d8e8', '#ffeaa7', '#d4a5d8', '#b8e0bc', '#f4b8b8', '#b3bde8', '#ffd4a3'],
    boardBg: '#f8f4f0',
    gridColor: '#e8e0d8',
    drawBlock(ctx, x, y, colorIndex, size, alpha) {
      const color = this.colors[colorIndex];
      ctx.globalAlpha = alpha ?? 1;
      const bx = x * size + 2, by = y * size + 2, bw = size - 4, bh = size - 4, r = 5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, r);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, Math.floor(bh * 0.44), [r, r, 0, 0]);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  },
  pixel: {
    name: 'Pixel',
    colors: [null, '#1dc8c8', '#c8a000', '#8800c8', '#0a9410', '#c82828', '#2828c8', '#c86800'],
    boardBg: '#0d1117',
    gridColor: '#161c22',
    drawBlock(ctx, x, y, colorIndex, size, alpha) {
      const color = this.colors[colorIndex];
      ctx.globalAlpha = alpha ?? 1;
      ctx.fillStyle = color;
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(x * size + 1, y * size + size - 5, size - 2, 4);
      ctx.fillRect(x * size + size - 5, y * size + 1, 4, size - 6);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      ctx.fillRect(x * size + 1, y * size + 5, 4, size - 10);
      ctx.globalAlpha = 1;
    }
  }
};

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
const STORAGE_KEY = 'tetris_records';
const MAX_RECORDS = 5;

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const pauseMenu = document.getElementById('pause-menu');
const gameoverMenu = document.getElementById('gameover-menu');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const resumeBtn = document.getElementById('resume-btn');
const controlsBtn = document.getElementById('controls-btn');
const controlsPanel = document.getElementById('controls-panel');
const startLevelVal = document.getElementById('start-level-val');
const levelDec = document.getElementById('level-dec');
const levelInc = document.getElementById('level-inc');
const nameEntrySection = document.getElementById('name-entry-section');
const leaderboardSection = document.getElementById('leaderboard-section');
const playerNameInput = document.getElementById('player-name');
const saveScoreBtn = document.getElementById('save-score-btn');
const resetRecordsBtn = document.getElementById('reset-records-btn');
const leaderboardBody = document.getElementById('leaderboard-body');

let activeSkin;
let board, current, next, score, lines, level, combo, maxCombo;
let paused, gameOver, gameStarted, lastTime, dropAccum, dropInterval, animId;
let startLevel = 1;

// ---- Skin ----

function setSkin(name) {
  activeSkin = SKINS[name] || SKINS.retro;
  const resolvedName = Object.keys(SKINS).find(k => SKINS[k] === activeSkin) || 'retro';
  localStorage.setItem('tetris-skin', resolvedName);
  document.documentElement.style.setProperty('--board-bg', activeSkin.boardBg);
  document.body.dataset.skin = resolvedName;
  document.querySelectorAll('.skin-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.skin === resolvedName);
  });
}

// ---- LocalStorage ----

function loadRecords() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function saveRecord(name) {
  const records = loadRecords();
  records.push({ name, score, lines, maxCombo });
  records.sort((a, b) => b.score - a.score);
  records.splice(MAX_RECORDS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  return records;
}

function isTopScore() {
  const records = loadRecords();
  return records.length < MAX_RECORDS || score > records[records.length - 1].score;
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function renderLeaderboard(records, highlightIdx = -1) {
  if (!records.length) {
    leaderboardBody.innerHTML = '<tr><td colspan="5" class="no-records">Sin records aún</td></tr>';
    resetRecordsBtn.classList.add('hidden');
    return;
  }
  leaderboardBody.innerHTML = records.map((r, i) =>
    `<tr${i === highlightIdx ? ' class="record-highlight"' : ''}>
      <td>${i + 1}</td>
      <td>${esc(r.name)}</td>
      <td>${r.score.toLocaleString()}</td>
      <td>${r.lines}</td>
      <td>${r.maxCombo}x</td>
    </tr>`
  ).join('');
  resetRecordsBtn.classList.remove('hidden');
}

function showLeaderboard(highlightIdx = -1) {
  renderLeaderboard(loadRecords(), highlightIdx);
  leaderboardSection.classList.remove('hidden');
}

function hideLeaderboard() {
  leaderboardSection.classList.add('hidden');
}

// ---- Board ----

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
    level = Math.floor(lines / 10) + startLevel;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    updateHUD();
  }
  return cleared;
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
  const cleared = clearLines();
  if (cleared > 0) {
    combo++;
    if (combo > maxCombo) maxCombo = combo;
  } else {
    combo = 0;
  }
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

// ---- Drawing ----

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  activeSkin.drawBlock(context, x, y, colorIndex, size, alpha);
}

function drawGrid() {
  ctx.strokeStyle = activeSkin.gridColor;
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
  ctx.fillStyle = activeSkin.boardBg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  nextCtx.fillStyle = activeSkin.boardBg;
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

// ---- Game state ----

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Score: ${score.toLocaleString()} · Líneas: ${lines} · Combo: ${maxCombo}x`;
  restartBtn.textContent = 'Reiniciar';
  pauseMenu.classList.add('hidden');
  gameoverMenu.classList.remove('hidden');

  if (isTopScore()) {
    nameEntrySection.classList.remove('hidden');
    playerNameInput.value = '';
    playerNameInput.focus();
    hideLeaderboard();
  } else {
    nameEntrySection.classList.add('hidden');
    showLeaderboard();
  }

  overlay.classList.remove('hidden');
}

function showPauseMenu() {
  cancelAnimationFrame(animId);
  pauseMenu.classList.remove('hidden');
  gameoverMenu.classList.add('hidden');
  overlay.classList.remove('hidden');
}

function hidePauseMenu() {
  controlsPanel.classList.add('hidden');
  controlsBtn.textContent = 'Ver controles';
  pauseMenu.classList.add('hidden');
  overlay.classList.add('hidden');
}

function togglePause() {
  if (gameOver || !gameStarted) return;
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
  combo = 0;
  maxCombo = 0;
  paused = false;
  gameOver = false;
  gameStarted = true;
  dropInterval = Math.max(100, 1000 - (startLevel - 1) * 90);
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  hidePauseMenu();
  gameoverMenu.classList.add('hidden');
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

function showStartScreen() {
  overlayTitle.textContent = 'TETRIS';
  overlayScore.textContent = '';
  restartBtn.textContent = 'Jugar';
  nameEntrySection.classList.add('hidden');
  showLeaderboard();
  pauseMenu.classList.add('hidden');
  gameoverMenu.classList.remove('hidden');
  overlay.classList.remove('hidden');
}

// ---- Event listeners ----

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault();
    togglePause();
    return;
  }
  if (!gameStarted || paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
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

resumeBtn.addEventListener('click', () => {
  if (paused) togglePause();
});

restartBtn.addEventListener('click', init);
pauseRestartBtn.addEventListener('click', init);

controlsBtn.addEventListener('click', () => {
  controlsPanel.classList.toggle('hidden');
  controlsBtn.textContent = controlsPanel.classList.contains('hidden')
    ? 'Ver controles'
    : 'Ocultar controles';
});

levelDec.addEventListener('click', () => {
  if (startLevel > 1) {
    startLevel--;
    startLevelVal.textContent = startLevel;
  }
});

levelInc.addEventListener('click', () => {
  if (startLevel < 15) {
    startLevel++;
    startLevelVal.textContent = startLevel;
  }
});

saveScoreBtn.addEventListener('click', () => {
  const name = playerNameInput.value.trim() || 'Anónimo';
  const records = saveRecord(name);
  nameEntrySection.classList.add('hidden');
  const newIdx = records.findIndex(r => r.name === name && r.score === score);
  renderLeaderboard(records, newIdx);
  leaderboardSection.classList.remove('hidden');
});

playerNameInput.addEventListener('keydown', e => {
  if (e.code === 'Enter') saveScoreBtn.click();
});

resetRecordsBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  renderLeaderboard([]);
});

document.getElementById('skin-selector').addEventListener('click', e => {
  const btn = e.target.closest('.skin-btn');
  if (btn) setSkin(btn.dataset.skin);
});

setSkin(localStorage.getItem('tetris-skin') || 'retro');
showStartScreen();
