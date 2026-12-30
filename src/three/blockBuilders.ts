import * as THREE from 'three';
import type { BlockType, SceneBlock, ThemeMode } from '../types/game';

function mat(
  color: string | number,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
  } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.62,
    metalness: opts.metalness ?? 0.06,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    flatShading: false,
  });
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function createIslandBase(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Island_Base';

  const grassTop = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 6.8, 0.75, 28),
    mat('#66b85a', { roughness: 0.78 })
  );
  grassTop.name = 'Island_GrassTop';
  grassTop.position.y = -0.38;
  grassTop.userData.isGround = true;
  group.add(grassTop);

  const meadowRim = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 6.95, 0.16, 28),
    mat('#77c967', { roughness: 0.82 })
  );
  meadowRim.name = 'Island_MeadowTop';
  meadowRim.position.y = -0.02;
  meadowRim.userData.isGround = true;
  group.add(meadowRim);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(6.75, 5.4, 1.15, 22),
    mat('#9b6b43', { roughness: 0.86 })
  );
  soil.name = 'Island_SoilLayer';
  soil.position.y = -1.3;
  group.add(soil);

  const rockMain = new THREE.Mesh(
    new THREE.ConeGeometry(5.45, 4.6, 14),
    mat('#7b6d63', { roughness: 0.9 })
  );
  rockMain.name = 'Island_RockUnderside';
  rockMain.rotation.x = Math.PI;
  rockMain.position.y = -4.15;
  group.add(rockMain);

  const rockOffsets: [number, number, number, number][] = [
    [-3.1, -2.5, 2.2, 1.4],
    [3.4, -2.6, -1.8, 1.3],
    [1.2, -3.4, 3.0, 1.1],
    [-2.2, -3.6, -2.9, 1.2],
  ];
  rockOffsets.forEach(([x, y, z, r], idx) => {
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 0),
      mat(idx % 2 === 0 ? '#6e625a' : '#85776d', { roughness: 0.92 })
    );
    chunk.name = `Island_RockChunk_${idx + 1}`;
    chunk.position.set(x, y, z);
    group.add(chunk);
  });

  // Sparkling turquoise pond on the front-right quadrant
  const pond = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.7, 0.08, 22),
    mat('#38bdf8', { roughness: 0.14, metalness: 0.18, emissive: '#0ea5e9', emissiveIntensity: 0.14 })
  );
  pond.name = 'Island_Pond';
  pond.scale.set(1.2, 1, 0.82);
  pond.position.set(2.9, 0.04, 1.85);
  group.add(pond);

  const stones: [number, number, number][] = [
    [1.3, 0.1, 2.2],
    [4.4, 0.1, 2.1],
    [2.5, 0.1, 3.1],
    [3.6, 0.1, 0.7],
  ];
  stones.forEach(([x, y, z], idx) => {
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), mat('#cbd5e1', { roughness: 0.85 }));
    st.name = `Pond_Stone_${idx + 1}`;
    st.scale.set(1.2, 0.55, 1);
    st.position.set(x, y, z);
    group.add(st);
  });

  // Cascading waterfall
  const waterfallGroup = new THREE.Group();
  waterfallGroup.name = 'Island_Waterfall';
  const fallStream = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 4.4, 0.24),
    mat('#67e8f9', {
      roughness: 0.12,
      metalness: 0.1,
      emissive: '#22d3ee',
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.86,
    })
  );
  fallStream.position.set(3.25, -2.15, 5.95);
  fallStream.rotation.x = -0.14;
  waterfallGroup.add(fallStream);

  const channel = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.07, 3.0),
    mat('#38bdf8', { roughness: 0.16, emissive: '#0284c7', emissiveIntensity: 0.12 })
  );
  channel.position.set(3.15, 0.05, 4.35);
  waterfallGroup.add(channel);

  for (let i = 0; i < 5; i++) {
    const foam = new THREE.Mesh(
      new THREE.SphereGeometry(0.24 + (i % 2) * 0.1, 10, 10),
      mat('#ecfeff', { roughness: 0.4, transparent: true, opacity: 0.85 })
    );
    foam.position.set(2.85 + i * 0.2, -4.15 - (i % 2) * 0.2, 6.25 + Math.sin(i) * 0.15);
    foam.userData.animType = 'foam';
    foam.userData.animPhase = i * 1.1;
    waterfallGroup.add(foam);
  }
  group.add(waterfallGroup);

  // Cute round dance stage stone plaza in the front center where family characters pose & dance!
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.5, 0.08, 28),
    mat('#f5e6ca', { roughness: 0.78 })
  );
  plaza.name = 'Character_Dance_Plaza';
  plaza.position.set(-0.55, 0.03, 3.05);
  plaza.userData.isGround = true;
  group.add(plaza);

  const plazaRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.32, 0.06, 8, 36),
    mat('#fde047', { roughness: 0.45, metalness: 0.2 })
  );
  plazaRing.rotation.x = Math.PI / 2;
  plazaRing.position.set(-0.55, 0.07, 3.05);
  group.add(plazaRing);

  // Cobblestone path
  const pathPts: [number, number][] = [
    [-1.1, 1.3],
    [-0.5, 0.4],
    [-0.2, -0.5],
    [-1.0, -1.3],
  ];
  pathPts.forEach(([x, z], idx) => {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.4, 0.06, 9),
      mat('#e2d4be', { roughness: 0.88 })
    );
    pad.name = `Cobblestone_${idx + 1}`;
    pad.position.set(x, 0.05, z);
    group.add(pad);
  });

  enableShadows(group);
  return group;
}

