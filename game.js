'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const SKINS = {
  retro: {
    colors: [null, '#4dd0e1', '#ffd54f', '#ba68c8', '#81c784', '#e57373', '#7986cb', '#ffb74d'],
    bgColor: '#1a1a25',
    gridColor: '#22222e',
    drawBlock(context, x, y, ci, size, alpha) {
      if (!ci) return;
      context.globalAlpha = alpha ?? 1;
      context.fillStyle = this.colors[ci];
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      context.globalAlpha = 1;
    }
  },
  neon: {
    colors: [null, '#00ffff', '#ffff00', '#ff00ff', '#00ff88', '#ff3366', '#6688ff', '#ff8800'],
    bgColor: '#000000',
    gridColor: 'rgba(0,255,255,0.06)',
    drawBlock(context, x, y, ci, size, alpha) {
      if (!ci) return;
      const color = this.colors[ci];
      context.globalAlpha = alpha ?? 1;
      context.shadowColor = color;
      context.shadowBlur = 14;
      context.fillStyle = color;
      context.fillRect(x * size + 2, y * size + 2, size - 4, size - 4);
      context.shadowBlur = 0;
      context.fillStyle = 'rgba(255,255,255,0.22)';
      context.fillRect(x * size + 7, y * size + 7, size - 14, size - 14);
      context.globalAlpha = 1;
    }
  },
  pastel: {
    colors: [null, '#a8dce8', '#fde6a0', '#d8b8f8', '#b8e8b8', '#f8c4c4', '#c4ccf4', '#fddaac'],
    bgColor: '#f8f2ff',
    gridColor: 'rgba(180,160,220,0.2)',
    drawBlock(context, x, y, ci, size, alpha) {
      if (!ci) return;
      context.globalAlpha = alpha ?? 1;
      context.fillStyle = this.colors[ci];
      context.beginPath();
      context.roundRect(x * size + 2, y * size + 2, size - 4, size - 4, 6);
      context.fill();
      context.fillStyle = 'rgba(255,255,255,0.5)';
      context.beginPath();
      context.roundRect(x * size + 3, y * size + 3, size - 6, Math.floor((size - 6) * 0.4), [5, 5, 0, 0]);
      context.fill();
      context.globalAlpha = 1;
    }
  },
  pixel: {
    colors: [null, '#00b8d9', '#f6c90e', '#9c27b0', '#4caf50', '#f44336', '#3f51b5', '#ff9800'],
    bgColor: '#111111',
    gridColor: 'rgba(80,80,80,0.35)',
    drawBlock(context, x, y, ci, size, alpha) {
      if (!ci) return;
      const color = this.colors[ci];
      const bx = x * size, by = y * size;
      context.globalAlpha = alpha ?? 1;
      context.fillStyle = color;
      context.fillRect(bx + 1, by + 1, size - 2, size - 2);
      context.fillStyle = 'rgba(255,255,255,0.55)';
      context.fillRect(bx + 1, by + 1, size - 2, 3);
      context.fillRect(bx + 1, by + 1, 3, size - 2);
      context.fillStyle = 'rgba(0,0,0,0.45)';
      context.fillRect(bx + 1, by + size - 4, size - 2, 3);
      context.fillRect(bx + size - 4, by + 1, 3, size - 2);
      const step = Math.floor(size / 3);
      context.fillStyle = 'rgba(0,0,0,0.12)';
      for (let i = 1; i < 3; i++) {
        context.fillRect(bx + 1 + step * i, by + 4, 1, size - 7);
        context.fillRect(bx + 4, by + 1 + step * i, size - 7, 1);
      }
      context.globalAlpha = 1;
    }
  }
};

let activeSkin = SKINS.retro;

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
const RECORDS_KEY = 'tetrisRecords';
const MAX_RECORDS = 5;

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
const pauseSection = document.getElementById('pause-section');
const resumeBtn = document.getElementById('resume-btn');
const restartBtn = document.getElementById('restart-btn');
const controlsToggleBtn = document.getElementById('controls-toggle-btn');
const controlsList = document.getElementById('controls-list');
const levelDecBtn = document.getElementById('level-dec');
const levelIncBtn = document.getElementById('level-inc');
const startLevelVal = document.getElementById('start-level-val');
const gameoverSection = document.getElementById('gameover-section');
const nameInputSection = document.getElementById('name-input-section');
const playerNameInput = document.getElementById('player-name');
const saveRecordBtn = document.getElementById('save-record-btn');
const overlayLeaderboard = document.getElementById('overlay-leaderboard');
const sidebarLeaderboard = document.getElementById('sidebar-leaderboard');
const resetRecordsBtn = document.getElementById('reset-records-btn');
const restartGoBtn = document.getElementById('restart-go-btn');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let maxCombo, pendingRecord;
let startLevel = 1;

// --- Records ---

function loadRecords() {
  try { return JSON.parse(localStorage.getItem(RECORDS_KEY)) || []; }
  catch { return []; }
}

function isNewRecord(s) {
  const recs = loadRecords();
  return recs.length < MAX_RECORDS || s > recs[recs.length - 1].score;
}

