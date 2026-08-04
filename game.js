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

const LS_HIGHSCORES = 'tetris.highscores';
const LS_BEST_COMBO = 'tetris.bestCombo';
const LS_MAX_LINES  = 'tetris.maxLines';

const canvas     = document.getElementById('board');
const ctx        = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx    = nextCanvas.getContext('2d');
const scoreEl    = document.getElementById('score');
const linesEl    = document.getElementById('lines');
const levelEl    = document.getElementById('level');

// Game-over / pause overlay elements
const overlay          = document.getElementById('overlay');
const overlayTitle     = document.getElementById('overlay-title');
const overlayScore     = document.getElementById('overlay-score');
const nameEntry        = document.getElementById('name-entry');
const playerNameInput  = document.getElementById('player-name');
const saveBtn          = document.getElementById('save-btn');
const scoresTableCont  = document.getElementById('scores-table-container');
const resetRecordsBtn  = document.getElementById('reset-records-btn');
const restartBtn       = document.getElementById('restart-btn');

// Start-screen overlay elements
const startOverlay     = document.getElementById('start-overlay');
const startScoresCont  = document.getElementById('start-scores-container');
const startResetBtn    = document.getElementById('start-reset-btn');
const playBtn          = document.getElementById('play-btn');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let combo, bestComboSession, maxLinesSingle;

// ---- localStorage helpers ----

function loadHighScores() {
  try {
    const raw = localStorage.getItem(LS_HIGHSCORES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 5);
  } catch (_) {
    return [];
  }
}

function saveHighScores(scores) {
  try {
    localStorage.setItem(LS_HIGHSCORES, JSON.stringify(scores.slice(0, 5)));
  } catch (_) {}
}

function loadBestCombo() {
  const v = parseInt(localStorage.getItem(LS_BEST_COMBO), 10);
  return isNaN(v) ? 0 : v;
}

function loadMaxLines() {
  const v = parseInt(localStorage.getItem(LS_MAX_LINES), 10);
  return isNaN(v) ? 0 : v;
}

function qualifiesForTop5(score) {
  const scores = loadHighScores();
  if (scores.length < 5) return true;
  return score > scores[scores.length - 1].score;
}

function addHighScore(name, sc) {
  const scores = loadHighScores();
  scores.push({ name: name.trim() || 'Anónimo', score: sc });
  scores.sort((a, b) => b.score - a.score);
  const top5 = scores.slice(0, 5);
  saveHighScores(top5);
  return top5;
}

function resetAllRecords() {
  localStorage.removeItem(LS_HIGHSCORES);
  localStorage.removeItem(LS_BEST_COMBO);
  localStorage.removeItem(LS_MAX_LINES);
}

// ---- UI rendering helpers ----

function buildScoresHTML(highlightScore) {
  const scores = loadHighScores();
  const bestCombo = loadBestCombo();
  const maxLines  = loadMaxLines();

  let html = '<div class="scores-section">';
  html += '<p class="scores-title">RÉCORDS</p>';

  if (scores.length === 0) {
    html += '<p class="scores-empty">Sin récords aún</p>';
  } else {
    html += '<table class="scores-table">';
    html += '<thead><tr><th>#</th><th>Nombre</th><th>Puntuación</th></tr></thead>';
    html += '<tbody>';
    scores.forEach((entry, i) => {
      const isHighlight = highlightScore !== undefined && entry.score === highlightScore && i === scores.findIndex(e => e.score === highlightScore);
      html += `<tr class="${isHighlight ? 'highlight' : ''}">`;
      html += `<td>${i + 1}</td>`;
      html += `<td>${escapeHtml(entry.name)}</td>`;
      html += `<td>${entry.score.toLocaleString()}</td>`;
      html += '</tr>';
    });
    html += '</tbody></table>';
  }

  html += '</div>';

  // Records row
  html += '<div class="records-row">';
  html += `<div class="record-item"><span class="record-label">Combo</span><span class="record-value">${bestCombo}</span></div>`;
  html += `<div class="record-item"><span class="record-label">Líneas</span><span class="record-value">${maxLines}</span></div>`;
  html += '</div>';

  return html;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderStartScreen() {
  startScoresCont.innerHTML = buildScoresHTML();
  const scores = loadHighScores();
  if (scores.length > 0) {
    startResetBtn.classList.remove('hidden');
  } else {
    startResetBtn.classList.add('hidden');
  }
}

// ---- Game functions ----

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
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    // Combo tracking
    combo++;
    if (combo > bestComboSession) bestComboSession = combo;
    // Max lines in a single clear
    if (cleared > maxLinesSingle) maxLinesSingle = cleared;
    updateHUD();
  } else {
    // No lines cleared — reset combo
    combo = 0;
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
  if (!colorIndex) return;
  const color = COLORS[colorIndex];
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
  context.globalAlpha = 1;
}

