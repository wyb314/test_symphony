export const keyOf = (cell) => `${cell.col},${cell.row}`;

export const sameCell = (a, b) => a.col === b.col && a.row === b.row;

export const inBounds = (cell, cols, rows) =>
  cell.col >= 0 && cell.col < cols && cell.row >= 0 && cell.row < rows;

export function heuristic(a, b) {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}

export function cellFromKey(key) {
  const [col, row] = key.split(",").map(Number);
  return { col, row };
}

export function createSearch(start, goal) {
  const startKey = keyOf(start);
  const gScore = new Map([[startKey, 0]]);
  const fScore = new Map([[startKey, heuristic(start, goal)]]);

  return {
    open: new Set([startKey]),
    closed: new Set(),
    cameFrom: new Map(),
    gScore,
    fScore,
    path: [],
    complete: false,
    found: false
  };
}

export function reconstructPath(cameFrom, currentKey) {
  const path = [cellFromKey(currentKey)];
  let cursor = currentKey;

  while (cameFrom.has(cursor)) {
    cursor = cameFrom.get(cursor);
    path.push(cellFromKey(cursor));
  }

  return path.reverse();
}

export function neighborsOf(cell, { cols, rows, walls }) {
  return [
    { col: cell.col + 1, row: cell.row },
    { col: cell.col - 1, row: cell.row },
    { col: cell.col, row: cell.row + 1 },
    { col: cell.col, row: cell.row - 1 }
  ].filter(
    (candidate) =>
      inBounds(candidate, cols, rows) && !walls[candidate.row][candidate.col]
  );
}

function lowestScoreKey(open, fScore, gScore) {
  let bestKey = null;
  let bestF = Infinity;
  let bestG = Infinity;

  open.forEach((candidate) => {
    const candidateF = fScore.get(candidate) ?? Infinity;
    const candidateG = gScore.get(candidate) ?? Infinity;

    if (candidateF < bestF || (candidateF === bestF && candidateG < bestG)) {
      bestKey = candidate;
      bestF = candidateF;
      bestG = candidateG;
    }
  });

  return bestKey;
}

export function advanceAStar(search, { goal, cols, rows, walls }) {
  if (search.complete) {
    return { status: search.found ? "found" : "blocked" };
  }

  if (search.open.size === 0) {
    search.path = [];
    search.complete = true;
    search.found = false;
    return { status: "blocked" };
  }

  const currentKey = lowestScoreKey(search.open, search.fScore, search.gScore);
  const currentCell = cellFromKey(currentKey);

  if (sameCell(currentCell, goal)) {
    search.path = reconstructPath(search.cameFrom, currentKey);
    search.complete = true;
    search.found = true;
    return { status: "found", current: currentCell };
  }

  search.open.delete(currentKey);
  search.closed.add(currentKey);

  neighborsOf(currentCell, { cols, rows, walls }).forEach((neighbor) => {
    const neighborKey = keyOf(neighbor);

    if (search.closed.has(neighborKey)) {
      return;
    }

    const tentativeG = (search.gScore.get(currentKey) ?? Infinity) + 1;
    const existingG = search.gScore.get(neighborKey) ?? Infinity;

    if (tentativeG < existingG) {
      search.cameFrom.set(neighborKey, currentKey);
      search.gScore.set(neighborKey, tentativeG);
      search.fScore.set(neighborKey, tentativeG + heuristic(neighbor, goal));
      search.open.add(neighborKey);
      search.path = reconstructPath(search.cameFrom, neighborKey);
    }
  });

  return { status: "searching", current: currentCell };
}

export function runToCompletion(search, context, maxSteps = 10000) {
  for (let index = 0; index < maxSteps && !search.complete; index += 1) {
    advanceAStar(search, context);
  }

  if (!search.complete) {
    throw new Error("A* search exceeded max step guard");
  }

  return search;
}
