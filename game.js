const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

const playerScoreEl = document.querySelector("#player-score");
const computerScoreEl = document.querySelector("#computer-score");
const statusEl = document.querySelector("#game-status");
const speedReadoutEl = document.querySelector("#speed-readout");

const bounds = {
  width: canvas.width,
  height: canvas.height,
};

const keys = new Set();
const winningScore = 7;
const paddle = {
  width: 16,
  height: 104,
  speed: 560,
  inset: 34,
};

const speed = {
  min: 0.6,
  max: 2,
  step: 0.1,
  multiplier: 1,
};

const state = {
  running: false,
  gameOver: false,
  lastFrame: 0,
  playerScore: 0,
  computerScore: 0,
  player: {
    x: paddle.inset,
    y: bounds.height / 2 - paddle.height / 2,
  },
  computer: {
    x: bounds.width - paddle.inset - paddle.width,
    y: bounds.height / 2 - paddle.height / 2,
  },
  ball: {
    x: bounds.width / 2,
    y: bounds.height / 2,
    radius: 11,
    vx: 360,
    vy: 160,
  },
};

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function setStatus(message) {
  statusEl.textContent = message;
}

function updateScoreboard() {
  playerScoreEl.textContent = state.playerScore;
  computerScoreEl.textContent = state.computerScore;
  speedReadoutEl.textContent = `${speed.multiplier.toFixed(1)}x`;
}

function resetBall(direction = Math.random() > 0.5 ? 1 : -1) {
  state.ball.x = bounds.width / 2;
  state.ball.y = bounds.height / 2;
  state.ball.vx = 360 * direction;
  state.ball.vy = (Math.random() * 220 + 90) * (Math.random() > 0.5 ? 1 : -1);
}

function resetRound() {
  state.player.y = bounds.height / 2 - paddle.height / 2;
  state.computer.y = bounds.height / 2 - paddle.height / 2;
  resetBall();
}

function resetGame() {
  state.playerScore = 0;
  state.computerScore = 0;
  state.gameOver = false;
  state.running = false;
  speed.multiplier = 1;
  resetRound();
  updateScoreboard();
  setStatus("Press Space to start");
}

function startGame() {
  if (state.gameOver) {
    resetGame();
  }

  state.running = true;
  state.lastFrame = performance.now();
  setStatus("Playing");
}

function pauseGame() {
  if (!state.running || state.gameOver) {
    return;
  }

  state.running = false;
  setStatus("Paused - press Space");
}

function changeSpeed(delta) {
  speed.multiplier = clamp(
    Number((speed.multiplier + delta).toFixed(1)),
    speed.min,
    speed.max,
  );
  updateScoreboard();
  setStatus(`Ball speed ${speed.multiplier.toFixed(1)}x`);
}

function scorePoint(playerScored) {
  if (playerScored) {
    state.playerScore += 1;
    resetBall(-1);
  } else {
    state.computerScore += 1;
    resetBall(1);
  }

  updateScoreboard();

  if (state.playerScore >= winningScore || state.computerScore >= winningScore) {
    state.running = false;
    state.gameOver = true;
    setStatus(`${playerScored ? "Player" : "Computer"} wins - press R`);
    return;
  }

  setStatus(`${playerScored ? "Player" : "Computer"} scores`);
}

function updatePlayer(deltaSeconds) {
  const direction =
    Number(keys.has("ArrowDown")) -
    Number(keys.has("ArrowUp"));

  state.player.y = clamp(
    state.player.y + direction * paddle.speed * deltaSeconds,
    0,
    bounds.height - paddle.height,
  );
}

function updateComputer(deltaSeconds) {
  const target = state.ball.y - paddle.height / 2;
  const difficulty = 430;
  const distance = target - state.computer.y;
  const movement = clamp(distance, -difficulty * deltaSeconds, difficulty * deltaSeconds);

  state.computer.y = clamp(
    state.computer.y + movement,
    0,
    bounds.height - paddle.height,
  );
}