function buildPineTree(scale = 1, color = '#2d8a68'): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.8, 8), mat('#85583a', { roughness: 0.85 }));
  trunk.position.y = 0.4;
  g.add(trunk);

  const layers: [number, number, number][] = [
    [0.78, 0.9, 1.0],
    [0.62, 0.82, 1.48],
    [0.44, 0.72, 1.9],
  ];
  layers.forEach(([r, h, y]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), mat(color, { roughness: 0.72 }));
    cone.position.y = y;
    g.add(cone);
  });
  g.scale.setScalar(scale);
  return g;
}

function buildSakuraTree(scale = 1, color = '#f9a8d4'): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.15, 8), mat('#7c4f35', { roughness: 0.84 }));
  trunk.position.y = 0.58;
  g.add(trunk);

  const puffs: [number, number, number, number][] = [
    [0, 1.45, 0, 0.68],
    [-0.45, 1.3, 0.22, 0.48],
    [0.46, 1.35, -0.18, 0.52],
    [0.12, 1.78, 0.16, 0.46],
    [-0.22, 1.65, -0.32, 0.44],
  ];
  puffs.forEach(([x, y, z, r], i) => {
    const sphere = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      mat(i % 2 === 0 ? color : '#fbcfe8', { roughness: 0.68 })
    );
    sphere.position.set(x, y, z);
    g.add(sphere);
  });
  g.scale.setScalar(scale);
  return g;
}

function buildCottage(roofColor = '#e06d53', isNight = false): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.26, 1.9), mat('#94a3b8', { roughness: 0.85 }));
  base.position.y = 0.13;
  g.add(base);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 1.7), mat('#fff5e4', { roughness: 0.72 }));
  walls.position.y = 0.92;
  g.add(walls);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.78, 1.15, 4), mat(roofColor, { roughness: 0.65 }));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.06, 1, 0.88);
  roof.position.y = 2.12;
  g.add(roof);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.75, 0.32), mat('#cbd5e1', { roughness: 0.82 }));
  chimney.position.set(-0.62, 2.22, -0.26);
  g.add(chimney);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.78, 0.08), mat('#9a5b32', { roughness: 0.78 }));
  door.position.set(0, 0.64, 0.86);
  g.add(door);

  const winMat = mat('#fef08a', {
    emissive: '#f59e0b',
    emissiveIntensity: isNight ? 1.5 : 0.45,
    roughness: 0.25,
  });
  const winPos: [number, number, number][] = [
    [-0.62, 0.96, 0.86],
    [0.62, 0.96, 0.86],
    [1.06, 0.96, 0],
    [-1.06, 0.96, 0],
  ];
  winPos.forEach(([x, y, z], idx) => {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(idx >= 2 ? 0.06 : 0.36, 0.36, idx >= 2 ? 0.42 : 0.06),
      winMat
    );
    win.position.set(x, y, z);
    g.add(win);
  });

  return g;
}

