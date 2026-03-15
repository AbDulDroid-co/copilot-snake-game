# Classic Snake Game

A simple browser Snake game built with HTML/CSS/JS.

## How to run

1. Open a terminal in this folder.
2. Start a local static server:
   ```bash
   python3 -m http.server 8000
   ```
3. Open your browser at `http://localhost:8000`.

## Controls

- Arrow keys or WASD to move
- Click `Restart` to start over

## How it works

- Game runs on a 24x24 grid.
- The snake moves continuously using `setInterval`.
- Eating food increases the score and grows the snake.
- Game over occurs when snake hits wall or itself.