function overlapsPaddle(ball, targetPaddle) {
  return (
    ball.x - ball.radius < targetPaddle.x + paddle.width &&
    ball.x + ball.radius > targetPaddle.x &&
    ball.y - ball.radius < targetPaddle.y + paddle.height &&
    ball.y + ball.radius > targetPaddle.y
  );
}

function bounceOffPaddle(targetPaddle, direction) {
  const paddleCenter = targetPaddle.y + paddle.height / 2;
  const hitPosition = (state.ball.y - paddleCenter) / (paddle.height / 2);
  const baseSpeed = 380;

  state.ball.vx = direction * (baseSpeed + Math.abs(hitPosition) * 120);
  state.ball.vy = hitPosition * 380;
  state.ball.x =
    direction > 0
      ? targetPaddle.x + paddle.width + state.ball.radius
      : targetPaddle.x - state.ball.radius;
}

function updateBall(deltaSeconds) {
  state.ball.x += state.ball.vx * speed.multiplier * deltaSeconds;
  state.ball.y += state.ball.vy * speed.multiplier * deltaSeconds;

  if (state.ball.y - state.ball.radius <= 0) {
    state.ball.y = state.ball.radius;
    state.ball.vy *= -1;
  }

  if (state.ball.y + state.ball.radius >= bounds.height) {
    state.ball.y = bounds.height - state.ball.radius;
    state.ball.vy *= -1;
  }

  if (state.ball.vx < 0 && overlapsPaddle(state.ball, state.player)) {
    bounceOffPaddle(state.player, 1);
  }

  if (state.ball.vx > 0 && overlapsPaddle(state.ball, state.computer)) {
    bounceOffPaddle(state.computer, -1);
  }

  if (state.ball.x + state.ball.radius < 0) {
    scorePoint(false);
  }

  if (state.ball.x - state.ball.radius > bounds.width) {
    scorePoint(true);
  }
}

function drawCourt() {
  ctx.clearRect(0, 0, bounds.width, bounds.height);
  ctx.fillStyle = "#fbfcff";
  ctx.fillRect(0, 0, bounds.width, bounds.height);

  ctx.strokeStyle = "#d8e2f5";
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 20]);
  ctx.beginPath();
  ctx.moveTo(bounds.width / 2, 30);
  ctx.lineTo(bounds.width / 2, bounds.height - 30);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "#e6edf9";
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, bounds.width - 36, bounds.height - 36);
}

function drawPaddle(targetPaddle, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(targetPaddle.x, targetPaddle.y, paddle.width, paddle.height, 8);
  ctx.fill();
}

function drawBall() {
  ctx.fillStyle = "#182033";
  ctx.beginPath();
  ctx.arc(state.ball.x, state.ball.y, state.ball.radius, 0, Math.PI * 2);
  ctx.fill();
}

function draw() {
  drawCourt();
  drawPaddle(state.player, "#3f7cff");
  drawPaddle(state.computer, "#182033");
  drawBall();
}

function frame(now) {
  const deltaSeconds = Math.min((now - state.lastFrame) / 1000, 0.032);
  state.lastFrame = now;

  if (state.running) {
    updatePlayer(deltaSeconds);
    updateComputer(deltaSeconds);
    updateBall(deltaSeconds);
  }

  draw();
  requestAnimationFrame(frame);
}

window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
    event.preventDefault();
  }

  if (event.code === "ArrowLeft") {
    changeSpeed(-speed.step);
  } else if (event.code === "ArrowRight") {
    changeSpeed(speed.step);
  } else if (event.code === "Space") {
    state.running ? pauseGame() : startGame();
  } else if (event.code === "KeyR") {
    resetGame();
  } else {
    keys.add(event.code);
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

canvas.addEventListener("click", () => {
  canvas.focus();
});

updateScoreboard();
resetRound();
draw();
canvas.focus();
requestAnimationFrame(frame);