function saveRecord(name) {
  const recs = loadRecords();
  const entry = {
    name: (name || '---').trim().slice(0, 12) || '---',
    score,
    lines,
    combo: maxCombo,
  };
  recs.push(entry);
  recs.sort((a, b) => b.score - a.score);
  recs.splice(MAX_RECORDS);
  const idx = recs.indexOf(entry);
  localStorage.setItem(RECORDS_KEY, JSON.stringify(recs));
  pendingRecord = false;
  renderLeaderboards(idx);
}

function resetRecords() {
  localStorage.removeItem(RECORDS_KEY);
  renderLeaderboards();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function renderLeaderboards(highlightIdx = -1) {
  const recs = loadRecords();

  sidebarLeaderboard.innerHTML = recs.length
    ? recs.map((r, i) =>
        `<div class="record-row${i === highlightIdx ? ' record-new' : ''}">` +
        `<span class="record-rank">${i + 1}</span>` +
        `<span class="record-name">${escapeHtml(r.name || '---')}</span>` +
        `<span class="record-score">${r.score.toLocaleString()}</span>` +
        `</div>`
      ).join('')
    : '<span class="no-records">Sin récords</span>';

  overlayLeaderboard.innerHTML = recs.length
    ? `<table class="leaderboard-table"><thead><tr>` +
      `<th>#</th><th>Nombre</th><th>Score</th><th>L</th><th>×</th>` +
      `</tr></thead><tbody>` +
      recs.map((r, i) =>
        `<tr${i === highlightIdx ? ' class="record-new"' : ''}>` +
        `<td>${i + 1}</td><td>${escapeHtml(r.name || '---')}</td>` +
        `<td>${r.score.toLocaleString()}</td><td>${r.lines}</td>` +
        `<td>${r.combo || '—'}</td></tr>`
      ).join('') +
      `</tbody></table>`
    : '<span class="no-records">Sin récords todavía</span>';
}

// --- Board ---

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
    if (cleared > maxCombo) maxCombo = cleared;
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    level = Math.floor(lines / 10) + 1;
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
  ctx.fillStyle = activeSkin.bgColor;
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
  nextCtx.fillStyle = activeSkin.bgColor;
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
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
  overlayTitle.classList.remove('paused');
  const comboText = maxCombo > 0 ? `×${maxCombo}` : '—';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()} · Líneas: ${lines} · Combo: ${comboText}`;
  pauseSection.classList.add('hidden');
  gameoverSection.classList.remove('hidden');
  pendingRecord = isNewRecord(score);
  if (pendingRecord) {
    nameInputSection.classList.remove('hidden');
    playerNameInput.value = '';
    setTimeout(() => playerNameInput.focus(), 50);
  } else {
    nameInputSection.classList.add('hidden');
  }
  renderLeaderboards();
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    overlay.classList.add('hidden');
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayTitle.classList.add('paused');
    overlayScore.textContent = '';
    controlsList.classList.add('hidden');
    controlsToggleBtn.textContent = '? Ver controles';
    pauseSection.classList.remove('hidden');
    gameoverSection.classList.add('hidden');
    overlay.classList.remove('hidden');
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
  lines = (startLevel - 1) * 10;
  level = startLevel;
  maxCombo = 0;
  pendingRecord = false;
  paused = false;
  gameOver = false;
  dropInterval = Math.max(100, 1000 - (startLevel - 1) * 90);
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  pauseSection.classList.add('hidden');
  gameoverSection.classList.add('hidden');
  nameInputSection.classList.add('hidden');
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
  renderLeaderboards();
}

function setSkin(name) {
  activeSkin = SKINS[name] || SKINS.retro;
  document.body.dataset.skin = name;
  document.querySelectorAll('.skin-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.skin === name);
  });
  localStorage.setItem('tetris-skin', name);
}

document.getElementById('skin-picker').addEventListener('click', e => {
  const btn = e.target.closest('.skin-btn');
  if (btn) setSkin(btn.dataset.skin);
});

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
  if (paused || gameOver) return;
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

resumeBtn.addEventListener('click', () => togglePause());
restartBtn.addEventListener('click', init);
restartGoBtn.addEventListener('click', () => {
  if (pendingRecord) saveRecord(playerNameInput.value);
  init();
});
saveRecordBtn.addEventListener('click', () => {
  if (!pendingRecord) return;
  saveRecord(playerNameInput.value);
  nameInputSection.classList.add('hidden');
});
playerNameInput.addEventListener('keydown', e => {
  if (e.code === 'Enter') saveRecordBtn.click();
});
resetRecordsBtn.addEventListener('click', resetRecords);
controlsToggleBtn.addEventListener('click', () => {
  const nowHidden = controlsList.classList.toggle('hidden');
  controlsToggleBtn.textContent = nowHidden ? '? Ver controles' : '× Ocultar controles';
});
levelDecBtn.addEventListener('click', () => {
  if (startLevel > 1) { startLevel--; startLevelVal.textContent = startLevel; }
});
levelIncBtn.addEventListener('click', () => {
  if (startLevel < 15) { startLevel++; startLevelVal.textContent = startLevel; }
});

setSkin(localStorage.getItem('tetris-skin') || 'retro');
init();
