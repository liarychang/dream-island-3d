import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Maximize2, Minimize2, RotateCw, Eye, Compass, Sparkles, Music } from 'lucide-react';
import {
  ARCHETYPE_META,
  BLOCK_CATALOG,
  getBestUnlockedPose,
  type BlockType,
  type FamilyMember,
  type PoseId,
  type SceneBlock,
  type ThemeMode,
} from '../types/game';
import { createBlockPrefab, createIslandBase, createLevelLandmarks, createSceneBlockMesh } from './blockBuilders';
import { animateCharacterRig, buildFamilyCharacter } from './characterBuilder';
import { exportSceneToGLB, loadExternalGLB } from './blenderBridge';

export interface WorldCanvasHandle {
  exportGLB: (filename?: string) => Promise<number>;
  importGLBFile: (file: File) => Promise<string>;
  triggerCelebration: (pointsText: string) => void;
  triggerCharacterPose: (memberId: string | 'all', poseId: PoseId, durationSec?: number) => void;
  clearImportedModels: () => void;
}

interface WorldCanvasProps {
  unlockedLevel: number;
  themeMode: ThemeMode;
  members: FamilyMember[];
  activeMemberId: string;
  blocks: SceneBlock[];
  buildMode: boolean;
  selectedBlockType: BlockType;
  selectedColor: string;
  selectedBlockId: string | null;
  gridSnap: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onPlaceBlock: (pos: { x: number; y: number; z: number }) => void;
  onSelectBlock: (blockId: string | null) => void;
  onTapCharacter: (member: FamilyMember) => void;
}

interface ConfettiParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
}

interface PoseState {
  poseId: PoseId;
  startTime: number;
  duration: number;
}

interface FloatingBanner {
  id: number;
  text: string;
}

interface SpeechBubble {
  id: number;
  emoji: string;
  name: string;
  badge: string;
  text: string;
}

const THEME_PALETTES: Record<
  ThemeMode,
  {
    fog: string;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
  }
> = {
  morning: {
    fog: '#dff5ff',
    sunColor: '#fff5dc',
    sunIntensity: 2.35,
    sunPos: [12, 18, 10],
    hemiSky: '#bae6fd',
    hemiGround: '#bbf7d0',
    hemiIntensity: 1.08,
  },
  sunset: {
    fog: '#fed7aa',
    sunColor: '#ffba73',
    sunIntensity: 2.45,
    sunPos: [-15, 9, 10],
    hemiSky: '#fda4af',
    hemiGround: '#f59e0b',
    hemiIntensity: 0.96,
  },
  night: {
    fog: '#1b224a',
    sunColor: '#a5b4fc',
    sunIntensity: 1.2,
    sunPos: [-10, 16, -8],
    hemiSky: '#6366f1',
    hemiGround: '#1e1b4b',
    hemiIntensity: 0.78,
  },
};

