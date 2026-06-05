import assert from "node:assert/strict";
import { test } from "node:test";
import { createSearch, runToCompletion, sameCell } from "../src/astar.js";

function makeGrid(cols, rows, wallCells = []) {
  const walls = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => false)
  );

  wallCells.forEach(({ col, row }) => {
    walls[row][col] = true;
  });

  return walls;
}

function solve({ cols, rows, start, goal, wallCells = [] }) {
  const walls = makeGrid(cols, rows, wallCells);
  const search = createSearch(start, goal);

  return {
    walls,
    search: runToCompletion(search, { goal, cols, rows, walls })
  };
}

test("finds the shortest direct path", () => {
  const start = { col: 0, row: 0 };
  const goal = { col: 4, row: 0 };
  const { search } = solve({ cols: 5, rows: 3, start, goal });

  assert.equal(search.found, true);
  assert.equal(search.path.length, 5);
  assert.deepEqual(search.path.at(0), start);
  assert.deepEqual(search.path.at(-1), goal);
});

test("detours around walls through the only gap", () => {
  const start = { col: 0, row: 0 };
  const goal = { col: 4, row: 0 };
  const wallCells = [
    { col: 2, row: 0 },
    { col: 2, row: 1 },
    { col: 2, row: 2 },
    { col: 2, row: 3 }
  ];
  const { search, walls } = solve({ cols: 5, rows: 5, start, goal, wallCells });

  assert.equal(search.found, true);
  assert.equal(search.path.length, 13);
  assert(search.path.some((cell) => sameCell(cell, { col: 2, row: 4 })));
  assert(search.path.every((cell) => !walls[cell.row][cell.col]));
});

test("reports no path when a wall separates start and goal", () => {
  const start = { col: 0, row: 1 };
  const goal = { col: 2, row: 1 };
  const wallCells = [
    { col: 1, row: 0 },
    { col: 1, row: 1 },
    { col: 1, row: 2 }
  ];
  const { search } = solve({ cols: 3, rows: 3, start, goal, wallCells });

  assert.equal(search.complete, true);
  assert.equal(search.found, false);
  assert.equal(search.open.size, 0);
  assert.equal(search.path.length, 0);
});

test("handles start already on goal", () => {
  const start = { col: 2, row: 2 };
  const goal = { col: 2, row: 2 };
  const { search } = solve({ cols: 5, rows: 5, start, goal });

  assert.equal(search.found, true);
  assert.deepEqual(search.path, [start]);
});
