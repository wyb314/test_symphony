import p5 from "p5";
import {
  advanceAStar,
  createSearch,
  inBounds,
  keyOf,
  sameCell
} from "./astar.js";
import "./styles.css";

const COLS = 30;
const ROWS = 20;
const START_CELL = { col: 3, row: 10 };
const GOAL_CELL = { col: 26, row: 10 };

const palette = {
  page: "#f6f7f8",
  panel: "#ffffff",
  ink: "#18201c",
  muted: "#586159",
  grid: "#cfd6dc",
  wall: "#26362d",
  start: "#0f8f6e",
  goal: "#c83754",
  open: "#f0c247",
  closed: "#6ea6d8",
  path: "#f47c48",
  hover: "#95d5b2"
};

const sketchHost = document.querySelector("#sketch");
const statusText = document.querySelector("#statusText");
const openCount = document.querySelector("#openCount");
const closedCount = document.querySelector("#closedCount");
const pathCount = document.querySelector("#pathCount");
const runButton = document.querySelector("#runButton");
const stepButton = document.querySelector("#stepButton");
const resetSearchButton = document.querySelector("#resetSearchButton");
const randomButton = document.querySelector("#randomButton");
const clearButton = document.querySelector("#clearButton");
const speedSlider = document.querySelector("#speedSlider");
const densitySlider = document.querySelector("#densitySlider");
const modeButtons = Array.from(document.querySelectorAll("[data-mode]"));

const makeGrid = () =>
  Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => false));

let walls = makeGrid();
let start = { ...START_CELL };
let goal = { ...GOAL_CELL };
let activeMode = "wall";
let running = false;
let search = null;
let hoverCell = null;
let canvasWidth = 900;
let canvasHeight = 600;
let cellSize = 30;
let lastStatus = "画墙、放起点和终点，然后运行 A*。";

function resetSearch(message = "搜索已重置。运行或单步执行 A*。") {
  search = null;
  running = false;
  runButton.textContent = "运行";
  setStatus(message);
  updateStats();
}

function setStatus(message) {
  lastStatus = message;
  statusText.textContent = message;
}

function updateStats() {
  const current = search ?? createSearch(start, goal);
  openCount.textContent = `开放: ${current.open.size}`;
  closedCount.textContent = `已探索: ${current.closed.size}`;
  pathCount.textContent = `路径: ${current.path.length}`;
}

function ensureSearch() {
  if (!search || search.complete) {
    search = createSearch(start, goal);
  }
}

function advanceSearch() {
  ensureSearch();

  const result = advanceAStar(search, {
    goal,
    cols: COLS,
    rows: ROWS,
    walls
  });

  if (result.status === "blocked") {
    running = false;
    runButton.textContent = "运行";
    setStatus("没有找到路径。编辑棋盘或清空墙后再试。");
    updateStats();
    return;
  }

  if (result.status === "found") {
    running = false;
    runButton.textContent = "运行";
    setStatus(`找到路径，共 ${search.path.length} 个格子。`);
    updateStats();
    return;
  }

  setStatus("A* 正在探索估计成本最低的格子。");
  updateStats();
}

function applyMode(cell) {
  if (!cell || !inBounds(cell, COLS, ROWS)) {
    return;
  }

  if (activeMode === "start") {
    if (!sameCell(cell, goal)) {
      start = { ...cell };
      walls[cell.row][cell.col] = false;
      resetSearch("起点已移动。运行 A* 来求解新路线。");
    }
    return;
  }

  if (activeMode === "goal") {
    if (!sameCell(cell, start)) {
      goal = { ...cell };
      walls[cell.row][cell.col] = false;
      resetSearch("终点已移动。运行 A* 来求解新路线。");
    }
    return;
  }

  if (sameCell(cell, start) || sameCell(cell, goal)) {
    return;
  }

  walls[cell.row][cell.col] = activeMode === "wall";
  resetSearch(activeMode === "wall" ? "已放置墙。" : "已擦除墙。");
}

function setMode(mode) {
  activeMode = mode;
  modeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  });
}

function randomizeWalls() {
  const density = Number(densitySlider.value) / 100;
  walls = makeGrid();

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const cell = { col, row };

      if (!sameCell(cell, start) && !sameCell(cell, goal) && Math.random() < density) {
        walls[row][col] = true;
      }
    }
  }

  resetSearch("已生成随机墙。运行 A* 来测试迷宫。");
}

function clearBoard() {
  walls = makeGrid();
  start = { ...START_CELL };
  goal = { ...GOAL_CELL };
  resetSearch("棋盘已清空。画一个路线挑战。");
}

function runOrPause() {
  if (search?.complete) {
    search = createSearch(start, goal);
  }

  running = !running;
  runButton.textContent = running ? "暂停" : "运行";
  setStatus(running ? "A* 正在运行。" : "A* 已暂停。");
}