export const WorldCanvas = forwardRef<WorldCanvasHandle, WorldCanvasProps>(function WorldCanvas(
  {
    unlockedLevel,
    themeMode,
    members,
    activeMemberId,
    blocks,
    buildMode,
    selectedBlockType,
    selectedColor,
    selectedBlockId,
    gridSnap,
    isExpanded,
    onToggleExpand,
    onPlaceBlock,
    onSelectBlock,
    onTapCharacter,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [importedCount, setImportedCount] = useState(0);
  const [popups, setPopups] = useState<FloatingBanner[]>([]);
  const [bubble, setBubble] = useState<SpeechBubble | null>(null);

  const propsRef = useRef({
    buildMode,
    selectedBlockType,
    selectedColor,
    selectedBlockId,
    gridSnap,
    onPlaceBlock,
    onSelectBlock,
    onTapCharacter,
    autoRotate,
    members,
    activeMemberId,
    unlockedLevel,
  });
  propsRef.current = {
    buildMode,
    selectedBlockType,
    selectedColor,
    selectedBlockId,
    gridSnap,
    onPlaceBlock,
    onSelectBlock,
    onTapCharacter,
    autoRotate,
    members,
    activeMemberId,
    unlockedLevel,
  };

  const sceneRef = useRef<THREE.Scene | null>(null);
  const exportGroupRef = useRef<THREE.Group | null>(null);
  const landmarksHolderRef = useRef<THREE.Group | null>(null);
  const charactersHolderRef = useRef<THREE.Group | null>(null);
  const blocksHolderRef = useRef<THREE.Group | null>(null);
  const importedHolderRef = useRef<THREE.Group | null>(null);
  const ghostGroupRef = useRef<THREE.Group | null>(null);
  const selectRingRef = useRef<THREE.Mesh | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const lightsRef = useRef<{ sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; nightGlow: THREE.PointLight } | null>(null);
  const starsRef = useRef<THREE.Points | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const confettiRef = useRef<ConfettiParticle[]>([]);
  const poseMapRef = useRef<Record<string, PoseState>>({});
  const elapsedRef = useRef(0);
  const bubbleTimerRef = useRef<number | null>(null);

  const showBubbleForMember = (member: FamilyMember, customText?: string) => {
    const meta = ARCHETYPE_META[member.archetype];
    setBubble({
      id: Date.now(),
      emoji: member.avatarEmoji,
      name: member.nickname,
      badge: meta.name,
      text: customText || meta.catchphrase,
    });
    if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setBubble(null), 3200);
  };

  const spawnConfetti = () => {
    const scene = sceneRef.current;
    if (!scene) return;
    const colors = ['#f59e0b', '#ec4899', '#38bdf8', '#22c55e', '#a855f7', '#fde047'];
    for (let i = 0; i < 32; i++) {
      const geo = i % 2 === 0 ? new THREE.BoxGeometry(0.18, 0.18, 0.05) : new THREE.OctahedronGeometry(0.14, 0);
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          color: colors[i % colors.length],
          emissive: colors[i % colors.length],
          emissiveIntensity: 0.45,
          roughness: 0.3,
        })
      );
      m.position.set(-0.4 + (Math.random() - 0.5) * 3.0, 2.0 + Math.random() * 1.4, 2.6 + (Math.random() - 0.5) * 2.2);
      const theta = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 3.4;
      scene.add(m);
      confettiRef.current.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(theta) * speed, 4.2 + Math.random() * 4.0, Math.sin(theta) * speed),
        rotVel: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        life: 2.1,
      });
    }
  };

  const triggerPoseInternal = (target: string | 'all', poseId: PoseId, durationSec = 2.8) => {
    const now = elapsedRef.current;
    if (target === 'all') {
      for (const m of propsRef.current.members) {
        poseMapRef.current[m.id] = { poseId, startTime: now, duration: durationSec };
      }
      spawnConfetti();
    } else {
      poseMapRef.current[target] = { poseId, startTime: now, duration: durationSec };
      const member = propsRef.current.members.find((m) => m.id === target);
      if (member) showBubbleForMember(member);
    }
  };

  useImperativeHandle(ref, () => ({
    async exportGLB(filename = 'dream_island_3d.glb') {
      if (!exportGroupRef.current) throw new Error('3D 場景尚未準備就緒');
      return exportSceneToGLB(exportGroupRef.current, filename);
    },
    async importGLBFile(file: File) {
      if (!importedHolderRef.current) throw new Error('3D 場景尚未準備就緒');
      const model = await loadExternalGLB(file);
      const count = importedHolderRef.current.children.length;
      const angle = count * 1.4;
      const radius = count === 0 ? 0.6 : 2.9;
      model.position.set(Math.cos(angle) * radius, 0.05, Math.sin(angle) * radius - 0.5);
      importedHolderRef.current.add(model);
      setImportedCount(importedHolderRef.current.children.length);
      return model.name;
    },
    clearImportedModels() {
      if (!importedHolderRef.current) return;
      while (importedHolderRef.current.children.length > 0) {
        importedHolderRef.current.remove(importedHolderRef.current.children[0]);
      }
      setImportedCount(0);
    },
    triggerCharacterPose(memberId: string | 'all', poseId: PoseId, durationSec = 2.8) {
      triggerPoseInternal(memberId, poseId, durationSec);
    },
    triggerCelebration(pointsText: string) {
      const id = Date.now() + Math.random();
      setPopups((prev) => [...prev.slice(-4), { id, text: pointsText }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1550);
      spawnConfetti();
    },
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      160
    );
    camera.position.set(8.2, 7.6, 13.8);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minPolarAngle = 0.22;
    controls.minDistance = 5.5;
    controls.maxDistance = 30;
    controls.target.set(-0.2, 1.0, 1.2);
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight('#bae6fd', '#bbf7d0', 1.08);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff5dc', 2.35);
    sun.position.set(12, 18, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 45;
    const d = 11;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const nightGlow = new THREE.PointLight('#fbbf24', 0, 20);
    nightGlow.position.set(0, 3.8, 2.0);
    scene.add(nightGlow);

    lightsRef.current = { sun, hemi, nightGlow };

    // Floating background clouds
    const cloudsGroup = new THREE.Group();
    cloudsGroup.name = 'Sky_Clouds';
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, transparent: true, opacity: 0.88 });
    const cloudConfigs: [number, number, number, number][] = [
      [-11, 5.5, -8, 1.3],
      [11.5, 6.2, -6, 1.15],
      [-9, 3.2, 9.5, 0.95],
      [9.5, 4.4, 9.0, 1.05],
      [0, 8.2, -13, 1.4],
    ];
    cloudConfigs.forEach(([x, y, z, s], idx) => {
      const c = new THREE.Group();
      const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), cloudMat);
      const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 10), cloudMat);
      p2.position.set(0.95, -0.15, 0.1);
      const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 10), cloudMat);
      p3.position.set(-0.9, -0.2, -0.1);
      c.add(p1, p2, p3);
      c.position.set(x, y, z);
      c.scale.setScalar(s);
      c.userData.baseX = x;
      c.userData.phase = idx * 1.4;
      cloudsGroup.add(c);
    });
    scene.add(cloudsGroup);

    // Stars & fireflies
    const starPositions = new Float32Array(240 * 3);
    for (let i = 0; i < 240; i++) {
      const r = 18 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.6;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = 2 + r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#fef08a', size: 0.28, transparent: true, opacity: 0.16 })
    );
    starsRef.current = stars;
    scene.add(stars);

    // Exportable main group (Island + Landmarks + Family Characters + Family Blocks + Imported Blender GLBs)
    const exportGroup = new THREE.Group();
    exportGroup.name = 'DreamIsland3D_Scene';
    exportGroupRef.current = exportGroup;
    scene.add(exportGroup);

    const islandBase = createIslandBase();
    exportGroup.add(islandBase);

    const landmarksHolder = new THREE.Group();
    landmarksHolder.name = 'Landmarks_Holder';
    landmarksHolderRef.current = landmarksHolder;
    exportGroup.add(landmarksHolder);

    const charactersHolder = new THREE.Group();
    charactersHolder.name = 'Family_Characters';
    charactersHolderRef.current = charactersHolder;
    exportGroup.add(charactersHolder);

    const blocksHolder = new THREE.Group();
    blocksHolder.name = 'Family_Blocks';
    blocksHolderRef.current = blocksHolder;
    exportGroup.add(blocksHolder);

    const importedHolder = new THREE.Group();
    importedHolder.name = 'Blender_Imported_Models';
    importedHolderRef.current = importedHolder;
    exportGroup.add(importedHolder);

    // Build grid helper
    const gridHelper = new THREE.GridHelper(12, 12, '#0f766e', '#5eead4');
    gridHelper.position.y = 0.08;
    gridHelper.visible = false;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.4;
    gridHelperRef.current = gridHelper;
    scene.add(gridHelper);

    const ghostGroup = new THREE.Group();
    ghostGroup.visible = false;
    ghostGroupRef.current = ghostGroup;
    scene.add(ghostGroup);

    const selectRing = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.92, 28),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = 0.1;
    selectRing.visible = false;
    selectRingRef.current = selectRing;
    scene.add(selectRing);

    // Raycaster for tap-vs-drag interaction
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const getIslandHit = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      // Priority 1: Family characters!
      if (charactersHolderRef.current) {
        const charHits = raycaster.intersectObjects(charactersHolderRef.current.children, true);
        if (charHits.length > 0) {
          const hitMemberId = charHits[0].object.userData.memberId as string | undefined;
          if (hitMemberId) return { kind: 'character' as const, memberId: hitMemberId };
        }
      }

      // Priority 2: User blocks
      if (blocksHolderRef.current) {
        const blockHits = raycaster.intersectObjects(blocksHolderRef.current.children, true);
        if (blockHits.length > 0) {
          const hitBlockId = blockHits[0].object.userData.blockId as string | undefined;
          return { kind: 'block' as const, blockId: hitBlockId ?? null, point: blockHits[0].point };
        }
      }

      // Priority 3: Ground surface
      const groundHits = raycaster.intersectObject(islandBase, true);
      for (const hit of groundHits) {
        if (hit.object.userData.isGround && Math.hypot(hit.point.x, hit.point.z) <= 6.2) {
          return { kind: 'ground' as const, point: hit.point };
        }
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!propsRef.current.buildMode || !ghostGroupRef.current || e.pointerType === 'touch') return;
      const hit = getIslandHit(e.clientX, e.clientY);
      if (hit && hit.kind === 'ground') {
        const snap = propsRef.current.gridSnap;
        const px = snap ? Math.round(hit.point.x) : Number(hit.point.x.toFixed(2));
        const pz = snap ? Math.round(hit.point.z) : Number(hit.point.z.toFixed(2));
        const meta = BLOCK_CATALOG.find((b) => b.type === propsRef.current.selectedBlockType);
        ghostGroupRef.current.position.set(px, meta?.heightOffset ?? 0, pz);
        ghostGroupRef.current.visible = true;
      } else {
        ghostGroupRef.current.visible = false;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 8) return;
      const hit = getIslandHit(e.clientX, e.clientY);
      if (!hit) {
        if (!propsRef.current.buildMode) propsRef.current.onSelectBlock(null);
        return;
      }
      if (hit.kind === 'character') {
        const member = propsRef.current.members.find((m) => m.id === hit.memberId);
        if (member) {
          const pose = propsRef.current.unlockedLevel >= 2 ? 'signature' : 'wave';
          triggerPoseInternal(member.id, pose, 2.8);
          propsRef.current.onTapCharacter(member);
        }
        return;
      }
      if (hit.kind === 'block' && hit.blockId) {
        propsRef.current.onSelectBlock(hit.blockId);
        return;
      }
      if (hit.kind === 'ground' && propsRef.current.buildMode) {
        const snap = propsRef.current.gridSnap;
        const px = snap ? Math.round(hit.point.x) : Number(hit.point.x.toFixed(2));
        const pz = snap ? Math.round(hit.point.z) : Number(hit.point.z.toFixed(2));
        const meta = BLOCK_CATALOG.find((b) => b.type === propsRef.current.selectedBlockType);
        propsRef.current.onPlaceBlock({ x: px, y: meta?.heightOffset ?? 0, z: pz });
      } else {
        propsRef.current.onSelectBlock(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      elapsedRef.current = t;

      controls.autoRotate = propsRef.current.autoRotate && !propsRef.current.buildMode;
      controls.autoRotateSpeed = 0.55;
      controls.update();

      exportGroup.position.y = Math.sin(t * 0.9) * 0.12;

      // Animate landmarks & props
      exportGroup.traverse((obj) => {
        const type = obj.userData.animType as string | undefined;
        if (type === 'spinZ') {
          obj.rotation.z += dt * ((obj.userData.animSpeed as number) || 1);
        } else if (type === 'spinY') {
          obj.rotation.y += dt * ((obj.userData.animSpeed as number) || 0.8);
        } else if (type === 'bobY') {
          const base = (obj.userData.baseY as number | undefined) ?? obj.position.y;
          obj.userData.baseY = base;
          obj.position.y = base + Math.sin(t * 1.8 + ((obj.userData.animPhase as number) || 0)) * 0.18;
        } else if (type === 'foam') {
          const phase = (obj.userData.animPhase as number) || 0;
          obj.scale.setScalar(0.85 + Math.sin(t * 4.5 + phase) * 0.25);
        }
      });

      // Animate articulated family characters (cool poses & dances!)
      if (charactersHolderRef.current) {
        charactersHolderRef.current.children.forEach((child) => {
          const cg = child as THREE.Group;
          const mId = cg.userData.memberId as string;
          const pState = poseMapRef.current[mId];
          if (pState) {
            const elapsed = t - pState.startTime;
            if (elapsed >= pState.duration) {
              delete poseMapRef.current[mId];
              animateCharacterRig(cg, t, 'idle', 0);
            } else {
              animateCharacterRig(cg, t, pState.poseId, Math.max(0, Math.min(1, elapsed / pState.duration)));
            }
          } else {
            animateCharacterRig(cg, t, 'idle', 0);
          }
        });
      }

      cloudsGroup.children.forEach((c) => {
        const bx = (c.userData.baseX as number) || 0;
        const ph = (c.userData.phase as number) || 0;
        c.position.x = bx + Math.sin(t * 0.18 + ph) * 1.4;
      });

      if (selectRing.visible) {
        selectRing.rotation.z += dt * 1.6;
      }

      const alive: ConfettiParticle[] = [];
      for (const p of confettiRef.current) {
        p.life -= dt;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          p.mesh.geometry.dispose();
          (p.mesh.material as THREE.Material).dispose();
          continue;
        }
        p.vel.y -= 9.8 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += p.rotVel.x * dt;
        p.mesh.rotation.y += p.rotVel.y * dt;
        p.mesh.rotation.z += p.rotVel.z * dt;
        p.mesh.scale.setScalar(Math.min(1, p.life * 1.1));
        alive.push(p);
      }
      confettiRef.current = alive;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const pal = THEME_PALETTES[themeMode];
    if (sceneRef.current) {
      sceneRef.current.fog = new THREE.FogExp2(pal.fog, themeMode === 'night' ? 0.016 : 0.011);
    }
    if (lightsRef.current) {
      lightsRef.current.sun.color.set(pal.sunColor);
      lightsRef.current.sun.intensity = pal.sunIntensity;
      lightsRef.current.sun.position.set(...pal.sunPos);
      lightsRef.current.hemi.color.set(pal.hemiSky);
      lightsRef.current.hemi.groundColor.set(pal.hemiGround);
      lightsRef.current.hemi.intensity = pal.hemiIntensity;
      lightsRef.current.nightGlow.intensity = themeMode === 'night' ? 2.0 : 0;
    }
    if (starsRef.current) {
      (starsRef.current.material as THREE.PointsMaterial).opacity =
        themeMode === 'night' ? 0.92 : themeMode === 'sunset' ? 0.3 : 0.08;
    }
  }, [themeMode]);

  useEffect(() => {
    const holder = landmarksHolderRef.current;
    if (!holder) return;
    while (holder.children.length > 0) holder.remove(holder.children[0]);
    holder.add(createLevelLandmarks(unlockedLevel, themeMode));
  }, [unlockedLevel, themeMode]);

  // Rebuild 3D family characters when roster/archetype/active changes
  useEffect(() => {
    const holder = charactersHolderRef.current;
    if (!holder) return;
    while (holder.children.length > 0) holder.remove(holder.children[0]);
    members.forEach((m, idx) => {
      holder.add(buildFamilyCharacter(m, idx, members.length, m.id === activeMemberId));
    });
  }, [members, activeMemberId]);

  useEffect(() => {
    const holder = blocksHolderRef.current;
    if (!holder) return;
    while (holder.children.length > 0) holder.remove(holder.children[0]);
    const isNight = themeMode === 'night';
    for (const b of blocks) {
      holder.add(createSceneBlockMesh(b, isNight));
    }
  }, [blocks, themeMode]);

  useEffect(() => {
    const ring = selectRingRef.current;
    if (!ring) return;
    const target = blocks.find((b) => b.id === selectedBlockId);
    if (!target) {
      ring.visible = false;
      return;
    }
    ring.position.set(target.x, Math.max(0.1, target.y - 0.35), target.z);
    ring.scale.setScalar(Math.max(0.8, target.scale));
    ring.visible = true;
  }, [selectedBlockId, blocks]);

  useEffect(() => {
    if (gridHelperRef.current) gridHelperRef.current.visible = buildMode;
    const ghost = ghostGroupRef.current;
    if (!ghost) return;
    while (ghost.children.length > 0) ghost.remove(ghost.children[0]);
    if (!buildMode) {
      ghost.visible = false;
      return;
    }
    const preview = createBlockPrefab(selectedBlockType, selectedColor, false);
    preview.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = ((obj as THREE.Mesh).material as THREE.MeshStandardMaterial).clone();
        m.transparent = true;
        m.opacity = 0.52;
        (obj as THREE.Mesh).material = m;
        obj.castShadow = false;
      }
    });
    ghost.add(preview);
  }, [buildMode, selectedBlockType, selectedColor]);

  const setCameraPreset = (preset: 'overview' | 'top' | 'stage') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (preset === 'overview') {
      cam.position.set(8.2, 7.6, 13.8);
      ctrl.target.set(-0.2, 1.0, 1.2);
    } else if (preset === 'stage') {
      cam.position.set(-0.5, 3.6, 9.2);
      ctrl.target.set(-0.5, 1.0, 2.8);
    } else {
      cam.position.set(0.01, 19.5, 5.5);
      ctrl.target.set(0, 0.2, 0);
    }
    ctrl.update();
  };

  const handleCoolPoseClick = () => {
    const best = getBestUnlockedPose(unlockedLevel);
    triggerPoseInternal(activeMemberId, best === 'grand_party' ? 'signature' : best, 3.0);
    const active = members.find((m) => m.id === activeMemberId);
    if (active) onTapCharacter(active);
  };

  const handleFamilyDanceClick = () => {
    const dancePose: PoseId =
      unlockedLevel >= 6 ? 'grand_party' : unlockedLevel >= 5 ? 'levitate' : unlockedLevel >= 3 ? 'groove' : 'wave';
    triggerPoseInternal('all', dancePose, 3.6);
    setCameraPreset('stage');
  };

  const bgGradient =
    themeMode === 'morning'
      ? 'from-sky-300 via-sky-100 to-amber-50'
      : themeMode === 'sunset'
        ? 'from-orange-400 via-rose-300 to-amber-100'
        : 'from-[#0f172a] via-[#1e1b4b] to-[#312e81]';

  return (
    <div className={`relative w-full h-full overflow-hidden bg-gradient-to-b ${bgGradient} transition-colors duration-700`}>
      <div ref={containerRef} className="w-full h-full canvas-touch-lock cursor-grab active:cursor-grabbing" />

      {/* Top Hint Pills */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center gap-1.5">
        {buildMode ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-600/95 px-3 py-1 text-[11px] font-bold text-white shadow-lg backdrop-blur">
            🏗️ 點擊草地放下模型（雙指縮放）
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/82 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow backdrop-blur">
            ✨ 拖曳旋轉 · 點角色會擺 Pose
          </span>
        )}
        {importedCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow">
            🧊 已匯入 {importedCount} 個模型
          </span>
        )}
      </div>

      {/* Cute Character Speech Bubble */}
      {bubble && (
        <div
          key={bubble.id}
          className="animate-slide-up pointer-events-none absolute top-11 left-1/2 z-20 w-[86%] max-w-xs -translate-x-1/2 rounded-2xl border border-amber-200 bg-white/95 px-3.5 py-2 text-center shadow-xl backdrop-blur"
        >
          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-700">
            <span>{bubble.emoji}</span>
            <span>{bubble.name}</span>
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">{bubble.badge}</span>
          </div>
          <p className="mt-0.5 text-xs font-semibold text-slate-700">「{bubble.text}」</p>
        </div>
      )}

      {/* Thumb-friendly Character Show & Dance Buttons (Bottom-Left) */}
      <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleCoolPoseClick}
          className="flex h-9 items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3 text-xs font-bold text-white shadow-lg ring-2 ring-white/70 active:scale-95"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>帥氣秀</span>
        </button>
        <button
          type="button"
          onClick={handleFamilyDanceClick}
          className="flex h-9 items-center gap-1 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 px-3 text-xs font-bold text-white shadow-lg ring-2 ring-white/70 active:scale-95"
        >
          <Music className="h-3.5 w-3.5" />
          <span>全家熱舞</span>
        </button>
      </div>

      {/* Camera & Fullscreen Floating Controls (Bottom-Right) */}
      <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setCameraPreset('overview')}
          className="flex h-9 items-center gap-1 rounded-full bg-white/88 px-2.5 text-xs font-semibold text-slate-700 shadow-md backdrop-blur hover:bg-white active:scale-95"
          title="全景視角"
        >
          <Compass className="h-3.5 w-3.5 text-teal-600" />
          <span className="hidden sm:inline">全景</span>
        </button>
        <button
          type="button"
          onClick={() => setCameraPreset('top')}
          className="flex h-9 items-center gap-1 rounded-full bg-white/88 px-2.5 text-xs font-semibold text-slate-700 shadow-md backdrop-blur hover:bg-white active:scale-95"
          title="俯視建模視角"
        >
          <Eye className="h-3.5 w-3.5 text-teal-600" />
          <span className="hidden sm:inline">俯視</span>
        </button>
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`flex h-9 items-center justify-center rounded-full px-2.5 text-xs font-semibold shadow-md backdrop-blur active:scale-95 ${
            autoRotate ? 'bg-teal-600 text-white' : 'bg-white/88 text-slate-700 hover:bg-white'
          }`}
          title="自動環繞旋轉"
        >
          <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? 'animate-spin' : ''}`} style={{ animationDuration: '5s' }} />
        </button>
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-slate-800 shadow-md backdrop-blur hover:bg-white active:scale-95 lg:hidden"
          title={isExpanded ? '縮小 3D 畫面' : '全螢幕檢視 3D 島嶼'}
        >
          {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Floating +30分 Celebration Popups */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {popups.map((p) => (
          <div
            key={p.id}
            className="animate-pop-score absolute left-1/2 top-1/2 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 px-5 py-2 text-lg font-black text-white shadow-xl ring-4 ring-white/75"
          >
            {p.text}
          </div>
        ))}
      </div>
    </div>
  );
});
