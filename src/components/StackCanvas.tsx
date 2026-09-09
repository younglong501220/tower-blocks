import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GameState, Direction, BlockItem, MovingBlock, FallingBlock, GameTheme } from '../types';
import { sound } from '../utils/sound';
import { getThreeColor } from '../utils/theme';

interface StackCanvasProps {
  gameState: GameState;
  score: number;
  bestScore: number;
  theme: GameTheme;
  combo: number;
  onScoreUpdate: (score: number, combo: number, isPerfect: boolean, isGrowthBonus?: boolean) => void;
  onGameOver: (finalScore: number) => void;
  onGameStart: () => void;
  actionTriggerRef: React.MutableRefObject<(() => void) | null>;
  resetTriggerRef: React.MutableRefObject<(() => void) | null>;
}

const BLOCK_HEIGHT = 0.6;
const INITIAL_SIZE = 3.5;
const SPEED = 0.08;
const TOLERANCE = 0.12; // Snap threshold for PERFECT placement

export const StackCanvas: React.FC<StackCanvasProps> = ({
  theme,
  onScoreUpdate,
  onGameOver,
  onGameStart,
  actionTriggerRef,
  resetTriggerRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Engine references kept across renders
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.OrthographicCamera;
    renderer: THREE.WebGLRenderer;
    dirLight: THREE.DirectionalLight;
    stack: BlockItem[];
    fallingBlocks: FallingBlock[];
    particles: { mesh: THREE.Mesh; vy: number; vx: number; vz: number; life: number }[];
    currentBlock: MovingBlock | null;
    direction: Direction;
    score: number;
    combo: number;
    state: GameState;
    cameraTargetY: number;
    animFrameId: number;
    theme: GameTheme;
  } | null>(null);

  // Keep theme updated in ref
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.theme = theme;
      // Also update scene background color smoothly
      const currentCount = engineRef.current.stack.length;
      engineRef.current.scene.background = getThreeColor(theme.getBgColor(currentCount));
    }
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / height;
    const d = 5;

    // 1. Isometric Orthographic Camera
    const camera = new THREE.OrthographicCamera(
      -d * aspect,
      d * aspect,
      d,
      -d,
      -100,
      1000
    );
    camera.position.set(10, 10, 10);
    camera.lookAt(0, 0, 0);

    // 2. Scene setup
    const scene = new THREE.Scene();
    scene.background = getThreeColor(theme.getBgColor(0));

    // 3. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.65);
    dirLight.position.set(10, 20, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 60;
    const shadowD = 10;
    dirLight.shadow.camera.left = -shadowD;
    dirLight.shadow.camera.right = shadowD;
    dirLight.shadow.camera.top = shadowD;
    dirLight.shadow.camera.bottom = -shadowD;
    scene.add(dirLight);

    // 4. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const engine = {
      scene,
      camera,
      renderer,
      dirLight,
      stack: [] as BlockItem[],
      fallingBlocks: [] as FallingBlock[],
      particles: [] as { mesh: THREE.Mesh; vy: number; vx: number; vz: number; life: number }[],
      auraWaves: [] as { mesh: THREE.Mesh; scale: number; opacity: number }[],
      currentBlock: null as MovingBlock | null,
      direction: 'x' as Direction,
      score: 0,
      combo: 0,
      state: 'START' as GameState,
      cameraTargetY: 0,
      animFrameId: 0,
      theme,
      gameStartTime: 0,
      lastActionTime: 0,
      gameOverTime: 0,
    };
    engineRef.current = engine;

    // Helper: Create Mesh
    function createMesh(w: number, h: number, d: number, colorStr: string) {
      const geom = new THREE.BoxGeometry(w, h, d);
      const mat = new THREE.MeshLambertMaterial({
        color: getThreeColor(colorStr),
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

    // Helper: Spawn Perfect Particles Effect
    function spawnPerfectSparkles(x: number, y: number, z: number, w: number, d: number, colorStr: string) {
      const particleCount = 16;
      for (let i = 0; i < particleCount; i++) {
        const pSize = 0.12 + Math.random() * 0.08;
        const geom = new THREE.BoxGeometry(pSize, pSize, pSize);
        const mat = new THREE.MeshBasicMaterial({
          color: getThreeColor(colorStr),
          transparent: true,
          opacity: 0.9,
        });
        const pMesh = new THREE.Mesh(geom, mat);

        // Position along perimeter of cube
        const edge = Math.floor(Math.random() * 4);
        let px = x;
        let pz = z;
        if (edge === 0) {
          px = x + (Math.random() - 0.5) * w;
          pz = z + d / 2;
        } else if (edge === 1) {
          px = x + (Math.random() - 0.5) * w;
          pz = z - d / 2;
        } else if (edge === 2) {
          px = x + w / 2;
          pz = z + (Math.random() - 0.5) * d;
        } else {
          px = x - w / 2;
          pz = z + (Math.random() - 0.5) * d;
        }

        pMesh.position.set(px, y + BLOCK_HEIGHT / 2, pz);
        scene.add(pMesh);

        const angle = Math.random() * Math.PI * 2;
        const speed = 0.04 + Math.random() * 0.06;
        engine.particles.push({
          mesh: pMesh,
          vy: 0.04 + Math.random() * 0.04,
          vx: Math.cos(angle) * speed,
          vz: Math.sin(angle) * speed,
          life: 1.0,
        });
      }
    }

    // Helper: Spawn Radiant Glowing Aura & Expanding Ring for 5-Combo Reward
    function spawnGrowthAura(x: number, y: number, z: number, w: number, d: number) {
      // 1. Golden expanding shockwave ring
      const ringRadius = Math.max(w, d) * 0.6;
      const ringGeom = new THREE.RingGeometry(ringRadius * 0.75, ringRadius * 1.05, 36);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffe270,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
      });
      const ringMesh = new THREE.Mesh(ringGeom, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(x, y + BLOCK_HEIGHT / 2 + 0.02, z);
      scene.add(ringMesh);

      engine.auraWaves.push({
        mesh: ringMesh,
        scale: 1.0,
        opacity: 0.95,
      });

      // 2. High-energy radiant sparkle stars bursting upward
      const sparkleCount = 28;
      for (let i = 0; i < sparkleCount; i++) {
        const pSize = 0.12 + Math.random() * 0.1;
        const pGeom = new THREE.BoxGeometry(pSize, pSize, pSize);
        const pMat = new THREE.MeshBasicMaterial({
          color: 0xfffae0,
          transparent: true,
          opacity: 1.0,
        });
        const pMesh = new THREE.Mesh(pGeom, pMat);
        pMesh.position.set(
          x + (Math.random() - 0.5) * (w * 0.9),
          y + BLOCK_HEIGHT / 2 + 0.03,
          z + (Math.random() - 0.5) * (d * 0.9)
        );
        scene.add(pMesh);

        const angle = (i / sparkleCount) * Math.PI * 2 + Math.random() * 0.2;
        const speed = 0.06 + Math.random() * 0.07;
        engine.particles.push({
          mesh: pMesh,
          vy: 0.07 + Math.random() * 0.05,
          vx: Math.cos(angle) * speed,
          vz: Math.sin(angle) * speed,
          life: 1.2,
        });
      }
    }

    // Helper: Spawn tactile cutting sparks along the sliced edge
    function spawnSliceSparks(cutX: number, cutY: number, cutZ: number, isX: boolean, cutSize: number, otherSize: number, colorStr: string) {
      const count = 10;
      for (let i = 0; i < count; i++) {
        const pSize = 0.08 + Math.random() * 0.06;
        const geom = new THREE.BoxGeometry(pSize, pSize, pSize);
        const mat = new THREE.MeshBasicMaterial({
          color: getThreeColor(colorStr),
          transparent: true,
          opacity: 0.9,
        });
        const pMesh = new THREE.Mesh(geom, mat);
        const offset = (Math.random() - 0.5) * otherSize;
        pMesh.position.set(
          isX ? cutX : cutX + offset,
          cutY + BLOCK_HEIGHT / 2,
          isX ? cutZ + offset : cutZ
        );
        scene.add(pMesh);

        engine.particles.push({
          mesh: pMesh,
          vy: 0.03 + Math.random() * 0.03,
          vx: (Math.random() - 0.5) * 0.04,
          vz: (Math.random() - 0.5) * 0.04,
          life: 0.7,
        });
      }
    }

    // Spawn Next Block
    function spawnNextBlock() {
      if (engine.stack.length === 0) return;
      const prev = engine.stack[engine.stack.length - 1];
      const nextY = prev.y + BLOCK_HEIGHT;
      engine.direction = engine.direction === 'x' ? 'z' : 'x';
      const isX = engine.direction === 'x';

      const blockColor = engine.theme.getCubeColor(engine.stack.length);
      const mesh = createMesh(prev.w, BLOCK_HEIGHT, prev.d, blockColor);

      const spawnOffset = 4.6;
      // Alternate spawn side every level so it feels dynamic
      const spawnSign = engine.stack.length % 2 === 1 ? -1 : 1;

      let posX = prev.x;
      let posZ = prev.z;

      if (isX) {
        posX = prev.x + spawnOffset * spawnSign;
      } else {
        posZ = prev.z + spawnOffset * spawnSign;
      }

      mesh.position.set(posX, nextY, posZ);
      scene.add(mesh);

      // Speed increases slightly as stack grows
      const baseSpeed = SPEED + Math.min(engine.score * 0.0016, 0.05);
      // If spawned on negative side, initial velocity moves positive towards center; vice versa
      const dirStep = spawnSign === -1 ? baseSpeed : -baseSpeed;

      engine.currentBlock = {
        mesh,
        x: posX,
        z: posZ,
        w: prev.w,
        d: prev.d,
        y: nextY,
        dirStep,
      };

      engine.cameraTargetY = nextY;
      scene.background = getThreeColor(engine.theme.getBgColor(engine.stack.length));
    }

    // Reset and start
    function resetGame() {
      // Clear all existing stack meshes
      engine.stack.forEach((b) => scene.remove(b.mesh));
      engine.fallingBlocks.forEach((b) => scene.remove(b.mesh));
      engine.particles.forEach((p) => scene.remove(p.mesh));
      engine.auraWaves.forEach((w) => scene.remove(w.mesh));
      if (engine.currentBlock) scene.remove(engine.currentBlock.mesh);

      engine.stack = [];
      engine.fallingBlocks = [];
      engine.particles = [];
      engine.auraWaves = [];
      engine.currentBlock = null;
      engine.score = 0;
      engine.combo = 0;
      engine.direction = 'x';
      engine.state = 'PLAYING';
      engine.cameraTargetY = 0;
      engine.gameStartTime = performance.now();
      engine.lastActionTime = performance.now();

      // Base pedestal
      const baseColor = engine.theme.getCubeColor(0);
      const baseMesh = createMesh(INITIAL_SIZE, BLOCK_HEIGHT, INITIAL_SIZE, baseColor);
      baseMesh.position.set(0, 0, 0);
      scene.add(baseMesh);

      engine.stack.push({
        mesh: baseMesh,
        x: 0,
        z: 0,
        w: INITIAL_SIZE,
        d: INITIAL_SIZE,
        y: 0,
      });

      scene.background = getThreeColor(engine.theme.getBgColor(0));
      onGameStart();
      spawnNextBlock();
    }

    // Spawn falling slice piece with GRAVITY and outward tumbling momentum
    function spawnFallingBlock(
      x: number,
      y: number,
      z: number,
      w: number,
      d: number,
      color: string,
      dirAxis: 'x' | 'z',
      dirSign: number
    ) {
      if (w <= 0.01 || d <= 0.01) return;
      const mesh = createMesh(w, BLOCK_HEIGHT, d, color);
      mesh.position.set(x, y, z);
      scene.add(mesh);

      // Outward push away from the stack
      const pushSpeed = 0.035;
      const vx = dirAxis === 'x' ? dirSign * pushSpeed : 0;
      const vz = dirAxis === 'z' ? dirSign * pushSpeed : 0;

      // Realistic tumbling rotation over the cut edge
      const rotZ = dirAxis === 'x' ? -dirSign * 0.06 : (Math.random() - 0.5) * 0.03;
      const rotX = dirAxis === 'z' ? dirSign * 0.06 : (Math.random() - 0.5) * 0.03;
      const rotY = (Math.random() - 0.5) * 0.02;

      engine.fallingBlocks.push({
        mesh,
        vy: 0.02,
        vx,
        vz,
        rotX,
        rotY,
        rotZ,
      });
    }

    // Handle Game Over
    function handleGameOver() {
      engine.state = 'GAMEOVER';
      engine.gameOverTime = performance.now();
      sound.playMiss();

      if (engine.currentBlock) {
        const sign = engine.currentBlock.dirStep > 0 ? 1 : -1;
        spawnFallingBlock(
          engine.currentBlock.mesh.position.x,
          engine.currentBlock.y,
          engine.currentBlock.mesh.position.z,
          engine.currentBlock.w,
          engine.currentBlock.d,
          engine.theme.getCubeColor(engine.stack.length),
          engine.direction,
          sign
        );
        scene.remove(engine.currentBlock.mesh);
        engine.currentBlock = null;
      }

      onGameOver(engine.score);
    }

    // Place Block Handler
    function placeBlock() {
      if (engine.state !== 'PLAYING' || !engine.currentBlock) return;

      const prev = engine.stack[engine.stack.length - 1];
      const isX = engine.direction === 'x';
      let delta = 0;
      let overlap = 0;

      if (isX) {
        delta = engine.currentBlock.mesh.position.x - prev.x;
        overlap = prev.w - Math.abs(delta);
      } else {
        delta = engine.currentBlock.mesh.position.z - prev.z;
        overlap = prev.d - Math.abs(delta);
      }

      // Missed completely -> Game Over
      if (overlap <= 0) {
        handleGameOver();
        return;
      }

      // Check for perfect placement
      const isPerfect = Math.abs(delta) < TOLERANCE;
      if (isPerfect) {
        delta = 0;
        overlap = isX ? prev.w : prev.d;
        if (isX) engine.currentBlock.mesh.position.x = prev.x;
        else engine.currentBlock.mesh.position.z = prev.z;

        engine.combo++;
        spawnPerfectSparkles(
          isX ? prev.x : engine.currentBlock.mesh.position.x,
          engine.currentBlock.y,
          isX ? engine.currentBlock.mesh.position.z : prev.z,
          prev.w,
          prev.d,
          engine.theme.getCubeColor(engine.stack.length)
        );
      } else {
        engine.combo = 0;
      }

      // Slicing dimensions
      let newW = isX ? overlap : prev.w;
      let newD = isX ? prev.d : overlap;
      const newX = isX ? prev.x + delta / 2 : prev.x;
      const newZ = isX ? prev.z : prev.z + delta / 2;

      // 5-Combo Reward:
      // "如果玩家連續 5 次獲得『Perfect（完美對齊）』，方塊的尺寸應該自動『長大變寬 10%』（但不能超過初始大小），並且播放一個發光的音效/視覺提示，獎勵玩家的精準操作！"
      const isGrowthReward = isPerfect && engine.combo >= 5 && engine.combo % 5 === 0;

      if (isGrowthReward) {
        newW = Math.min(INITIAL_SIZE, Math.round(newW * 1.10 * 1000) / 1000);
        newD = Math.min(INITIAL_SIZE, Math.round(newD * 1.10 * 1000) / 1000);
      }

      // Sound feedback
      if (isGrowthReward) {
        sound.playGrowthReward();
      } else {
        sound.playPlace(engine.combo, isPerfect);
      }

      // Replace active moving block with stationary placed block
      scene.remove(engine.currentBlock.mesh);
      const placedColor = engine.theme.getCubeColor(engine.stack.length);
      const placedMesh = createMesh(newW, BLOCK_HEIGHT, newD, placedColor);
      placedMesh.position.set(newX, engine.currentBlock.y, newZ);

      // If 5-combo reward: flash with bright glowing aura
      if (isGrowthReward) {
        (placedMesh.material as THREE.MeshLambertMaterial).emissive = new THREE.Color(0xfff385);
        spawnGrowthAura(newX, engine.currentBlock.y, newZ, newW, newD);
      }

      scene.add(placedMesh);

      engine.stack.push({
        mesh: placedMesh,
        x: newX,
        z: newZ,
        w: newW,
        d: newD,
        y: engine.currentBlock.y,
      });

      // Spawn tumbling slice piece with GRAVITY if not perfect
      if (!isPerfect) {
        const cutSize = Math.abs(delta);
        const cutW = isX ? cutSize : prev.w;
        const cutD = isX ? prev.d : cutSize;
        const sign = Math.sign(delta) || 1;
        const cutX = isX ? newX + (newW / 2 + cutSize / 2) * sign : newX;
        const cutZ = isX ? newZ : newZ + (newD / 2 + cutSize / 2) * sign;

        spawnSliceSparks(cutX, engine.currentBlock.y, cutZ, isX, cutSize, isX ? prev.d : prev.w, placedColor);
        spawnFallingBlock(cutX, engine.currentBlock.y, cutZ, cutW, cutD, placedColor, engine.direction, sign);
      }

      engine.score++;
      onScoreUpdate(engine.score, engine.combo, isPerfect, isGrowthReward);
      spawnNextBlock();
    }

    // Trigger action from UI or user click
    function handleAction() {
      sound.init();
      const now = performance.now();

      if (engine.state === 'START') {
        resetGame();
        return;
      }

      if (engine.state === 'PLAYING') {
        // Guard: prevent immediate accidental placement right after starting game
        if (now - engine.gameStartTime < 200) {
          return;
        }
        // Guard: debounce rapid double clicks / key repetitions
        if (now - engine.lastActionTime < 120) {
          return;
        }
        engine.lastActionTime = now;
        placeBlock();
        return;
      }

      if (engine.state === 'GAMEOVER') {
        // Guard: require at least 400ms after game over to prevent accidental restart
        if (now - engine.gameOverTime < 400) {
          return;
        }
        resetGame();
        return;
      }
    }

    // Expose handlers to React refs
    actionTriggerRef.current = handleAction;
    resetTriggerRef.current = resetGame;

    // Initial base display for START screen
    const initialBase = createMesh(INITIAL_SIZE, BLOCK_HEIGHT, INITIAL_SIZE, engine.theme.getCubeColor(0));
    initialBase.position.set(0, 0, 0);
    scene.add(initialBase);
    engine.stack.push({
      mesh: initialBase,
      x: 0,
      z: 0,
      w: INITIAL_SIZE,
      d: INITIAL_SIZE,
      y: 0,
    });

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const curAspect = w / h;
      camera.left = -d * curAspect;
      camera.right = d * curAspect;
      camera.top = d;
      camera.bottom = -d;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let lastTime = performance.now();
    const animate = (now: number) => {
      engine.animFrameId = requestAnimationFrame(animate);
      const deltaMs = Math.min(now - lastTime, 50);
      lastTime = now;
      const timeScale = deltaMs / 16.666;

      // 1. Moving block movement
      if (engine.state === 'PLAYING' && engine.currentBlock && engine.stack.length > 0) {
        const isX = engine.direction === 'x';
        const prev = engine.stack[engine.stack.length - 1];
        const centerPos = isX ? prev.x : prev.z;
        const bound = 4.8;
        const minBound = centerPos - bound;
        const maxBound = centerPos + bound;

        if (isX) {
          engine.currentBlock.mesh.position.x += engine.currentBlock.dirStep * timeScale;
          if (engine.currentBlock.mesh.position.x > maxBound && engine.currentBlock.dirStep > 0) {
            engine.currentBlock.dirStep = -Math.abs(engine.currentBlock.dirStep);
          } else if (engine.currentBlock.mesh.position.x < minBound && engine.currentBlock.dirStep < 0) {
            engine.currentBlock.dirStep = Math.abs(engine.currentBlock.dirStep);
          }
        } else {
          engine.currentBlock.mesh.position.z += engine.currentBlock.dirStep * timeScale;
          if (engine.currentBlock.mesh.position.z > maxBound && engine.currentBlock.dirStep > 0) {
            engine.currentBlock.dirStep = -Math.abs(engine.currentBlock.dirStep);
          } else if (engine.currentBlock.mesh.position.z < minBound && engine.currentBlock.dirStep < 0) {
            engine.currentBlock.dirStep = Math.abs(engine.currentBlock.dirStep);
          }
        }
      }

      // 2. Falling slice pieces physics with GRAVITY
      const GRAVITY = 0.018;
      for (let i = engine.fallingBlocks.length - 1; i >= 0; i--) {
        const fb = engine.fallingBlocks[i];
        fb.vy += GRAVITY * timeScale; // Gravity acceleration
        fb.mesh.position.y -= fb.vy * timeScale;
        fb.mesh.position.x += fb.vx * timeScale;
        fb.mesh.position.z += fb.vz * timeScale;
        fb.mesh.rotation.x += fb.rotX * timeScale;
        fb.mesh.rotation.y += fb.rotY * timeScale;
        fb.mesh.rotation.z += fb.rotZ * timeScale;

        // Dispose once it has truly plummeted completely out of view off-screen
        if (fb.mesh.position.y < camera.position.y - 45) {
          scene.remove(fb.mesh);
          fb.mesh.geometry.dispose();
          if (Array.isArray(fb.mesh.material)) {
            fb.mesh.material.forEach((m) => m.dispose());
          } else {
            fb.mesh.material.dispose();
          }
          engine.fallingBlocks.splice(i, 1);
        }
      }

      // 3. Aura Waves update (5-combo reward shockwaves)
      for (let i = engine.auraWaves.length - 1; i >= 0; i--) {
        const wave = engine.auraWaves[i];
        wave.scale += 0.055 * timeScale;
        wave.mesh.scale.set(wave.scale, wave.scale, 1);
        wave.opacity -= 0.035 * timeScale;
        const mat = wave.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, wave.opacity);

        if (wave.opacity <= 0) {
          scene.remove(wave.mesh);
          wave.mesh.geometry.dispose();
          mat.dispose();
          engine.auraWaves.splice(i, 1);
        }
      }

      // Smoothly fade emissive of the top placed block
      if (engine.stack.length > 0) {
        const topBlock = engine.stack[engine.stack.length - 1];
        const mat = topBlock.mesh.material as THREE.MeshLambertMaterial;
        if (mat.emissive && mat.emissive.r > 0.01) {
          mat.emissive.lerp(new THREE.Color(0x000000), 0.08 * timeScale);
        }
      }

      // 4. Sparkle Particles
      for (let i = engine.particles.length - 1; i >= 0; i--) {
        const p = engine.particles[i];
        p.vy -= 0.002 * timeScale;
        p.mesh.position.y += p.vy * timeScale;
        p.mesh.position.x += p.vx * timeScale;
        p.mesh.position.z += p.vz * timeScale;
        p.mesh.rotation.x += 0.05 * timeScale;
        p.mesh.rotation.y += 0.05 * timeScale;
        p.life -= 0.028 * timeScale;

        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, p.life);

        if (p.life <= 0) {
          scene.remove(p.mesh);
          p.mesh.geometry.dispose();
          mat.dispose();
          engine.particles.splice(i, 1);
        }
      }

      // 5. Smooth camera elevation
      camera.position.y += (engine.cameraTargetY + 10 - camera.position.y) * 0.08 * timeScale;
      camera.lookAt(0, camera.position.y - 10, 0);

      // Light moves along so shadows remain crisp
      dirLight.position.y = camera.position.y + 10;
      dirLight.target.position.y = camera.position.y - 10;
      dirLight.target.updateMatrixWorld();

      renderer.render(scene, camera);
    };

    engine.animFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(engine.animFrameId);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();

      // Scene cleanup
      engine.stack.forEach((b) => {
        scene.remove(b.mesh);
        b.mesh.geometry.dispose();
      });
      engine.fallingBlocks.forEach((fb) => {
        scene.remove(fb.mesh);
        fb.mesh.geometry.dispose();
      });
      engine.particles.forEach((p) => {
        scene.remove(p.mesh);
        p.mesh.geometry.dispose();
      });
      engine.auraWaves.forEach((w) => {
        scene.remove(w.mesh);
        w.mesh.geometry.dispose();
      });
      if (engine.currentBlock) {
        scene.remove(engine.currentBlock.mesh);
        engine.currentBlock.mesh.geometry.dispose();
      }
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      id="game-canvas-container"
      ref={containerRef}
      className="absolute inset-0 w-full h-full cursor-pointer touch-none select-none overflow-hidden"
    />
  );
};
