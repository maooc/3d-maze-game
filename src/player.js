import * as THREE from 'three';

export function movePlayer(player, direction, speed) {
  const moveVector = new THREE.Vector3();

  switch (direction) {
    case 'forward':
      moveVector.z = -speed;
      break;
    case 'backward':
      moveVector.z = speed;
      break;
    case 'left':
      moveVector.x = -speed;
      break;
    case 'right':
      moveVector.x = speed;
      break;
  }

  player.position.add(moveVector);
}

export function updatePlayerPosition(player, maze, cellSize) {
  const { maze: mazeData, size } = maze;

  player.position.x = Math.max(0.5, Math.min(size * cellSize - 0.5, player.position.x));
  player.position.z = Math.max(0.5, Math.min(size * cellSize - 0.5, player.position.z));
}

export function calculatePath(startX, startZ, endX, endZ, maze, cellSize) {
  const path = [];
  const openSet = [];
  const closedSet = new Set();

  openSet.push({
    x: startX,
    z: startZ,
    g: 0,
    h: Math.abs(endX - startX) + Math.abs(endZ - startZ),
    f: 0,
    parent: null
  });

  while (openSet.length > 0) {
    openSet.sort((a, b) => a.f - b.f);
    const current = openSet.shift();

    if (Math.abs(current.x - endX) < 1 && Math.abs(current.z - endZ) < 1) {
      let node = current;
      while (node) {
        path.unshift({ x: node.x, z: node.z });
        node = node.parent;
      }
      return path;
    }

    closedSet.add(`${current.x},${current.z}`);

    const neighbors = [
      { x: current.x + 1, z: current.z },
      { x: current.x - 1, z: current.z },
      { x: current.x, z: current.z + 1 },
      { x: current.x, z: current.z - 1 }
    ];

    for (const neighbor of neighbors) {
      if (closedSet.has(`${neighbor.x},${neighbor.z}`)) continue;

      const cellX = Math.floor(neighbor.x / cellSize);
      const cellZ = Math.floor(neighbor.z / cellSize);

      if (cellX >= 0 && cellX < maze.size && cellZ >= 0 && cellZ < maze.size) {
        if (maze.maze[cellZ][cellX] === 0) continue;
      }

      const g = current.g + 1;
      const h = Math.abs(endX - neighbor.x) + Math.abs(endZ - neighbor.z);
      const f = g + h;

      const existingNode = openSet.find(n => n.x === neighbor.x && n.z === neighbor.z);

      if (existingNode) {
        if (g < existingNode.g) {
          existingNode.g = g;
          existingNode.f = f;
          existingNode.parent = current;
        }
      } else {
        openSet.push({
          x: neighbor.x,
          z: neighbor.z,
          g: g,
          h: h,
          f: f,
          parent: current
        });
      }
    }
  }

  return path;
}

export function applyGravity(player, deltaTime) {
  player.userData.velocity.y -= 9.8 * deltaTime;
  player.position.y += player.userData.velocity.y * deltaTime;

  if (player.position.y < 1) {
    player.position.y = 1;
    player.userData.velocity.y = 0;
  }
}