function buildWindmill(accentColor = '#d97706', isNight = false): THREE.Group {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.88, 2.45, 10), mat('#f5e6ca', { roughness: 0.76 }));
  tower.position.y = 1.22;
  g.add(tower);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.68, 10), mat(accentColor, { roughness: 0.65 }));
  cap.position.y = 2.78;
  g.add(cap);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.68, 0.14), mat('#7c4f35', { roughness: 0.8 }));
  door.position.set(0, 0.35, 0.78);
  g.add(door);

  const win = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.32, 0.12),
    mat('#fde68a', { emissive: '#f59e0b', emissiveIntensity: isNight ? 1.4 : 0.35 })
  );
  win.position.set(0, 1.45, 0.66);
  g.add(win);

  const rotor = new THREE.Group();
  rotor.name = 'Windmill_Rotor';
  rotor.position.set(0, 2.25, 0.66);
  rotor.userData.animType = 'spinZ';
  rotor.userData.animSpeed = 1.15;

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10), mat('#78350f'));
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.45, 0.06), mat('#78350f'));
    spar.position.y = 0.75;
    arm.add(spar);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.08, 0.03), mat('#fffbeb', { roughness: 0.7 }));
    sail.position.set(0.2, 0.9, 0.02);
    arm.add(sail);
    rotor.add(arm);
  }
  g.add(rotor);
  return g;
}

function buildHotAirBalloon(color = '#fb7185'): THREE.Group {
  const g = new THREE.Group();
  g.userData.animType = 'bobY';
  g.userData.animPhase = 0.5;

  const envelope = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 14), mat(color, { roughness: 0.52 }));
  envelope.scale.set(1, 1.18, 1);
  envelope.position.y = 1.35;
  g.add(envelope);

  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.08, 8, 20),
    mat('#fef3c7', { roughness: 0.55 })
  );
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = 1.38;
  g.add(stripe);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.35, 10), mat('#fbbf24'));
  neck.position.y = 0.38;
  g.add(neck);

  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), mat('#a16207', { roughness: 0.85 }));
  basket.position.y = -0.22;
  g.add(basket);

  return g;
}

