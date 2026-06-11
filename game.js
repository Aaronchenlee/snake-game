/**
 * =========================================
 *  贪吃蛇游戏 - 核心逻辑 (Snake Game)
 *  纯原生 JavaScript + Canvas
 * =========================================
 */

(function () {
  "use strict";

  // ==================== DOM 引用 ====================
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const currentScoreEl = document.getElementById("currentScore");
  const highScoreEl = document.getElementById("highScore");
  const finalScoreEl = document.getElementById("finalScore");
  const newHighScoreEl = document.getElementById("newHighScore");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const startHint = document.getElementById("startHint");
  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const resetBtn = document.getElementById("resetBtn");
  const restartBtn = document.getElementById("restartBtn");

  // ==================== 常量配置 ====================
  const GRID_SIZE = 20;            // 每格像素
  const COLS = canvas.width / GRID_SIZE;   // 21
  const ROWS = canvas.height / GRID_SIZE;  // 21
  const BASE_SPEED = 120;          // 基础间隔 (ms)
  const MIN_SPEED = 50;           // 最快间隔 (ms)
  const SPEED_STEP = 4;           // 每吃一个食物加速多少 ms

  // ==================== 游戏状态 ====================
  const state = {
    snake: [],
    food: null,
    direction: { x: 1, y: 0 },     // 当前方向
    nextDirection: { x: 1, y: 0 }, // 缓冲方向（防止快速按键反转）
    score: 0,
    highScore: 0,
    gameLoop: null,
    speed: BASE_SPEED,
    running: false,
    paused: false,
    gameOver: false,
  };

  // ==================== 初始化 ====================
  function init() {
    // 读取最高分
    const saved = localStorage.getItem("snake-high-score");
    state.highScore = saved ? parseInt(saved, 10) : 0;
    highScoreEl.textContent = state.highScore;

    resetGame();
    draw();
  }

  // ==================== 重置游戏 ====================
  function resetGame() {
    // 停止旧循环
    clearInterval(state.gameLoop);

    // 初始蛇：3节，位于中间，方向向右
    const startX = Math.floor(COLS / 2);
    const startY = Math.floor(ROWS / 2);
    state.snake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY },
    ];

    state.direction = { x: 1, y: 0 };
    state.nextDirection = { x: 1, y: 0 };
    state.score = 0;
    state.speed = BASE_SPEED;
    state.running = false;
    state.paused = false;
    state.gameOver = false;

    currentScoreEl.textContent = "0";
    spawnFood();

    // UI
    gameOverOverlay.classList.add("hidden");
    startHint.classList.remove("hidden");
    newHighScoreEl.classList.add("hidden");
    startBtn.classList.remove("hidden");
    pauseBtn.classList.add("hidden");

    draw();
  }

  // ==================== 生成食物 ====================
  function spawnFood() {
    const occupied = new Set(state.snake.map((s) => `${s.x},${s.y}`));
    const free = [];

    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        if (!occupied.has(`${x},${y}`)) {
          free.push({ x, y });
        }
      }
    }

    if (free.length === 0) {
      // 蛇占满所有格子 —— 胜利！
      endGame(true);
      return;
    }

    const idx = Math.floor(Math.random() * free.length);
    state.food = free[idx];
  }

  // ==================== 开始游戏 ====================
  function startGame() {
    if (state.running || state.gameOver) return;

    state.running = true;
    state.paused = false;
    startHint.classList.add("hidden");
    startBtn.classList.add("hidden");
    pauseBtn.classList.remove("hidden");

    clearInterval(state.gameLoop);
    state.gameLoop = setInterval(tick, state.speed);
  }

  // ==================== 暂停 / 继续 ====================
  function togglePause() {
    if (!state.running || state.gameOver) return;

    if (state.paused) {
      // 继续
      state.paused = false;
      pauseBtn.textContent = "暂停";
      startHint.classList.add("hidden");
      state.gameLoop = setInterval(tick, state.speed);
    } else {
      // 暂停
      state.paused = true;
      pauseBtn.textContent = "继续";
      clearInterval(state.gameLoop);
      draw(); // 刷新画面显示暂停状态
    }
  }

  // ==================== 每帧逻辑 ====================
  function tick() {
    if (state.paused || state.gameOver) return;

    // 应用缓冲方向
    state.direction = { ...state.nextDirection };

    // 计算新头部
    const head = state.snake[0];
    const newHead = {
      x: head.x + state.direction.x,
      y: head.y + state.direction.y,
    };

    // === 碰撞检测 ===

    // 墙壁碰撞
    if (newHead.x < 0 || newHead.x >= COLS || newHead.y < 0 || newHead.y >= ROWS) {
      endGame(false);
      return;
    }

    // 自身碰撞（排除尾部，因为尾部即将移开）
    const willGrow = newHead.x === state.food.x && newHead.y === state.food.y;
    const checkBody = willGrow ? state.snake : state.snake.slice(0, -1);
    for (const seg of checkBody) {
      if (seg.x === newHead.x && seg.y === newHead.y) {
        endGame(false);
        return;
      }
    }

    // 移动蛇：头部插入
    state.snake.unshift(newHead);

    // 吃食物检测
    if (newHead.x === state.food.x && newHead.y === state.food.y) {
      // 加分
      state.score += 10;
      currentScoreEl.textContent = state.score;

      // 加速
      state.speed = Math.max(MIN_SPEED, BASE_SPEED - Math.floor(state.score / 10) * SPEED_STEP);
      clearInterval(state.gameLoop);
      state.gameLoop = setInterval(tick, state.speed);

      // 生成新食物
      spawnFood();

      // 如果蛇已占满所有格子 → 胜利（在 spawnFood 里处理）
      if (state.gameOver) return;
    } else {
      // 移除尾部
      state.snake.pop();
    }

    draw();
  }

  // ==================== 游戏结束 ====================
  function endGame(won) {
    state.running = false;
    state.paused = false;
    state.gameOver = true;
    clearInterval(state.gameLoop);

    // 更新最高分
    const isNewHigh = state.score > state.highScore;
    if (isNewHigh) {
      state.highScore = state.score;
      highScoreEl.textContent = state.highScore;
      localStorage.setItem("snake-high-score", state.highScore);
    }

    // UI
    finalScoreEl.textContent = state.score;
    if (won) {
      gameOverOverlay.querySelector("h2").textContent = "🎉 恭喜通关！";
    } else {
      gameOverOverlay.querySelector("h2").textContent = "游戏结束";
    }
    gameOverOverlay.classList.remove("hidden");
    if (isNewHigh) {
      newHighScoreEl.classList.remove("hidden");
    }
    startBtn.classList.add("hidden");
    pauseBtn.classList.add("hidden");

    draw();
  }

  // ==================== 绘制 ====================
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // --- 网格背景已由 CSS 处理 ---

    // --- 绘制食物 ---
    if (state.food) {
      const fx = state.food.x * GRID_SIZE + GRID_SIZE / 2;
      const fy = state.food.y * GRID_SIZE + GRID_SIZE / 2;
      const r = GRID_SIZE / 2 - 2;

      // 发光效果
      ctx.save();
      ctx.shadowColor = "rgba(255, 82, 82, 0.7)";
      ctx.shadowBlur = 10;

      // 食物本体（渐变圆）
      const grad = ctx.createRadialGradient(fx - 1, fy - 1, 1, fx, fy, r);
      grad.addColorStop(0, "#ff8a80");
      grad.addColorStop(0.6, "#ff5252");
      grad.addColorStop(1, "#c62828");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();

      // 高光
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.beginPath();
      ctx.arc(fx - 2, fy - 2, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- 绘制蛇 ---
    for (let i = state.snake.length - 1; i >= 0; i--) {
      const seg = state.snake[i];
      const sx = seg.x * GRID_SIZE;
      const sy = seg.y * GRID_SIZE;

      // 蛇身渐变：头部亮绿 → 尾部暗绿
      const ratio = i / Math.max(state.snake.length - 1, 1);
      const g = Math.floor(230 - ratio * 80);
      const b = Math.floor(118 - ratio * 60);
      const bodyColor = `rgb(0, ${g}, ${b})`;

      // 圆角矩形蛇身
      ctx.fillStyle = bodyColor;
      const padding = 1;
      roundRect(
        sx + padding,
        sy + padding,
        GRID_SIZE - padding * 2,
        GRID_SIZE - padding * 2,
        4
      );

      // 头部特殊处理
      if (i === 0) {
        // 眼睛
        ctx.fillStyle = "#fff";
        const eyeR = 2.5;
        const cx = sx + GRID_SIZE / 2;
        const cy = sy + GRID_SIZE / 2;

        // 根据方向调整眼睛位置
        let eyeOffsetX = 0, eyeOffsetY = 0;
        const dir = state.direction;
        if (dir.x === 1) { eyeOffsetX = 3; eyeOffsetY = -3; }
        else if (dir.x === -1) { eyeOffsetX = -3; eyeOffsetY = -3; }
        else if (dir.y === -1) { eyeOffsetX = -3; eyeOffsetY = -3; }
        else if (dir.y === 1) { eyeOffsetX = -3; eyeOffsetY = 3; }

        // 左眼（或上眼）
        ctx.beginPath();
        ctx.arc(cx + eyeOffsetX, cy + eyeOffsetY, eyeR, 0, Math.PI * 2);
        ctx.fill();
        // 右眼（或下眼）
        ctx.beginPath();
        ctx.arc(cx - eyeOffsetX, cy - eyeOffsetY, eyeR, 0, Math.PI * 2);
        ctx.fill();

        // 瞳孔
        ctx.fillStyle = "#111";
        ctx.beginPath();
        ctx.arc(cx + eyeOffsetX, cy + eyeOffsetY, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - eyeOffsetX, cy - eyeOffsetY, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // --- 暂停提示 ---
    if (state.paused && state.running) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 24px 'Segoe UI', system-ui";
      ctx.textAlign = "center";
      ctx.fillText("已暂停", canvas.width / 2, canvas.height / 2);
    }
  }

  // 绘制圆角矩形
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
    ctx.fill();
  }

  // ==================== 方向控制 ====================
  function changeDirection(dx, dy) {
    if (state.gameOver) return;

    // 禁止反向（不能 180° 掉头）
    if (dx === -state.direction.x && dy === -state.direction.y) return;

    state.nextDirection = { x: dx, y: dy };

    // 如果还没开始，按下方向键自动开始
    if (!state.running && !state.gameOver) {
      startGame();
    }
  }

  // ==================== 事件绑定 ====================

  // 键盘控制
  document.addEventListener("keydown", (e) => {
    // 阻止方向键滚动页面
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","KeyW","KeyA","KeyS","KeyD"].includes(e.code)) {
      e.preventDefault();
    }

    switch (e.code) {
      case "ArrowUp":    case "KeyW": changeDirection(0, -1); break;
      case "ArrowDown":  case "KeyS": changeDirection(0, 1);  break;
      case "ArrowLeft":  case "KeyA": changeDirection(-1, 0); break;
      case "ArrowRight": case "KeyD": changeDirection(1, 0);  break;
      case "Space":
        if (!state.running || state.gameOver) startGame();
        else togglePause();
        break;
    }
  });

  // 触屏滑动控制
  let touchStartX = 0;
  let touchStartY = 0;

  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;

    // 如果未开始，点击开启
    if (!state.running && !state.gameOver) {
      startGame();
    }
  }, { passive: false });

  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener("touchend", (e) => {
    e.preventDefault();
    if (!state.running || state.gameOver) return;

    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    // 滑动阈值
    if (Math.max(absDx, absDy) < 20) return;

    if (absDx > absDy) {
      changeDirection(dx > 0 ? 1 : -1, 0);
    } else {
      changeDirection(0, dy > 0 ? 1 : -1);
    }
  });

  // 鼠标点击画布开始
  canvas.addEventListener("click", () => {
    if (!state.running && !state.gameOver) {
      startGame();
    }
  });

  // 按钮事件
  startBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", togglePause);
  resetBtn.addEventListener("click", resetGame);
  restartBtn.addEventListener("click", resetGame);

  // ==================== 启动 ====================
  init();
})();
