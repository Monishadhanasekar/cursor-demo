(() => {
  const canvas = document.getElementById("game");
  const scoreEl = document.getElementById("score");
  const statusEl = document.getElementById("status");
  const overlayEl = document.getElementById("overlay");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlayBodyEl = document.getElementById("overlay-body");

  // Grid-based MVP settings (keep these simple and fixed).
  const GRID_COLS = 24;
  const GRID_ROWS = 18;
  const CELL_SIZE = 20; // must match the CSS canvas size (480x360).

  const TICK_MS = 110;

  const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  const COLORS = {
    bg: "#0b1020",
    snakeHead: "#7CFF6B",
    snakeBody: "#2AC55E",
    snakeOutline: "rgba(0,0,0,0.35)",
    food: "#FF3B3B",
    foodOutline: "rgba(0,0,0,0.35)",
  };

  let ctx = null;
  let intervalId = null;

  let snake = [];
  let dir = DIRS.right;
  let nextDir = DIRS.right;
  let food = { x: 10, y: 10 };
  let score = 0;

  let paused = false;
  let gameOver = false;

  const cssWidth = GRID_COLS * CELL_SIZE;
  const cssHeight = GRID_ROWS * CELL_SIZE;

  function setOverlay(title, body, show) {
    overlayTitleEl.textContent = title;
    overlayBodyEl.textContent = body;
    overlayEl.hidden = !show;
  }

  function setupCanvas() {
    ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context not available.");

    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.floor(cssWidth * dpr);
    canvas.height = Math.floor(cssHeight * dpr);

    // Draw in CSS pixels for simpler math.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function positionsEqual(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function isOpposite(a, b) {
    return a.x === -b.x && a.y === -b.y;
  }

  function spawnFood() {
    // Simple rejection sampling (snake is small enough for MVP).
    while (true) {
      const x = Math.floor(Math.random() * GRID_COLS);
      const y = Math.floor(Math.random() * GRID_ROWS);
      const candidate = { x, y };
      if (!snake.some((s) => positionsEqual(s, candidate))) return candidate;
    }
  }

  function resetGame() {
    if (intervalId) clearInterval(intervalId);
    intervalId = null;

    snake = [];
    // Initial snake: centered, moving right.
    const startX = Math.floor(GRID_COLS / 2) - 1;
    const startY = Math.floor(GRID_ROWS / 2);
    snake.push({ x: startX, y: startY });
    snake.push({ x: startX - 1, y: startY });
    snake.push({ x: startX - 2, y: startY });

    dir = DIRS.right;
    nextDir = DIRS.right;

    score = 0;
    scoreEl.textContent = String(score);

    paused = false;
    gameOver = false;
    statusEl.textContent = "Running";
    setOverlay("", "", false);

    food = spawnFood();

    intervalId = window.setInterval(tick, TICK_MS);
    render();
  }

  function endGame() {
    gameOver = true;
    paused = false;
    statusEl.textContent = "Game Over";
    if (intervalId) clearInterval(intervalId);
    intervalId = null;
    setOverlay("Game Over", "Press R to restart", true);
    render();
  }

  function togglePause() {
    if (gameOver) return;
    paused = !paused;
    statusEl.textContent = paused ? "Paused" : "Running";
    if (paused) setOverlay("Paused", "Press P to resume", true);
    else setOverlay("", "", false);
    render();
  }

  function tick() {
    if (paused || gameOver) {
      render();
      return;
    }

    dir = nextDir;

    const head = snake[0];
    const next = { x: head.x + dir.x, y: head.y + dir.y };

    // Wall collision.
    if (next.x < 0 || next.x >= GRID_COLS || next.y < 0 || next.y >= GRID_ROWS) {
      endGame();
      return;
    }

    // Self collision (note: allow moving into the tail only if tail is removed).
    // For MVP, keep it simple: treat any overlap as collision.
    if (snake.some((s) => positionsEqual(s, next))) {
      endGame();
      return;
    }

    // Move snake.
    snake.unshift(next);

    // Eat food.
    if (positionsEqual(next, food)) {
      score += 1;
      scoreEl.textContent = String(score);
      food = spawnFood();
    } else {
      snake.pop();
    }

    render();
  }

  function render() {
    // Clear background.
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    const padding = 3;
    const w = CELL_SIZE - padding * 2;

    // Food.
    ctx.fillStyle = COLORS.food;
    ctx.strokeStyle = COLORS.foodOutline;
    ctx.lineWidth = 1;
    ctx.fillRect(food.x * CELL_SIZE + padding, food.y * CELL_SIZE + padding, w, w);
    ctx.strokeRect(food.x * CELL_SIZE + padding, food.y * CELL_SIZE + padding, w, w);

    // Snake.
    for (let i = 0; i < snake.length; i += 1) {
      const seg = snake[i];
      const isHead = i === 0;
      ctx.fillStyle = isHead ? COLORS.snakeHead : COLORS.snakeBody;
      ctx.strokeStyle = COLORS.snakeOutline;
      ctx.lineWidth = 1;

      ctx.fillRect(seg.x * CELL_SIZE + padding, seg.y * CELL_SIZE + padding, w, w);
      ctx.strokeRect(seg.x * CELL_SIZE + padding, seg.y * CELL_SIZE + padding, w, w);
    }
  }

  window.addEventListener("keydown", (e) => {
    const key = e.key;

    if (key === "p" || key === "P") {
      e.preventDefault();
      togglePause();
      return;
    }

    if (key === "r" || key === "R") {
      e.preventDefault();
      resetGame();
      return;
    }

    if (paused || gameOver) {
      // Still allow direction changes so the player can queue the next move.
    }

    let wanted = null;
    if (key === "ArrowUp") wanted = DIRS.up;
    else if (key === "ArrowDown") wanted = DIRS.down;
    else if (key === "ArrowLeft") wanted = DIRS.left;
    else if (key === "ArrowRight") wanted = DIRS.right;

    if (!wanted) return;
    if (isOpposite(wanted, dir)) return; // Prevent instant 180-degree reversal.
    nextDir = wanted;
  });

  // Boot.
  setupCanvas();
  resetGame();
})();

