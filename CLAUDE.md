# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the game

No build step — open `index.html` directly or serve it with any static server:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

On Windows: `start index.html` also works for a quick check.

## Architecture

Three files, no dependencies, no bundler:

- `index.html` — DOM structure: a 300×600 `<canvas id="board">` for the playfield, a `<canvas id="next-canvas">` (120×120) for the next-piece preview, a sidebar with score/lines/level, and a hidden `#overlay` div for PAUSE and GAME OVER states.
- `style.css` — dark/retro arcade theme; uses flexbox, CSS variables, and `backdrop-filter` on the overlay.
- `game.js` — all game logic (~300 lines, `'use strict'`, no modules).

### Key data model (`game.js`)

- `board` — `ROWS × COLS` (20×10) matrix; cells are `0` (empty) or a color index `1–7`.
- `current` / `next` — piece objects `{ type, shape, x, y }` where `shape` is a 2-D matrix.
- `PIECES` — piece shapes encoded with their own color index so a single `drawBlock` call handles both the board and the active piece.

### Core function map

| Function | Role |
|---|---|
| `collide(shape, ox, oy)` | Bounds + overlap check |
| `rotateCW(shape)` | Transpose + row-reverse |
| `tryRotate()` | Applies rotation with ±1/±2 column wall kicks |
| `ghostY()` | Projects current piece to landing row |
| `lockPiece()` | `merge → clearLines → spawn` |
| `clearLines()` | Bottom-up scan; splice + unshift empty row |
| `loop(ts)` | `requestAnimationFrame` game loop; accumulates `dropAccum` |
| `init()` | Full reset; also wired to the Restart button |

### Speed formula

`dropInterval = Math.max(100, 1000 − (level − 1) × 90)` ms. Level increments every 10 lines.

### Scoring

`LINE_SCORES = [0, 100, 300, 500, 800]` × current level. Hard drop adds 2 pts/cell; soft drop adds 1 pt/row.

## Tuning constants

Changing `COLS`, `ROWS`, or `BLOCK` in `game.js` requires matching updates to `width`/`height` on `<canvas id="board">` in `index.html` (`COLS × BLOCK` and `ROWS × BLOCK`).
