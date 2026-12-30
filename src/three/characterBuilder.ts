import * as THREE from 'three';
import type { CharacterArchetype, FamilyMember, PoseId } from '../types/game';

function stdMat(
  color: string | number,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
  } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.52,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

interface RigRefs {
  bodyRoot: THREE.Group;
  head: THREE.Group;
  torso: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  auraRing: THREE.Mesh;
  wingL?: THREE.Mesh;
  wingR?: THREE.Mesh;
  cape?: THREE.Mesh;
  thrusterL?: THREE.Mesh;
  thrusterR?: THREE.Mesh;
  wandGlow?: THREE.Mesh;
  archetype: CharacterArchetype;
  basePos: THREE.Vector3;
  baseRotY: number;
  index: number;
}

export function buildFamilyCharacter(
  member: FamilyMember,
  index: number,
  total: number,
  isActive: boolean
): THREE.Group {
  const root = new THREE.Group();
  root.name = `Character_${member.archetype}_${member.nickname}`;

  // Place family members in a welcoming front lawn semicircle facing camera
  const spreadAngle = total === 1 ? 0 : (index - (total - 1) / 2) * 0.56;
  const radius = total > 4 ? 3.1 : 2.65;
  const x = Math.sin(spreadAngle) * radius - 0.55;
  const z = Math.cos(spreadAngle) * radius + 0.95;
  const faceAngle = Math.atan2(x * 0.2, 6);

  root.position.set(x, 0.06, z);
  root.rotation.y = faceAngle;

  // Ground pulsing active / role aura ring
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.58, 28),
    new THREE.MeshBasicMaterial({
      color: isActive ? '#facc15' : member.avatarColor,
      transparent: true,
      opacity: isActive ? 0.92 : 0.35,
      side: THREE.DoubleSide,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.02;
  root.add(auraRing);

  // Articulated rig root (lifts/flips/spins for cool poses & dances)
  const bodyRoot = new THREE.Group();
  bodyRoot.name = `${member.nickname}_Rig`;
  root.add(bodyRoot);

  const skinColor = '#ffe4c4';
  const outfitColor = member.avatarColor || '#0ea5e9';
  const darkPants = '#334155';

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.15, 0.44, 0);
  const legLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 8), stdMat(darkPants, { roughness: 0.7 }));
  legLMesh.position.y = -0.17;
  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.3), stdMat(member.archetype === 'dancer' ? '#22d3ee' : '#1e293b'));
  shoeL.position.set(0, -0.36, 0.05);
  leftLeg.add(legLMesh, shoeL);
  bodyRoot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.15, 0.44, 0);
  const legRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 8), stdMat(darkPants, { roughness: 0.7 }));
  legRMesh.position.y = -0.17;
  const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.3), stdMat(member.archetype === 'dancer' ? '#22d3ee' : '#1e293b'));
  shoeR.position.set(0, -0.36, 0.05);
  rightLeg.add(legRMesh, shoeR);
  bodyRoot.add(rightLeg);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.76, 0);
  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.58, 12), stdMat(outfitColor, { roughness: 0.46 }));
  torso.add(torsoMesh);
  // Belt accent
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 12), stdMat('#fde047', { metalness: 0.45, roughness: 0.35 }));
  belt.position.y = -0.18;
  torso.add(belt);
  bodyRoot.add(torso);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.32, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), stdMat(skinColor, { roughness: 0.58 }));
  head.add(skull);

  // Cute expressive eyes
  const eyeMat = stdMat('#0f172a', { roughness: 0.2 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
  eyeL.position.set(-0.11, 0.02, 0.28);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
  eyeR.position.set(0.11, 0.02, 0.28);
  head.add(eyeL, eyeR);

  // Eye sparkles
  const glintMat = stdMat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.5 });
  const glintL = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), glintMat);
  glintL.position.set(-0.095, 0.035, 0.312);
  const glintR = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), glintMat);
  glintR.position.set(0.125, 0.035, 0.312);
  head.add(glintL, glintR);

  // Rosy cheeks
  const cheekMat = stdMat('#fda4af', { roughness: 0.8, transparent: true, opacity: 0.6 });
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), cheekMat);
  cheekL.scale.set(1.2, 0.7, 0.4);
  cheekL.position.set(-0.19, -0.05, 0.24);
  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), cheekMat);
  cheekR.scale.set(1.2, 0.7, 0.4);
  cheekR.position.set(0.19, -0.05, 0.24);
  head.add(cheekL, cheekR);

  // Smile arc
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.014, 6, 12, Math.PI),
    stdMat('#be123c', { roughness: 0.5 })
  );
  smile.position.set(0, -0.06, 0.285);
  smile.rotation.z = Math.PI;
  head.add(smile);

  bodyRoot.add(head);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 0.96, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.34, 6, 8), stdMat(outfitColor, { roughness: 0.5 }));
  armLMesh.position.y = -0.18;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), stdMat(skinColor));
  handL.position.y = -0.38;
  leftArm.add(armLMesh, handL);
  bodyRoot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 0.96, 0);
  const armRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.34, 6, 8), stdMat(outfitColor, { roughness: 0.5 }));
  armRMesh.position.y = -0.18;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), stdMat(skinColor));
  handR.position.y = -0.38;
  rightArm.add(armRMesh, handR);
  bodyRoot.add(rightArm);

  // Archetype-specific awesome 3D gear & props!
  const rig: RigRefs = {
    bodyRoot,
    head,
    torso,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    auraRing,
    archetype: member.archetype,
    basePos: root.position.clone(),
    baseRotY: faceAngle,
    index,
  };

  if (member.archetype === 'hero') {
    // Flowing crimson cape
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.72, 0.04),
      stdMat('#dc2626', { roughness: 0.65, side: THREE.DoubleSide })
    );
    cape.position.set(0, -0.12, -0.28);
    cape.rotation.x = 0.28;
    torso.add(cape);
    rig.cape = cape;

    // Gold emblem star on chest
    const emblem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      stdMat('#fde047', { metalness: 0.6, roughness: 0.25, emissive: '#f59e0b', emissiveIntensity: 0.35 })
    );
    emblem.scale.set(1, 1, 0.35);
    emblem.position.set(0, 0.1, 0.28);
    torso.add(emblem);

    // Glowing cyan energy shield on left arm
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16),
      stdMat('#38bdf8', { metalness: 0.5, roughness: 0.2, emissive: '#0ea5e9', emissiveIntensity: 0.55 })
    );
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.08, -0.34, 0.14);
    leftArm.add(shield);

    // Hero hair crest
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.26, 6), stdMat('#1e293b'));
    crest.position.set(0, 0.32, 0.06);
    crest.rotation.x = -0.35;
    head.add(crest);
  } else if (member.archetype === 'mage') {
    // Pointed wizard hat with gold band
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.05, 18), stdMat('#5b21b6', { roughness: 0.5 }));
    brim.position.y = 0.24;
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 16), stdMat('#6d28d9', { roughness: 0.5 }));
    hatCone.position.set(0, 0.54, -0.04);
    hatCone.rotation.x = -0.18;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 8, 18), stdMat('#fbbf24', { metalness: 0.65, roughness: 0.25 }));
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.29;
    head.add(brim, hatCone, band);

    // Star-tipped glowing magic wand in right arm
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.85, 8), stdMat('#78350f'));
    stick.position.set(0, -0.38, 0.25);
    stick.rotation.x = Math.PI / 2.2;
    const starTip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      stdMat('#fef08a', { emissive: '#facc15', emissiveIntensity: 1.4, roughness: 0.15 })
    );
    starTip.position.set(0, -0.3, 0.68);
    rightArm.add(stick, starTip);
    rig.wandGlow = starTip;
  } else if (member.archetype === 'dancer') {
    // Stylish backwards cap
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      stdMat('#f43f5e', { roughness: 0.45 })
    );
    capDome.position.y = 0.08;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.24), stdMat('#facc15'));
    visor.position.set(0, 0.12, -0.3);
    visor.rotation.x = -0.15;
    head.add(capDome, visor);

    // Neon cyan over-ear headphones
    const hpBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.035, 8, 20, Math.PI),
      stdMat('#22d3ee', { emissive: '#06b6d4', emissiveIntensity: 0.55 })
    );
    hpBand.position.y = 0.08;
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), stdMat('#22d3ee', { emissive: '#06b6d4', emissiveIntensity: 0.65 }));
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.34, 0.02, 0);
    const earR = earL.clone();
    earR.position.set(0.34, 0.02, 0);
    head.add(hpBand, earL, earR);
  } else if (member.archetype === 'astro') {
    // Glossy space helmet visor ring + bubble
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 20), stdMat('#cbd5e1', { metalness: 0.7, roughness: 0.2 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.16;
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 16, 14),
      stdMat('#bae6fd', { transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.25 })
    );
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.28, 6), stdMat('#94a3b8'));
    ant.position.set(0.24, 0.32, 0);
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), stdMat('#ef4444', { emissive: '#ef4444', emissiveIntensity: 1.2 }));
    antTip.position.set(0.24, 0.46, 0);
    head.add(ring, glass, ant, antTip);

    // Twin-thruster jetpack on back
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), stdMat('#e2e8f0', { metalness: 0.35, roughness: 0.35 }));
    pack.position.set(0, 0.02, -0.32);
    const flameMat = stdMat('#38bdf8', { emissive: '#0ea5e9', emissiveIntensity: 1.4, transparent: true, opacity: 0.8 });
    const thrusterL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 8), flameMat);
    thrusterL.rotation.x = Math.PI;
    thrusterL.position.set(-0.12, -0.32, -0.32);
    const thrusterR = thrusterL.clone();
    thrusterR.position.set(0.12, -0.32, -0.32);
    torso.add(pack, thrusterL, thrusterR);
    rig.thrusterL = thrusterL;
    rig.thrusterR = thrusterR;
  } else if (member.archetype === 'rockstar') {
    // Cool dark sunglasses
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.08), stdMat('#0f172a', { metalness: 0.8, roughness: 0.15 }));
    shades.position.set(0, 0.03, 0.3);
    head.add(shades);

    // Spiky hair
    for (let i = -1; i <= 1; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), stdMat('#f97316', { roughness: 0.5 }));
      spike.position.set(i * 0.14, 0.32, 0.04);
      spike.rotation.z = -i * 0.35;
      head.add(spike);
    }

    // Electric guitar angled across torso
    const guitar = new THREE.Group();
    const gBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.06), stdMat('#ef4444', { metalness: 0.35, roughness: 0.3 }));
    const gNeck = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.65, 0.05), stdMat('#fef3c7'));
    gNeck.position.y = 0.46;
    const gHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.06), stdMat('#1e293b'));
    gHead.position.y = 0.82;
    guitar.add(gBody, gNeck, gHead);
    guitar.position.set(0.06, -0.05, 0.32);
    guitar.rotation.z = -0.82;
    torso.add(guitar);
  } else if (member.archetype === 'fairy') {
    // Flower crown
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 18), stdMat('#4ade80'));
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.22;
    head.add(crown);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), stdMat(i % 2 === 0 ? '#f472b6' : '#fde047', { emissive: '#f472b6', emissiveIntensity: 0.25 }));
      flower.position.set(Math.cos(a) * 0.28, 0.26, Math.sin(a) * 0.28);
      head.add(flower);
    }

    // Translucent butterfly light wings
    const wingMat = stdMat('#f9a8d4', {
      emissive: '#f472b6',
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.72,
      roughness: 0.18,
      side: THREE.DoubleSide,
    });
    const wingL = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), wingMat);
    wingL.scale.set(1.15, 1.45, 1);
    wingL.position.set(-0.34, 0.18, -0.26);
    wingL.rotation.y = 0.45;
    const wingR = wingL.clone();
    wingR.position.set(0.34, 0.18, -0.26);
    wingR.rotation.y = -0.45;
    torso.add(wingL, wingR);
    rig.wingL = wingL;
    rig.wingR = wingR;
  }

  root.userData.memberId = member.id;
  root.userData.rig = rig;
  root.traverse((obj) => {
    obj.userData.memberId = member.id;
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return root;
}

export function animateCharacterRig(
  charGroup: THREE.Group,
  t: number,
  activePose: PoseId,
  poseProgress: number // 0 -> 1 during pose duration
): void {
  const rig = charGroup.userData.rig as RigRefs | undefined;
  if (!rig) return;

  const phase = t * 2.2 + rig.index * 1.3;
  // Reset baseline transforms gently
  rig.bodyRoot.position.set(0, 0, 0);
  rig.bodyRoot.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0.12);
  rig.rightArm.rotation.set(0, 0, -0.12);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);

  // Subtle accessory life
  if (rig.wingL && rig.wingR) {
    const flap = Math.sin(t * (activePose === 'idle' ? 5 : 18)) * 0.42;
    rig.wingL.rotation.y = 0.5 + flap;
    rig.wingR.rotation.y = -0.5 - flap;
  }
  if (rig.cape) {
    rig.cape.rotation.x = 0.25 + Math.sin(t * (activePose === 'idle' ? 3 : 10)) * 0.18;
  }
  if (rig.thrusterL && rig.thrusterR) {
    const flameScale = activePose === 'idle' ? 0.55 + Math.sin(t * 14) * 0.15 : 1.35 + Math.sin(t * 28) * 0.35;
    rig.thrusterL.scale.set(1, flameScale, 1);
    rig.thrusterR.scale.set(1, flameScale, 1);
  }
  if (rig.wandGlow) {
    const s = 0.9 + Math.sin(t * 6) * 0.18;
    rig.wandGlow.scale.setScalar(activePose === 'idle' ? s : s * 1.45);
  }

  // Aura pulse
  const auraBase = activePose === 'idle' ? 1 : 1.18 + Math.sin(t * 10) * 0.12;
  rig.auraRing.scale.setScalar(auraBase);

  if (activePose === 'idle') {
    rig.bodyRoot.position.y = Math.abs(Math.sin(phase)) * 0.05;
    rig.leftArm.rotation.x = Math.sin(phase) * 0.12;
    rig.rightArm.rotation.x = -Math.sin(phase) * 0.12;
    rig.head.rotation.z = Math.sin(phase * 0.7) * 0.06;
    return;
  }

  // Dramatic cool poses & dances!
  const p = t * 9.5 + rig.index * 0.7;
  const arc = Math.sin(Math.min(1, poseProgress) * Math.PI);

  switch (activePose) {
    case 'wave': {
      rig.bodyRoot.position.y = Math.abs(Math.sin(p * 0.75)) * 0.28;
      rig.rightArm.rotation.z = -2.45 + Math.sin(p * 1.6) * 0.35;
      rig.leftArm.rotation.z = 0.35;
      rig.head.rotation.z = Math.sin(p * 0.8) * 0.16;
      break;
    }
    case 'signature': {
      if (rig.archetype === 'hero') {
        // Superhero heroic drop + high glowing shield raise!
        rig.bodyRoot.position.y = arc * 0.62;
        rig.bodyRoot.rotation.y = arc * 0.3;
        rig.leftArm.rotation.set(-0.9, 0, 1.35);
        rig.rightArm.rotation.set(-0.4, 0, -2.5);
        rig.leftLeg.rotation.x = -0.35;
        rig.rightLeg.rotation.x = 0.35;
        rig.head.rotation.y = -0.25;
      } else if (rig.archetype === 'mage') {
        // Levitating wand spin casting sparkles!
        rig.bodyRoot.position.y = 0.45 + Math.sin(p) * 0.18;
        rig.bodyRoot.rotation.y = poseProgress * Math.PI * 2;
        rig.rightArm.rotation.set(-1.3, 0, -1.8);
        rig.leftArm.rotation.set(-0.6, 0, 1.4);
      } else if (rig.archetype === 'dancer') {
        // Hip-hop bounce + arms cross & V-pop spin jump!
        rig.bodyRoot.position.y = Math.abs(Math.sin(p * 1.1)) * 0.55;
        rig.bodyRoot.rotation.y = Math.sin(p * 0.5) * 0.8 + poseProgress * Math.PI * 2;
        rig.leftArm.rotation.set(-0.8, 0, 2.2 + Math.sin(p) * 0.4);
        rig.rightArm.rotation.set(-0.8, 0, -2.2 + Math.sin(p) * 0.4);
        rig.leftLeg.rotation.x = Math.sin(p) * 0.55;
        rig.rightLeg.rotation.x = -Math.sin(p) * 0.55;
      } else if (rig.archetype === 'astro') {
        // Jetpack hover tilt + crisp salute!
        rig.bodyRoot.position.y = 0.8 + Math.sin(p * 0.8) * 0.25;
        rig.bodyRoot.rotation.x = 0.28;
        rig.bodyRoot.rotation.y = poseProgress * Math.PI * 2;
        rig.rightArm.rotation.set(-1.2, 0, -1.9);
        rig.leftLeg.rotation.x = 0.3;
        rig.rightLeg.rotation.x = -0.2;
      } else if (rig.archetype === 'rockstar') {
        // Rock concert headbang + power chord shred!
        rig.bodyRoot.position.y = Math.abs(Math.sin(p * 1.2)) * 0.32;
        rig.torso.rotation.x = 0.25 + Math.sin(p * 1.5) * 0.16;
        rig.head.rotation.x = Math.sin(p * 2.2) * 0.38;
        rig.rightArm.rotation.set(-1.25 + Math.sin(p * 2.5) * 0.35, 0, -0.5);
        rig.leftArm.rotation.set(-0.9, 0, 0.9);
        rig.leftLeg.rotation.z = 0.25;
        rig.rightLeg.rotation.z = -0.25;
      } else {
        // Fairy graceful butterfly wing hover twirl!
        rig.bodyRoot.position.y = 0.68 + Math.sin(p * 0.9) * 0.25;
        rig.bodyRoot.rotation.y = poseProgress * Math.PI * 4;
        rig.leftArm.rotation.z = 1.9;
        rig.rightArm.rotation.z = -1.9;
        rig.leftLeg.rotation.x = 0.35;
        rig.rightLeg.rotation.x = -0.35;
      }
      break;
    }
    case 'groove': {
      // Energetic synchronized family wave dance!
      const sway = Math.sin(p);
      rig.bodyRoot.position.y = Math.abs(Math.sin(p * 1.0)) * 0.28;
      rig.bodyRoot.rotation.z = sway * 0.16;
      rig.bodyRoot.rotation.y = Math.sin(p * 0.5) * 0.5;
      rig.leftArm.rotation.z = 2.0 + sway * 0.65;
      rig.rightArm.rotation.z = -2.0 + sway * 0.65;
      rig.leftLeg.rotation.x = sway * 0.5;
      rig.rightLeg.rotation.x = -sway * 0.5;
      rig.head.rotation.z = -sway * 0.2;
      break;
    }
    case 'backflip': {
      // Dramatic 360-degree acrobatic airborne flip!
      rig.bodyRoot.position.y = Math.max(0, Math.sin(poseProgress * Math.PI) * 2.4);
      rig.bodyRoot.rotation.x = -poseProgress * Math.PI * 2;
      rig.leftArm.rotation.z = 2.4;
      rig.rightArm.rotation.z = -2.4;
      rig.leftLeg.rotation.x = 0.5;
      rig.rightLeg.rotation.x = 0.5;
      break;
    }
    case 'levitate': {
      // Mystical starlight hover with glowing rotation
      rig.bodyRoot.position.y = 0.95 + Math.sin(p * 0.7) * 0.32;
      rig.bodyRoot.rotation.y = poseProgress * Math.PI * 4;
      rig.leftArm.rotation.set(-0.5, 0, 2.1);
      rig.rightArm.rotation.set(-0.5, 0, -2.1);
      rig.leftLeg.rotation.x = -0.15;
      rig.rightLeg.rotation.x = 0.25;
      break;
    }
    case 'grand_party': {
      // All-out triumphant celebration dance mixing jumps, spins & arms up!
      rig.bodyRoot.position.y = Math.abs(Math.sin(p * 1.15)) * 0.85;
      rig.bodyRoot.rotation.y = poseProgress * Math.PI * 4;
      rig.leftArm.rotation.z = 2.35 + Math.sin(p * 1.6) * 0.45;
      rig.rightArm.rotation.z = -2.35 - Math.sin(p * 1.6) * 0.45;
      rig.leftLeg.rotation.x = Math.sin(p * 1.3) * 0.65;
      rig.rightLeg.rotation.x = -Math.sin(p * 1.3) * 0.65;
      rig.head.rotation.z = Math.sin(p) * 0.2;
      break;
    }
  }
}