export function createLevelLandmarks(unlockedLevel: number, themeMode: ThemeMode): THREE.Group {
  const isNight = themeMode === 'night';
  const group = new THREE.Group();
  group.name = 'Level_Landmarks';

  const lv1 = new THREE.Group();
  lv1.name = 'Level1_CampOasis';
  const tent = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.1, 4), mat('#f59e0b', { roughness: 0.65 }));
  tent.position.set(-4.3, 0.55, -1.6);
  tent.rotation.y = 0.5;
  lv1.add(tent);

  const fire = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.24, 0),
    mat('#fb923c', { emissive: '#f97316', emissiveIntensity: isNight ? 2.0 : 0.9 })
  );
  fire.position.set(-3.2, 0.24, -0.9);
  lv1.add(fire);

  const p1 = buildPineTree(0.95, '#2d8a68');
  p1.position.set(-5.2, 0, -0.4);
  lv1.add(p1);
  const p2 = buildPineTree(0.75, '#34a379');
  p2.position.set(-4.8, 0, -3.1);
  lv1.add(p2);
  group.add(lv1);

  if (unlockedLevel >= 2) {
    const lv2 = new THREE.Group();
    lv2.name = 'Level2_FamilyCottage';
    const cottage = buildCottage('#e06d53', isNight);
    cottage.position.set(-2.6, 0, -0.2);
    cottage.rotation.y = 0.35;
    lv2.add(cottage);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.72), mat('#a16207', { roughness: 0.8 }));
    bridge.position.set(2.85, 0.26, 2.0);
    bridge.rotation.y = -0.3;
    lv2.add(bridge);
    group.add(lv2);
  }

  if (unlockedLevel >= 3) {
    const lv3 = new THREE.Group();
    lv3.name = 'Level3_WindmillGarden';
    const wm = buildWindmill('#d97706', isNight);
    wm.position.set(-0.7, 0, -3.6);
    wm.rotation.y = 0.22;
    lv3.add(wm);

    const s1 = buildSakuraTree(1.05, '#f9a8d4');
    s1.position.set(1.4, 0, -3.1);
    lv3.add(s1);
    const s2 = buildSakuraTree(0.85, '#f472b6');
    s2.position.set(-3.4, 0, -3.5);
    lv3.add(s2);
    group.add(lv3);
  }

  if (unlockedLevel >= 4) {
    const lv4 = new THREE.Group();
    lv4.name = 'Level4_StarWorkshop';
    const balloon = buildHotAirBalloon('#fb7185');
    balloon.position.set(4.9, 3.3, 1.0);
    lv4.add(balloon);

    const shopBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 1.15, 8), mat('#ede9fe', { roughness: 0.65 }));
    shopBase.position.set(4.3, 0.58, -1.6);
    lv4.add(shopBase);
    const shopRoof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.8, 8), mat('#7c3aed', { roughness: 0.55 }));
    shopRoof.position.set(4.3, 1.55, -1.6);
    lv4.add(shopRoof);

    const gear = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.09, 6, 8),
      mat('#fbbf24', { metalness: 0.6, roughness: 0.3, emissive: '#f59e0b', emissiveIntensity: 0.25 })
    );
    gear.position.set(4.3, 0.9, -0.58);
    gear.userData.animType = 'spinZ';
    gear.userData.animSpeed = -0.9;
    lv4.add(gear);
    group.add(lv4);
  }

  if (unlockedLevel >= 5) {
    const lv5 = new THREE.Group();
    lv5.name = 'Level5_CloudObservatory';
    const obsBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 1.85, 16), mat('#fef3c7', { roughness: 0.6 }));
    obsBase.position.set(2.5, 0.92, -3.5);
    lv5.add(obsBase);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.16, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      mat('#eab308', { metalness: 0.55, roughness: 0.28, emissive: '#ca8a04', emissiveIntensity: isNight ? 0.45 : 0.12 })
    );
    dome.position.set(2.5, 1.84, -3.5);
    lv5.add(dome);

    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.35, 10), mat('#334155', { metalness: 0.65, roughness: 0.3 }));
    scope.position.set(3.05, 2.65, -3.05);
    scope.rotation.z = -0.68;
    scope.rotation.x = 0.4;
    lv5.add(scope);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.055, 8, 36),
      mat('#fde047', { emissive: '#facc15', emissiveIntensity: 0.8, roughness: 0.2 })
    );
    ring.position.set(2.5, 2.55, -3.5);
    ring.rotation.x = 1.25;
    ring.userData.animType = 'spinY';
    ring.userData.animSpeed = 0.7;
    lv5.add(ring);
    group.add(lv5);
  }

  if (unlockedLevel >= 6) {
    const lv6 = new THREE.Group();
    lv6.name = 'Level6_SkyCastle';

    const keep = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 2.1), mat('#fffbeb', { roughness: 0.58 }));
    keep.position.set(0, 1.1, -1.4);
    lv6.add(keep);

    const spirePositions: [number, number, number, number][] = [
      [0, 3.2, -1.4, 0.72],
      [-0.95, 2.55, -2.35, 0.46],
      [0.95, 2.55, -2.35, 0.46],
      [-0.95, 2.55, -0.45, 0.46],
      [0.95, 2.55, -0.45, 0.46],
    ];
    spirePositions.forEach(([x, y, z, r], i) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.78, i === 0 ? 1.8 : 1.4, 12), mat('#fef9c3'));
      col.position.set(x, y - 0.85, z);
      lv6.add(col);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(r, i === 0 ? 1.85 : 1.2, 12),
        mat('#2563eb', { roughness: 0.42, metalness: 0.25 })
      );
      roof.position.set(x, y + (i === 0 ? 0.55 : 0.2), z);
      lv6.add(roof);
    });

    const crownRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.06, 8, 40),
      mat('#fde047', { emissive: '#f59e0b', emissiveIntensity: 0.9, metalness: 0.5 })
    );
    crownRing1.position.set(0, 4.35, -1.4);
    crownRing1.rotation.x = 1.1;
    crownRing1.userData.animType = 'spinY';
    crownRing1.userData.animSpeed = 0.85;
    lv6.add(crownRing1);

    const crownRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.05, 8, 36),
      mat('#38bdf8', { emissive: '#0ea5e9', emissiveIntensity: 0.85 })
    );
    crownRing2.position.set(0, 4.35, -1.4);
    crownRing2.rotation.x = -1.05;
    crownRing2.userData.animType = 'spinY';
    crownRing2.userData.animSpeed = -1.1;
    lv6.add(crownRing2);
    group.add(lv6);
  }

  enableShadows(group);
  return group;
}

