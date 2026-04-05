(function () {
  'use strict';

  const COLS = 20;
  const ROWS = 20;
  const CELL = 20; // px per cell
  const GAME_SPEED = 150; // ms per tick
  const CANVAS_W = COLS * CELL;
  const CANVAS_H = ROWS * CELL;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;

  const scoreEl = document.getElementById('score');
  const highScoreEl = document.getElementById('highScore');
  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');

  const DIRECTIONS = {
    ArrowUp:    { x: 0,  y: -1 },
    ArrowDown:  { x: 0,  y:  1 },
    ArrowLeft:  { x: -1, y:  0 },
    ArrowRight: { x: 1,  y:  0 },
    w: { x: 0,  y: -1 },
    s: { x: 0,  y:  1 },
    a: { x: -1, y:  0 },
    d: { x: 1,  y:  0 },
  };

  let snake, direction, nextDirection, food, score, highScore, gameLoop, paused, running;

  highScore = parseInt(localStorage.getItem('snakeHighScore') || '0', 10);
  highScoreEl.textContent = highScore;

  function randomCell(excludeList) {
    let cell;
    do {
      cell = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
    } while (excludeList.some(function (s) { return s.x === cell.x && s.y === cell.y; }));
    return cell;
  }

  function initGame() {
    const midX = Math.floor(COLS / 2);
    const midY = Math.floor(ROWS / 2);
    snake = [
      { x: midX,     y: midY },
      { x: midX - 1, y: midY },
      { x: midX - 2, y: midY },
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    food = randomCell(snake);
    score = 0;
    scoreEl.textContent = score;
    paused = false;
    pauseBtn.textContent = 'Pause';
  }

  function step() {
    direction = nextDirection;

    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

    // Wall collision
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
      endGame();
      return;
    }

    // Self collision
    if (snake.some(function (s) { return s.x === head.x && s.y === head.y; })) {
      endGame();
      return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 10;
      scoreEl.textContent = score;
      if (score > highScore) {
        highScore = score;
        highScoreEl.textContent = highScore;
        localStorage.setItem('snakeHighScore', highScore);
      }
      food = randomCell(snake);
    } else {
      snake.pop();
    }

    draw();
  }

  function draw() {
    // Background
    ctx.fillStyle = '#0f3460';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid lines (subtle)
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL, 0);
      ctx.lineTo(x * CELL, CANVAS_H);
      ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL);
      ctx.lineTo(CANVAS_W, y * CELL);
      ctx.stroke();
    }

    // Food
    ctx.fillStyle = '#e94560';
    ctx.shadowColor = '#e94560';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(
      food.x * CELL + CELL / 2,
      food.y * CELL + CELL / 2,
      CELL / 2 - 2,
      0, Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    // Snake body
    snake.forEach(function (seg, i) {
      const ratio = 1 - i / (snake.length + 4);
      ctx.fillStyle = i === 0
        ? '#4ecca3'
        : 'rgba(78,' + Math.floor(204 * ratio) + ',163,' + (0.5 + 0.5 * ratio) + ')';
      ctx.shadowColor = i === 0 ? '#4ecca3' : 'transparent';
      ctx.shadowBlur = i === 0 ? 8 : 0;
      ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
    });
    ctx.shadowBlur = 0;

    // Eyes on head
    const head = snake[0];
    ctx.fillStyle = '#1a1a2e';
    const eyeOffsets = getEyeOffsets(direction);
    eyeOffsets.forEach(function (eo) {
      ctx.beginPath();
      ctx.arc(
        head.x * CELL + eo.x,
        head.y * CELL + eo.y,
        2, 0, Math.PI * 2
      );
      ctx.fill();
    });
  }

  function getEyeOffsets(dir) {
    if (dir.x === 1)  return [{ x: 15, y: 5  }, { x: 15, y: 14 }];
    if (dir.x === -1) return [{ x: 5,  y: 5  }, { x: 5,  y: 14 }];
    if (dir.y === -1) return [{ x: 5,  y: 5  }, { x: 14, y: 5  }];
    return                   [{ x: 5,  y: 15 }, { x: 14, y: 15 }];
  }

  function drawOverlay(title, subtitle) {
    ctx.fillStyle = 'rgba(15,52,96,0.82)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = '#4ecca3';
    ctx.font = 'bold 28px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, CANVAS_W / 2, CANVAS_H / 2 - 14);

    ctx.fillStyle = '#a0a0b0';
    ctx.font = '16px Segoe UI, sans-serif';
    ctx.fillText(subtitle, CANVAS_W / 2, CANVAS_H / 2 + 18);
    ctx.textAlign = 'left';
  }

  function endGame() {
    clearInterval(gameLoop);
    running = false;
    pauseBtn.disabled = true;
    startBtn.textContent = 'Restart';
    drawOverlay('GAME OVER', 'Score: ' + score + ' — Press Restart');
  }

  function startGame() {
    clearInterval(gameLoop);
    initGame();
    running = true;
    pauseBtn.disabled = false;
    startBtn.textContent = 'Restart';
    draw();
    gameLoop = setInterval(step, GAME_SPEED);
  }

  function togglePause() {
    if (!running) return;
    if (paused) {
      paused = false;
      pauseBtn.textContent = 'Pause';
      gameLoop = setInterval(step, GAME_SPEED);
    } else {
      paused = true;
      pauseBtn.textContent = 'Resume';
      clearInterval(gameLoop);
      drawOverlay('PAUSED', 'Press Resume to continue');
    }
  }

  startBtn.addEventListener('click', startGame);
  pauseBtn.addEventListener('click', togglePause);

  document.addEventListener('keydown', function (e) {
    const newDir = DIRECTIONS[e.key];
    if (!newDir) return;

    // Prevent reversing into itself
    if (newDir.x === -direction.x && newDir.y === -direction.y) return;

    nextDirection = newDir;

    // Prevent page scroll on arrow keys
    if (e.key.startsWith('Arrow')) e.preventDefault();
  });

  // Touch / swipe support
  let touchStartX = 0;
  let touchStartY = 0;

  canvas.addEventListener('touchstart', function (e) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener('touchend', function (e) {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;

    let newDir;
    if (Math.abs(dx) > Math.abs(dy)) {
      newDir = dx > 0 ? DIRECTIONS.ArrowRight : DIRECTIONS.ArrowLeft;
    } else {
      newDir = dy > 0 ? DIRECTIONS.ArrowDown : DIRECTIONS.ArrowUp;
    }

    if (newDir.x === -direction.x && newDir.y === -direction.y) return;
    nextDirection = newDir;
    e.preventDefault();
  }, { passive: false });

  // Draw initial idle screen
  ctx.fillStyle = '#0f3460';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawOverlay('SNAKE', 'Press Start to play');
  pauseBtn.disabled = true;
}());
