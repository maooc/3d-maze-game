import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMaze, checkCollision, checkWin } from './maze.js';
import { movePlayer, updatePlayerPosition } from './player.js';

let scene, camera, renderer, controls;
let maze, player;
let startTime, elapsedTime = 0;
let stepCount = 0;
let gameWon = false;
let keys = {};
let playerVelocity = new THREE.Vector3();
let clock = new THREE.Clock();

const MAZE_SIZE = 15;
const CELL_SIZE = 4;
const WALL_HEIGHT = 4;

function init() {
  const container = document.getElementById('container');
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1a2e);
  scene.fog = new THREE.Fog(0x1a1a2e, 20, 80);

  camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(0, 40, 30);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.maxPolarAngle = Math.PI / 2;
  controls.minDistance = 20;
  controls.maxDistance = 80;

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(20, 40, 20);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 100;
  directionalLight.shadow.camera.left = -50;
  directionalLight.shadow.camera.right = 50;
  directionalLight.shadow.camera.top = 50;
  directionalLight.shadow.camera.bottom = -50;
  scene.add(directionalLight);

  const playerLight = new THREE.PointLight(0x00ff88, 1, 15);
  playerLight.position.set(0, 5, 0);
  scene.add(playerLight);

  maze = createMaze(MAZE_SIZE, scene, CELL_SIZE, WALL_HEIGHT);
  player = createPlayer();
  scene.add(player);

  startTime = Date.now();
  setupEventListeners();
  animate();
}

function createPlayer() {
  const geometry = new THREE.CapsuleGeometry(0.4, 0.8, 8, 16);
  const material = new THREE.MeshStandardMaterial({
    color: 0x00ff88,
    emissive: 0x00ff88,
    emissiveIntensity: 0.3,
    roughness: 0.3,
    metalness: 0.7
  });
  const playerMesh = new THREE.Mesh(geometry, material);
  playerMesh.castShadow = true;
  playerMesh.position.set(CELL_SIZE * 1.5, 1, CELL_SIZE * 1.5);
  playerMesh.userData.velocity = new THREE.Vector3();
  return playerMesh;
}

function setupEventListeners() {
  window.addEventListener('resize', onWindowResize);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  document.getElementById('play-again').addEventListener('click', resetGame);
}

function onKeyDown(event) {
  keys[event.code] = true;
  if (event.code === 'KeyR') {
    resetGame();
  }
}

function onKeyUp(event) {
  keys[event.code] = false;
}

function resetGame() {
  gameWon = false;
  stepCount = 0;
  elapsedTime = 0;

  // Clear old maze walls from scene
  if (maze && maze.walls) {
    for (const wall of maze.walls) {
      scene.remove(wall);
      wall.geometry.dispose();
      wall.material.dispose();
    }
  }

  // Create new maze first
  maze = createMaze(MAZE_SIZE, scene, CELL_SIZE, WALL_HEIGHT);

  // Reset player position and velocity
  player.position.set(CELL_SIZE * 1.5, 1, CELL_SIZE * 1.5);
  playerVelocity.set(0, 0, 0);

  // Reset UI
  document.getElementById('win-screen').classList.add('hidden');
  document.getElementById('step-count').textContent = '0';
  document.getElementById('time').textContent = '00:00';

  // Reset timer last to ensure accurate timing
  startTime = Date.now();
}

function updatePlayer() {
  if (gameWon) return;

  const moveSpeed = 8;
  const friction = 0.85;
  const direction = new THREE.Vector3();

  if (keys['KeyW'] || keys['ArrowUp']) direction.z -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) direction.z += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) direction.x -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) direction.x += 1;

  if (direction.length() > 0) {
    direction.normalize();

    playerVelocity.x += direction.x * moveSpeed * 0.016;
    playerVelocity.z += direction.z * moveSpeed * 0.016;
  }

  const oldPos = player.position.clone();
  let moved = false;

  // Try X movement
  const nextX = player.position.x + playerVelocity.x;
  const playerRadius = 0.4;
  const boundaryMin = playerRadius;
  const boundaryMax = MAZE_SIZE * CELL_SIZE - playerRadius;

  if (nextX >= boundaryMin && nextX <= boundaryMax) {
    player.position.x = nextX;
    if (checkCollision(player, maze, CELL_SIZE, WALL_HEIGHT)) {
      player.position.x = oldPos.x;
      playerVelocity.x = 0;
    } else {
      moved = true;
    }
  } else {
    playerVelocity.x = 0;
  }

  // Try Z movement
  const nextZ = player.position.z + playerVelocity.z;
  if (nextZ >= boundaryMin && nextZ <= boundaryMax) {
    player.position.z = nextZ;
    if (checkCollision(player, maze, CELL_SIZE, WALL_HEIGHT)) {
      player.position.z = oldPos.z;
      playerVelocity.z = 0;
    } else {
      moved = true;
    }
  } else {
    playerVelocity.z = 0;
  }

  // Update step count only when actually moved
  if (moved && direction.length() > 0) {
    stepCount++;
    document.getElementById('step-count').textContent = stepCount;
    player.rotation.y = Math.atan2(direction.x, direction.z);
  }

  playerVelocity.multiplyScalar(friction);
}

function updateCamera() {
  const targetX = player.position.x;
  const targetZ = player.position.z + 20;
  const targetY = 25;

  camera.position.x += (targetX - camera.position.x) * 0.05;
  camera.position.z += (targetZ - camera.position.z) * 0.05;
  camera.position.y += (targetY - camera.position.y) * 0.05;

  controls.target.set(player.position.x, 0, player.position.z);
  controls.update();
}

function updateTimer() {
  if (gameWon) return;

  elapsedTime = Math.floor((Date.now() - startTime) / 1000);
  const minutes = Math.floor(elapsedTime / 60).toString().padStart(2, '0');
  const seconds = (elapsedTime % 60).toString().padStart(2, '0');
  document.getElementById('time').textContent = `${minutes}:${seconds}`;
}

function checkWinCondition() {
  if (gameWon) return;

  const goalX = MAZE_SIZE * CELL_SIZE - CELL_SIZE * 1.5;
  const goalZ = MAZE_SIZE * CELL_SIZE - CELL_SIZE * 1.5;

  const distance = Math.sqrt(
    Math.pow(player.position.x - goalX, 2) +
    Math.pow(player.position.z - goalZ, 2)
  );

  if (distance < CELL_SIZE) {
    gameWon = true;
    showWinScreen();
  }
}

function showWinScreen() {
  const minutes = Math.floor(elapsedTime / 60).toString().padStart(2, '0');
  const seconds = (elapsedTime % 60).toString().padStart(2, '0');

  document.getElementById('win-time').textContent = `用时: ${minutes}:${seconds}`;
  document.getElementById('win-steps').textContent = `步数: ${stepCount}`;
  document.getElementById('win-screen').classList.remove('hidden');
}

function onWindowResize() {
  const container = document.getElementById('container');
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}

function animate() {
  requestAnimationFrame(animate);

  updatePlayer();
  updateCamera();
  updateTimer();
  checkWinCondition();

  renderer.render(scene, camera);
}

init();