export function createBlockPrefab(blockType: BlockType, colorHex: string, isNight = false): THREE.Group {
  const g = new THREE.Group();

  switch (blockType) {
    case 'cube': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(colorHex, { roughness: 0.58 }));
      g.add(box);
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(1.04, 0.12, 1.04),
        mat('#ffffff', { roughness: 0.5, opacity: 0.55, transparent: true })
      );
      trim.position.y = 0.45;
      g.add(trim);
      break;
    }
    case 'roof': {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.9, 4), mat(colorHex, { roughness: 0.6 }));
      cone.rotation.y = Math.PI / 4;
      g.add(cone);
      break;
    }
    case 'pine':
      g.add(buildPineTree(0.92, colorHex));
      break;
    case 'sakura':
      g.add(buildSakuraTree(0.92, colorHex));
      break;
    case 'flowers': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.18, 12), mat('#4ade80', { roughness: 0.82 }));
      base.position.y = 0.09;
      g.add(base);
      const offsets: [number, number][] = [
        [0, 0],
        [0.32, 0.16],
        [-0.3, 0.18],
        [0.14, -0.3],
        [-0.22, -0.24],
      ];
      offsets.forEach(([x, z], i) => {
        const bloom = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.18, 0),
          mat(i % 2 === 0 ? colorHex : '#fde047', { roughness: 0.55 })
        );
        bloom.position.set(x, 0.28 + (i % 2) * 0.06, z);
        g.add(bloom);
      });
      break;
    }
    case 'lantern': {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.45, 8), mat('#57534e', { roughness: 0.7 }));
      post.position.y = 0.72;
      g.add(post);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 12),
        mat(colorHex, { emissive: colorHex, emissiveIntensity: isNight ? 1.8 : 0.8, roughness: 0.25 })
      );
      lamp.position.y = 1.54;
      g.add(lamp);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 8), mat('#44403c'));
      cap.position.y = 1.78;
      g.add(cap);
      break;
    }
    case 'arch': {
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.45, 0.28), mat(colorHex));
      left.position.set(-0.62, 0.72, 0);
      g.add(left);
      const right = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.45, 0.28), mat(colorHex));
      right.position.set(0.62, 0.72, 0);
      g.add(right);
      const archTop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.16, 8, 16, Math.PI), mat(colorHex));
      archTop.position.set(0, 1.42, 0);
      g.add(archTop);
      break;
    }
    case 'cottage': {
      const mini = buildCottage(colorHex, isNight);
      mini.scale.setScalar(0.62);
      g.add(mini);
      break;
    }
    case 'fountain': {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.78, 0.34, 16), mat('#e2e8f0', { roughness: 0.72 }));
      basin.position.y = 0.17;
      g.add(basin);
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.76, 0.08, 16),
        mat(colorHex, { roughness: 0.12, emissive: colorHex, emissiveIntensity: 0.2 })
      );
      water.position.y = 0.33;
      g.add(water);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 10), mat('#cbd5e1'));
      pillar.position.y = 0.65;
      g.add(pillar);
      const jet = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 10),
        mat('#e0f2fe', { emissive: colorHex, emissiveIntensity: 0.35 })
      );
      jet.position.y = 1.22;
      jet.userData.animType = 'bobY';
      jet.userData.animPhase = 1.2;
      g.add(jet);
      break;
    }
    case 'windmill': {
      const wm = buildWindmill(colorHex, isNight);
      wm.scale.setScalar(0.68);
      g.add(wm);
      break;
    }
    case 'tower': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.66, 1.9, 14), mat('#fffbeb', { roughness: 0.65 }));
      body.position.y = 0.95;
      g.add(body);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.58, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        mat(colorHex, { roughness: 0.45, metalness: 0.2 })
      );
      dome.position.y = 1.9;
      g.add(dome);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 8), mat('#facc15', { metalness: 0.6 }));
      tip.position.y = 2.65;
      g.add(tip);
      break;
    }
    case 'balloon': {
      const bl = buildHotAirBalloon(colorHex);
      bl.scale.setScalar(0.75);
      g.add(bl);
      break;
    }
    case 'crystal': {
      const c1 = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        mat(colorHex, { roughness: 0.15, metalness: 0.3, emissive: colorHex, emissiveIntensity: isNight ? 1.2 : 0.45 })
      );
      c1.scale.set(0.7, 1.75, 0.7);
      c1.position.y = 0.78;
      g.add(c1);
      const c2 = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        mat(colorHex, { roughness: 0.15, metalness: 0.3, emissive: colorHex, emissiveIntensity: 0.45 })
      );
      c2.scale.set(0.65, 1.4, 0.65);
      c2.position.set(0.36, 0.45, 0.12);
      c2.rotation.z = -0.35;
      g.add(c2);
      const c3 = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        mat('#e0f2fe', { roughness: 0.15, emissive: colorHex, emissiveIntensity: 0.35 })
      );
      c3.scale.set(0.65, 1.25, 0.65);
      c3.position.set(-0.3, 0.38, -0.15);
      c3.rotation.z = 0.3;
      g.add(c3);
      break;
    }
    case 'spire': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 1.8, 12), mat('#fffbeb', { roughness: 0.6 }));
      base.position.y = 0.9;
      g.add(base);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(0.74, 1.65, 12),
        mat(colorHex, { roughness: 0.4, metalness: 0.28 })
      );
      roof.position.y = 2.6;
      g.add(roof);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.05, 8, 28),
        mat('#fde047', { emissive: '#f59e0b', emissiveIntensity: 0.7 })
      );
      halo.position.y = 2.7;
      halo.rotation.x = 1.2;
      halo.userData.animType = 'spinY';
      halo.userData.animSpeed = 1.2;
      g.add(halo);
      break;
    }
  }

  enableShadows(g);
  return g;
}

export function createSceneBlockMesh(block: SceneBlock, isNight: boolean): THREE.Group {
  const mesh = createBlockPrefab(block.blockType, block.colorHex, isNight);
  mesh.name = `Block_${block.blockType}_${block.id.slice(-4)}`;
  mesh.position.set(block.x, block.y, block.z);
  mesh.rotation.y = block.rotY;
  mesh.scale.setScalar(block.scale);
  mesh.userData.blockId = block.id;
  mesh.traverse((c) => {
    c.userData.blockId = block.id;
  });
  return mesh;
}
