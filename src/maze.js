import * as THREE from 'three';

export function createMaze(size, scene, cellSize, wallHeight) {
  const maze = [];
  const walls = [];

  for (let i = 0; i < size; i++) {
    maze[i] = [];
    for (let j = 0; j < size; j++) {
      maze[i][j] = 0;
    }
  }

  function carve(x, y) {
    maze[y][x] = 1;

    const directions = [
      [0, -2], [0, 2], [-2, 0], [2, 0]
    ].sort(() => Math.random() - 0.5);

    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;

      if (nx > 0 && nx < size - 1 && ny > 0 && ny < size - 1 && maze[ny][nx] === 0) {
        maze[y + dy / 2][x + dx / 2] = 1;
        maze[ny][nx] = 1;
        carve(nx, ny);
      }
    }
  }

  carve(1, 1);

  maze[size - 2][size - 2] = 1;

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: 0x4a4a6a,
    roughness: 0.8,
    metalness: 0.2
  });

  const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0x2a2a3a,
    roughness: 0.9,
    metalness: 0.1
  });

  const goalMaterial = new THREE.MeshStandardMaterial({
    color: 0xffcc00,
    emissive: 0xffcc00,
    emissiveIntensity: 0.5,
    roughness: 0.3,
    metalness: 0.5
  });

  const floorGeometry = new THREE.PlaneGeometry(size * cellSize, size * cellSize);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(size * cellSize / 2, 0, size * cellSize / 2);
  floor.receiveShadow = true;
  scene.add(floor);

  const goalGeometry = new THREE.CylinderGeometry(cellSize * 0.4, cellSize * 0.4, 0.2, 32);
  const goal = new THREE.Mesh(goalGeometry, goalMaterial);
  goal.position.set(size * cellSize - cellSize * 1.5, 0.1, size * cellSize - cellSize * 1.5);
  scene.add(goal);

  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      if (maze[i][j] === 0) {
        const wallGeometry = new THREE.BoxGeometry(cellSize, wallHeight, cellSize);
        const wall = new THREE.Mesh(wallGeometry, wallMaterial);
        wall.position.set(j * cellSize + cellSize / 2, wallHeight / 2, i * cellSize + cellSize / 2);
        wall.castShadow = true;
        wall.receiveShadow = true;
        walls.push(wall);
        scene.add(wall);
      }
    }
  }

  return { maze, walls, size, cellSize, floor, goal };
}

export function checkCollision(player, mazeData, cellSize, wallHeight) {
  const { maze, size } = mazeData;
  const playerRadius = 0.4;

  const playerCellX = Math.floor(player.position.x / cellSize);
  const playerCellZ = Math.floor(player.position.z / cellSize);

  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const checkX = playerCellX + dx;
      const checkZ = playerCellZ + dz;

      if (checkX >= 0 && checkX < size && checkZ >= 0 && checkZ < size) {
        if (maze[checkZ][checkX] === 0) {
          const wallMinX = checkX * cellSize;
          const wallMaxX = wallMinX + cellSize;
          const wallMinZ = checkZ * cellSize;
          const wallMaxZ = wallMinZ + cellSize;

          const closestX = Math.max(wallMinX, Math.min(player.position.x, wallMaxX));
          const closestZ = Math.max(wallMinZ, Math.min(player.position.z, wallMaxZ));

          const distanceX = player.position.x - closestX;
          const distanceZ = player.position.z - closestZ;
          const distance = Math.sqrt(distanceX * distanceX + distanceZ * distanceZ);

          if (distance < playerRadius) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

export function checkWin(player, goalX, goalZ) {
  const distance = Math.sqrt(
    Math.pow(player.position.x - goalX, 2) +
    Math.pow(player.position.z - goalZ, 2)
  );
  return distance < 1.5;
}

export function getMazeCell(maze, x, z, cellSize) {
  const cellX = Math.floor(x / cellSize);
  const cellZ = Math.floor(z / cellSize);
  if (cellX >= 0 && cellX < maze.size && cellZ >= 0 && cellZ < maze.size) {
    return maze.maze[cellZ][cellX];
  }
  return 0;
}