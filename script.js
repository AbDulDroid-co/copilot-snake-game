// Get canvas and UI elements
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const restartButton = document.getElementById('restart');
const difficultySelect = document.getElementById('difficulty');

// Grid dimensions and cell size (pixels)
const COLS = 24;
const ROWS = 24;
const CELL = canvas.width / COLS;

// Render colors used in the game
const COLORS = {
    board: '#020617',
    snake: '#22c55e',
    head: '#86efac',
    food: '#ef4444',
    grid: '#0f172a',
    obstacle: '#f59e0b',
};

// Game state variables
let snake;
let direction;
let nextDirection;
let food;
let score;
let gameOver;
let intervalId;
let obstacles;
let baseInterval;
let speedCap;
let speedStep;

const DIFFICULTY_CONFIG = {
    easy: { base: 130, cap: 100, step: 1 },
    medium: { base: 100, cap: 80, step: 1 },
    hard: { base: 80, cap: 50, step: 1 },
};

function getDifficulty() {
    return difficultySelect ? difficultySelect.value : 'easy';
}

function applyDifficulty() {
    const level = getDifficulty();
    const config = DIFFICULTY_CONFIG[level] || DIFFICULTY_CONFIG.easy;
    baseInterval = config.base;
    speedCap = config.cap;
    speedStep = config.step;
}

function setGameSpeedOnFood() {
    if (intervalId) clearInterval(intervalId);
    let next = Math.max(speedCap, baseInterval - Math.floor(score / 10) * speedStep);
    intervalId = setInterval(gameLoop, next);
}

if (difficultySelect) {
    difficultySelect.addEventListener('change', () => {
        applyDifficulty();
    });
}

// Return a random grid coordinate within board bounds
function randomGridPoint() {
    return {
        x: Math.floor(Math.random() * COLS),
        y: Math.floor(Math.random() * ROWS),
    };
}

// Helper to compare two points for equality
function pointEqual(a, b) {
    return a.x === b.x && a.y === b.y;
}

const OBSTACLE_BLOCKS = 3;
const OBSTACLE_MIN_SIZE = 1;
const OBSTACLE_MAX_SIZE = 3;

// Place single-line obstacles after each reset (horizontal or vertical)
function placeObstacles() {
    obstacles = [];
    const occupied = new Set();

    const addPoint = (p) => `${p.x},${p.y}`;

    for (let i = 0; i < OBSTACLE_BLOCKS; i++) {
        const length = Math.floor(Math.random() * (OBSTACLE_MAX_SIZE - OBSTACLE_MIN_SIZE + 1)) + OBSTACLE_MIN_SIZE;
        const horizontal = Math.random() > 0.5;

        let tries = 0;
        while (tries < 120) {
            tries += 1;
            const x = Math.floor(Math.random() * COLS);
            const y = Math.floor(Math.random() * ROWS);

            const cells = [];
            let fits = true;

            for (let k = 0; k < length; k++) {
                const nx = horizontal ? x + k : x;
                const ny = horizontal ? y : y + k;

                if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
                    fits = false;
                    break;
                }
                const key = `${nx},${ny}`;
                if (occupied.has(key)) {
                    fits = false;
                    break;
                }
                cells.push({ x: nx, y: ny, key });
            }

            if (!fits) continue;
            for (const cell of cells) {
                obstacles.push({ x: cell.x, y: cell.y });
                occupied.add(cell.key);
            }
            break;
        }
    }
}

// Place food in a random empty cell that isn't occupied by the snake or obstacles
function placeFood() {
    let p;
    do {
        p = randomGridPoint();
    } while (
        snake.some(seg => pointEqual(seg, p)) ||
        obstacles.some(obs => pointEqual(obs, p))
    );
    food = p;
}

// Reset all game state for a fresh start.
function resetGame() {
    placeObstacles();

    snake = [
        { x: 10, y: 12 },
        { x: 9, y: 12 },
        { x: 8, y: 12 },
    ];

  // Initial movement is right
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };

    score = 0;
    gameOver = false;
    scoreEl.textContent = '0';
    placeFood();
    applyDifficulty();

  // Restart the game loop timer with difficulty base speed
    if (intervalId) clearInterval(intervalId);
    intervalId = setInterval(gameLoop, baseInterval);
}

// Draw one cell at grid coordinate p with the chosen color
function drawCell(p, color) {
    ctx.fillStyle = color;
    ctx.fillRect(p.x * CELL + 1, p.y * CELL + 1, CELL - 2, CELL - 2);
}

// Paint background and grid lines
function drawBoard() {
    ctx.fillStyle = COLORS.board;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;

  // Draw vertical grid lines
    for (let i = 0; i <= COLS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, canvas.height);
        ctx.stroke();
    }

  // Draw horizontal grid lines
    for (let i = 0; i <= ROWS; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(canvas.width, i * CELL);
        ctx.stroke();
    }
}

// Update game state: compute new head, detect collisions, eat food, and grow
function update() {
    if (gameOver) return;

  // Apply the queued direction change before moving
    direction = nextDirection;
    const head = snake[0];
    let newHead = { x: head.x + direction.x, y: head.y + direction.y };

    // Wrap around edges instead of wall collision
    if (newHead.x < 0) newHead.x = COLS - 1;
    if (newHead.x >= COLS) newHead.x = 0;
    if (newHead.y < 0) newHead.y = ROWS - 1;
    if (newHead.y >= ROWS) newHead.y = 0;

  // Check collision with snake body or obstacles
    if (
        snake.some(seg => pointEqual(seg, newHead)) ||
        obstacles.some(obs => pointEqual(obs, newHead))
    ) {
        gameOver = true;
        clearInterval(intervalId);
        setTimeout(() => {
            alert('Game Over! Score: ' + score);
        }, 10);
        return;
    }

  // Move snake by adding new head
    snake.unshift(newHead);

  // If food eaten, increase score and place new food
    if (pointEqual(newHead, food)) {
        score += 10;
        scoreEl.textContent = String(score);
        placeFood();
        setGameSpeedOnFood();
    } else {
    // Remove tail to keep length constant unless we've eaten food
        snake.pop();
    }
}

// Draw the board, food, obstacles, and snake
function draw() {
    drawBoard();
    drawCell(food, COLORS.food);
    obstacles.forEach(obs => drawCell(obs, COLORS.obstacle));
    snake.forEach((seg, idx) => {
        drawCell(seg, idx === 0 ? COLORS.head : COLORS.snake);
    });
}

// A single frame of the game loop
function gameLoop() {
    update();
    draw();
}

// Update movement direction, reject direct reverse input
function setDirection(x, y) {
    if (Math.abs(x - direction.x) === 2 || Math.abs(y - direction.y) === 2) {
        return;
    }
    nextDirection = { x, y };
}

// Keyboard controls (arrow keys + WASD)
window.addEventListener('keydown', (e) => {
    if (gameOver) return;
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            setDirection(0, -1);
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            setDirection(0, 1);
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            setDirection(-1, 0);
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            setDirection(1, 0);
            break;
    }
});

// Restart button hooked to reset
restartButton.addEventListener('click', resetGame);

// Start first game
resetGame();