function stepOnce() {
  running = false;
  runButton.textContent = "运行";
  advanceSearch();
}

function sizeCanvas(p) {
  const bounds = sketchHost.getBoundingClientRect();
  const availableWidth = Math.max(270, Math.floor(bounds.width));
  const maxHeight = Math.max(220, Math.floor(window.innerHeight - 320));
  cellSize = Math.floor(Math.min(availableWidth / COLS, maxHeight / ROWS));
  cellSize = Math.max(9, Math.min(36, cellSize));
  canvasWidth = cellSize * COLS;
  canvasHeight = cellSize * ROWS;

  if (p.width !== canvasWidth || p.height !== canvasHeight) {
    p.resizeCanvas(canvasWidth, canvasHeight);
  }
}

function cellAtPointer(p) {
  if (p.mouseX < 0 || p.mouseY < 0 || p.mouseX >= canvasWidth || p.mouseY >= canvasHeight) {
    return null;
  }

  return {
    col: Math.floor(p.mouseX / cellSize),
    row: Math.floor(p.mouseY / cellSize)
  };
}

function drawCell(p, col, row, fillColor, strokeColor = palette.grid) {
  p.fill(fillColor);
  p.stroke(strokeColor);
  p.strokeWeight(1);
  p.rect(col * cellSize, row * cellSize, cellSize, cellSize, 4);
}

function drawBoard(p) {
  p.background(palette.panel);

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const cell = { col, row };
      const cellKey = keyOf(cell);
      let fillColor = palette.panel;

      if (walls[row][col]) {
        fillColor = palette.wall;
      } else if (search?.closed.has(cellKey)) {
        fillColor = palette.closed;
      } else if (search?.open.has(cellKey)) {
        fillColor = palette.open;
      }

      drawCell(p, col, row, fillColor);
    }
  }

  if (search?.path.length) {
    search.path.forEach((cell) => {
      if (!sameCell(cell, start) && !sameCell(cell, goal)) {
        drawCell(p, cell.col, cell.row, palette.path, "#c85e34");
      }
    });
  }

  if (hoverCell && !sameCell(hoverCell, start) && !sameCell(hoverCell, goal)) {
    p.noFill();
    p.stroke(palette.hover);
    p.strokeWeight(3);
    p.rect(hoverCell.col * cellSize + 2, hoverCell.row * cellSize + 2, cellSize - 4, cellSize - 4, 5);
  }

  drawEndpoint(p, start, palette.start, "S");
  drawEndpoint(p, goal, palette.goal, "G");
}

function drawEndpoint(p, cell, fillColor, label) {
  const x = cell.col * cellSize;
  const y = cell.row * cellSize;
  p.fill(fillColor);
  p.stroke("#ffffff");
  p.strokeWeight(2);
  p.rect(x + 2, y + 2, cellSize - 4, cellSize - 4, 6);
  p.fill("#ffffff");
  p.noStroke();
  p.textAlign(p.CENTER, p.CENTER);
  p.textStyle(p.BOLD);
  p.textSize(Math.max(11, cellSize * 0.48));
  p.text(label, x + cellSize / 2, y + cellSize / 2 + 1);
}

modeButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

runButton.addEventListener("click", runOrPause);
stepButton.addEventListener("click", stepOnce);
resetSearchButton.addEventListener("click", () => resetSearch());
randomButton.addEventListener("click", randomizeWalls);
clearButton.addEventListener("click", clearBoard);

new p5((p) => {
  p.setup = () => {
    const canvas = p.createCanvas(canvasWidth, canvasHeight);
    canvas.parent(sketchHost);
    canvas.elt.setAttribute("aria-label", "交互式 A star 寻路网格");
    canvas.elt.style.touchAction = "none";
    p.frameRate(30);
    sizeCanvas(p);
    updateStats();
  };

  p.draw = () => {
    sizeCanvas(p);
    hoverCell = cellAtPointer(p);

    if (running) {
      const stepsPerFrame = Math.max(1, Math.floor(Number(speedSlider.value) / 3));
      for (let index = 0; index < stepsPerFrame && running; index += 1) {
        advanceSearch();
      }
    }

    drawBoard(p);
  };

  p.mousePressed = () => {
    applyMode(cellAtPointer(p));
    return false;
  };

  p.mouseDragged = () => {
    applyMode(cellAtPointer(p));
    return false;
  };

  p.touchStarted = () => {
    applyMode(cellAtPointer(p));
    return false;
  };

  p.touchMoved = () => {
    applyMode(cellAtPointer(p));
    return false;
  };

  p.windowResized = () => {
    sizeCanvas(p);
  };
}, sketchHost);

setMode(activeMode);
setStatus(lastStatus);