function drawGrid() {
  ctx.strokeStyle = '#22222e';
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

function persistSessionRecords() {
  // Update bestCombo in localStorage if session beat it
  const storedCombo = loadBestCombo();
  if (bestComboSession > storedCombo) {
    try { localStorage.setItem(LS_BEST_COMBO, String(bestComboSession)); } catch (_) {}
  }
  // Update maxLines in localStorage if session beat it
  const storedMax = loadMaxLines();
  if (maxLinesSingle > storedMax) {
    try { localStorage.setItem(LS_MAX_LINES, String(maxLinesSingle)); } catch (_) {}
  }
}

function showGameOverTable(highlightScore) {
  nameEntry.classList.add('hidden');
  scoresTableCont.innerHTML = buildScoresHTML(highlightScore);
  scoresTableCont.classList.remove('hidden');
  resetRecordsBtn.classList.remove('hidden');
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);

  // Persist session records before showing overlay
  persistSessionRecords();

  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;

  // Hide table container initially
  scoresTableCont.classList.add('hidden');
  scoresTableCont.innerHTML = '';
  resetRecordsBtn.classList.add('hidden');

  if (qualifiesForTop5(score)) {
    nameEntry.classList.remove('hidden');
    playerNameInput.value = '';
    overlay.classList.remove('hidden');
    // Focus input after the overlay is visible
    setTimeout(() => playerNameInput.focus(), 50);
  } else {
    showGameOverTable(undefined);
    overlay.classList.remove('hidden');
  }
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    lastTime = performance.now();
    loop(lastTime);
    // Hide overlay sections that are game-over specific
    nameEntry.classList.add('hidden');
    scoresTableCont.classList.add('hidden');
    resetRecordsBtn.classList.add('hidden');
    overlay.classList.add('hidden');
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    nameEntry.classList.add('hidden');
    scoresTableCont.classList.add('hidden');
    resetRecordsBtn.classList.add('hidden');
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
  board         = createBoard();
  score         = 0;
  lines         = 0;
  level         = 1;
  paused        = false;
  gameOver      = false;
  dropInterval  = 1000;
  dropAccum     = 0;
  lastTime      = performance.now();
  combo         = 0;
  bestComboSession = 0;
  maxLinesSingle   = 0;
  next = randomPiece();
  spawn();
  updateHUD();
  // Hide game-over overlay
  nameEntry.classList.add('hidden');
  scoresTableCont.classList.add('hidden');
  resetRecordsBtn.classList.add('hidden');
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

// ---- Event handlers ----

saveBtn.addEventListener('click', () => {
  const name = playerNameInput.value.trim() || 'Anónimo';
  addHighScore(name, score);
  showGameOverTable(score);
});

playerNameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') saveBtn.click();
});

restartBtn.addEventListener('click', () => {
  // Show the start screen again so player sees the updated table
  renderStartScreen();
  startOverlay.classList.remove('hidden');
  overlay.classList.add('hidden');
});

playBtn.addEventListener('click', () => {
  startOverlay.classList.add('hidden');
  init();
});

resetRecordsBtn.addEventListener('click', () => {
  resetAllRecords();
  // Rebuild table (now empty) and hide the reset button
  nameEntry.classList.add('hidden');
  scoresTableCont.innerHTML = buildScoresHTML();
  scoresTableCont.classList.remove('hidden');
  resetRecordsBtn.classList.add('hidden');
});

startResetBtn.addEventListener('click', () => {
  resetAllRecords();
  renderStartScreen();
});

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') { togglePause(); return; }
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

// ---- Boot: show start screen, do NOT call init() yet ----
renderStartScreen();
// startOverlay is visible by default (no 'hidden' class in HTML)
