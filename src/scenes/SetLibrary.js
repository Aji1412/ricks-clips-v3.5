/**
 * SetLibrary.js
 * Data-driven 3D Diorama Set & Prop Factory for JSON Episode Compilation.
 * Allows building complete styled environments purely from JSON string keys
 * without writing a single line of Three.js code.
 */

import * as THREE from 'three';
import { buildAntFarmCutaway } from '../environment/CutawayBuilder.js';
import { DiegeticScreen } from '../environment/DiegeticScreen.js';
import { buildPuddleTerrain } from '../environment/PuddleTerrain.js';
import { buildSightGagSign } from '../environment/SightGagSign.js';
import { EASINGS } from '../core/CameraRig.js';

export const SET_TYPES = [
  { key: 'prison_cell', label: 'Sel Penjara + Lubang Menyala' },
  { key: 'ant_farm_cutaway', label: 'Ant-Farm Cutaway (Jalanan + Lorong + Brankas)' },
  { key: 'security_room', label: 'Ruang Monitor Diegetik (X-Ray / CCTV / Sci-Fi)' },
  { key: 'battlefield_mud', label: 'Medan Lumpur Basah + Pohon Baja Terbelah' },
  { key: 'space_cabin', label: 'Kabin Pesawat Luar Angkasa + Jendela Orbit' },
  { key: 'urban_street', label: 'Jalanan Kota + Rambu STOP + Mobil' },
  { key: 'empty_stage', label: 'Panggung Diorama Minimalis' },
];

export const CAMERA_PRESETS = {
  stage_push: {
    label: 'Stage Medium Push-In',
    fovStart: 42,
    fovEnd: 37,
    posFrom: [0.25, 1.95, 4.35],
    posTo: [0.05, 1.65, 3.35],
    lookAtFrom: [0, 1.0, 0],
    lookAtTo: [0, 0.92, 0],
    easing: 'smooth',
  },
  cutaway_dolly_out: {
    label: 'Ant-Farm Cutaway Dolly-Out',
    fovStart: 27,
    fovEnd: 25,
    posFrom: [-1.4, -0.9, 9.2],
    posTo: [0.4, -0.3, 13.8],
    lookAtFrom: [-1.2, -1.2, -0.6],
    lookAtTo: [0.3, -0.5, -0.6],
    easing: 'smooth',
  },
  screen_reveal: {
    label: 'Diegetic Monitor Reveal',
    fovStart: 39,
    fovEnd: 34,
    posFrom: [-0.3, 1.65, 4.1],
    posTo: [0.15, 1.55, 3.2],
    lookAtFrom: [0.05, 1.35, -0.5],
    lookAtTo: [0.2, 1.42, -0.6],
    easing: 'smooth',
  },
  high_crane_swoop: {
    label: 'High Crane Establishing Swoop',
    fovStart: 44,
    fovEnd: 36,
    posFrom: [-2.1, 3.2, 5.4],
    posTo: [0.35, 1.65, 3.6],
    lookAtFrom: [0, 0.9, -0.4],
    lookAtTo: [0.15, 1.1, -0.4],
    easing: 'smooth',
  },
  trucking_pan: {
    label: 'Horizontal Trucking Pan',
    fovStart: 40,
    fovEnd: 40,
    posFrom: [-1.5, 1.6, 4.2],
    posTo: [1.5, 1.6, 4.2],
    lookAtFrom: [-1.1, 1.0, -0.2],
    lookAtTo: [1.1, 1.0, -0.2],
    easing: 'smooth',
  },
};

export function parseColorHex(val, fallback = 0xe67e22) {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const clean = val.trim().replace(/^#/, '');
    const parsed = parseInt(clean, 16);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function buildStylizedCar(colorHex = 0x9e1b32) {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: parseColorHex(colorHex, 0x9e1b32), roughness: 0.32, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xaad8ff, roughness: 0.08, transparent: true, opacity: 0.55 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.85 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 1.05), bodyMat);
  chassis.position.y = 0.42;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  car.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.44, 0.92), bodyMat);
  cabin.position.set(-0.08, 0.86, 0);
  cabin.castShadow = true;
  car.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.84), glassMat);
  windshield.position.set(-0.08, 0.86, 0);
  car.add(windshield);

  // Headlights (emissive for Bloom)
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe082, emissiveIntensity: 2.2 });
  [-0.32, 0.32].forEach((zOff) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.18), lampMat);
    lamp.position.set(1.06, 0.46, zOff);
    car.add(lamp);
  });

  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16);
  wheelGeo.rotateX(Math.PI * 0.5);
  [
    [-0.62, 0.22, 0.52],
    [0.62, 0.22, 0.52],
    [-0.62, 0.22, -0.52],
    [0.62, 0.22, -0.52],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, y, z);
    w.castShadow = true;
    car.add(w);
  });

  return car;
}

export function buildExtraProp(propDef = {}) {
  const type = propDef.type || 'crate';
  let obj = new THREE.Group();

  if (type === 'car') {
    obj = buildStylizedCar(propDef.color || '#9E1B32');
  } else if (type === 'taxi') {
    obj = buildStylizedCar('#F5D033');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.12, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xfff5c0, emissive: 0xffd54f, emissiveIntensity: 1.6 })
    );
    sign.position.set(-0.08, 1.14, 0);
    obj.add(sign);
  } else if (type === 'gold_stack') {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 0.85, roughness: 0.22 });
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3 - r; c++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.2), goldMat);
        bar.position.set((c - (2 - r) * 0.5) * 0.35, 0.08 + r * 0.14, 0);
        bar.castShadow = true;
        obj.add(bar);
      }
    }
  } else if (type === 'barrel') {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.72, 16),
      new THREE.MeshStandardMaterial({ color: parseColorHex(propDef.color, 0xff7a1a), roughness: 0.55 })
    );
    b.position.y = 0.36;
    b.castShadow = true;
    b.receiveShadow = true;
    obj.add(b);
  } else {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.65, 0.65),
      new THREE.MeshStandardMaterial({ color: parseColorHex(propDef.color, 0x9c6b3b), roughness: 0.85 })
    );
    crate.position.y = 0.325;
    crate.castShadow = true;
    crate.receiveShadow = true;
    obj.add(crate);
  }

  if (Array.isArray(propDef.pos)) obj.position.set(...propDef.pos);
  if (typeof propDef.rotY === 'number') obj.rotation.y = propDef.rotY;
  if (typeof propDef.scale === 'number') obj.scale.setScalar(propDef.scale);
  return obj;
}

/**
 * Builds one diorama environment set from JSON config and returns:
 * { group, update(localTime, progress), dispose() }
 */
export function buildDioramaSet(setConfig = {}) {
  const type = setConfig.type || 'prison_cell';
  const group = new THREE.Group();
  group.name = `Set_${type}`;
  const updaters = [];
  const disposables = [];

  if (type === 'prison_cell') {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.2, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x4a5562, roughness: 0.85 })
    );
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    group.add(floor);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 4.6, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.88 })
    );
    wall.position.set(0, 2.2, -2.0);
    wall.receiveShadow = true;
    group.add(wall);

    // Prison vertical bars accent on right background
    const barMat = new THREE.MeshStandardMaterial({ color: 0x202731, metalness: 0.6, roughness: 0.4 });
    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.6, 8), barMat);
      bar.position.set(1.3 + i * 0.26, 1.8, -1.7);
      bar.castShadow = true;
      group.add(bar);
    }

    const holeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.55, 0.08, 22),
      new THREE.MeshStandardMaterial({
        color: 0xffa62b,
        emissive: 0xff8c00,
        emissiveIntensity: 2.2,
        roughness: 0.4,
      })
    );
    holeMesh.position.set(0.35, 0.02, 0.25);
    group.add(holeMesh);

    const holeLight = new THREE.PointLight(0xff9f1c, 4.5, 5.5);
    holeLight.position.set(0.35, 0.35, 0.25);
    group.add(holeLight);

    const popAt = setConfig.actionAtSec ?? 0.95;
    updaters.push((localTime) => {
      const pop = localTime < popAt ? 0.01 : EASINGS.overshoot(Math.min(1, (localTime - popAt) / 0.35));
      holeMesh.scale.set(pop, 1, pop);
      holeLight.intensity = 1.2 + pop * 3.8;
    });
  } else if (type === 'ant_farm_cutaway') {
    const cutaway = buildAntFarmCutaway();
    group.add(cutaway.root);
    updaters.push((localTime) => {
      cutaway.vaultWheel.rotation.z = localTime * 0.9;
    });
  } else if (type === 'security_room') {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b4450, roughness: 0.78 })
    );
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    group.add(floor);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(8, 4.6, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x2b3644, roughness: 0.85 })
    );
    wall.position.set(0, 2.2, -1.8);
    wall.receiveShadow = true;
    group.add(wall);

    const screenMode = setConfig.screenMode || 'xray';
    const screen = new DiegeticScreen({ mode: screenMode, width: 2.15, height: 1.32 });
    screen.group.position.set(0.05, 1.85, -1.55);
    group.add(screen.group);
    disposables.push(screen);
    updaters.push((localTime) => screen.update(localTime));
  } else if (type === 'battlefield_mud') {
    const terrain = buildPuddleTerrain({ size: 14, segments: 44, waterLevel: -0.05 });
    group.add(terrain.group);

    const treeGroup = new THREE.Group();
    treeGroup.position.set(0.65, 0, -0.8);
    group.add(treeGroup);

    const steelCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 2.8, 16),
      new THREE.MeshStandardMaterial({ color: 0x606c78, metalness: 0.85, roughness: 0.28 })
    );
    steelCore.position.y = 1.4;
    steelCore.castShadow = true;
    treeGroup.add(steelCore);

    const barkLeft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.6, 2.85, 14, 1, false, Math.PI * 0.5, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.92 })
    );
    barkLeft.position.y = 1.4;
    barkLeft.castShadow = true;
    treeGroup.add(barkLeft);

    const barkRight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.6, 2.85, 14, 1, false, -Math.PI * 0.5, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.92 })
    );
    barkRight.position.y = 1.4;
    barkRight.castShadow = true;
    treeGroup.add(barkRight);

    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb703, emissiveIntensity: 2.6 })
    );
    lantern.position.set(-0.55, 0.35, 0.35);
    group.add(lantern);

    const lanternLight = new THREE.PointLight(0xffb703, 4.0, 6.0);
    lanternLight.position.copy(lantern.position);
    group.add(lanternLight);

    const splitAt = setConfig.actionAtSec ?? 0.8;
    updaters.push((localTime) => {
      const t = Math.max(0, Math.min(1, (localTime - splitAt) / 1.1));
      const offset = EASINGS.overshoot(t) * 0.42;
      barkLeft.position.x = -offset;
      barkRight.position.x = offset;
    });
  } else if (type === 'space_cabin') {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.2, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x1e273b, roughness: 0.35, metalness: 0.35 })
    );
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    group.add(floor);

    // Emissive cyan floor guide strips
    const stripMat = new THREE.MeshStandardMaterial({ color: 0x56ccf2, emissive: 0x56ccf2, emissiveIntensity: 2.0 });
    [-1.1, 1.1].forEach((xPos) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 5.2), stripMat);
      strip.position.set(xPos, 0.015, 0);
      group.add(strip);
    });

    const bulkhead = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 4.5, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x161d2e, roughness: 0.55, metalness: 0.4 })
    );
    bulkhead.position.set(0, 2.2, -1.9);
    group.add(bulkhead);

    // Sci-Fi monitor on wall
    const screen = new DiegeticScreen({ mode: setConfig.screenMode || 'scifi_alert', width: 1.9, height: 1.15 });
    screen.group.position.set(0.55, 1.95, -1.65);
    group.add(screen.group);
    disposables.push(screen);

    // Glowing porthole with planet glow
    const portholeFrame = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.08, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0x45536b, metalness: 0.7, roughness: 0.3 })
    );
    portholeFrame.position.set(-1.15, 1.95, -1.72);
    group.add(portholeFrame);

    const earthGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 24),
      new THREE.MeshStandardMaterial({ color: 0x2d7dd2, emissive: 0x3fa9f5, emissiveIntensity: 1.25 })
    );
    earthGlow.position.set(-1.15, 1.95, -1.74);
    group.add(earthGlow);

    // Floating ice crystal particles
    const crystals = new THREE.Group();
    const cryMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      emissive: 0x56ccf2,
      emissiveIntensity: 0.65,
      roughness: 0.08,
      transmission: 0.6,
    });
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), cryMat);
      c.position.set(Math.sin(i * 2.1) * 1.4, 0.8 + (i % 5) * 0.45, -0.5 + Math.cos(i * 1.7) * 0.8);
      crystals.add(c);
    }
    group.add(crystals);

    updaters.push((localTime) => {
      screen.update(localTime);
      crystals.children.forEach((c, idx) => {
        c.rotation.y = localTime * 1.4 + idx;
        c.position.y += Math.sin(localTime * 2.2 + idx) * 0.002;
      });
    });
  } else if (type === 'urban_street') {
    const asphalt = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x52575e, roughness: 0.85 })
    );
    asphalt.position.y = -0.1;
    asphalt.receiveShadow = true;
    group.add(asphalt);

    // Sidewalk curb
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.28, 3.4),
      new THREE.MeshStandardMaterial({ color: 0xb9b4a8, roughness: 0.88 })
    );
    sidewalk.position.set(0, 0.04, -2.8);
    sidewalk.receiveShadow = true;
    group.add(sidewalk);

    // Road zebra stripes
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.7 });
    for (let i = -2; i <= 2; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.02, 1.3), stripeMat);
      s.position.set(i * 0.65, 0.015, 0.5);
      group.add(s);
    }

    // Stylized buildings backdrop
    const b1 = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 3.8, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x008b7d, roughness: 0.8 })
    );
    b1.position.set(-2.1, 1.9, -3.5);
    b1.castShadow = true;
    group.add(b1);

    const b2 = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 4.4, 2.6),
      new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.82 })
    );
    b2.position.set(1.9, 2.2, -3.6);
    b2.castShadow = true;
    group.add(b2);

    // Hero stylized car (moves slightly across street if actionAtSec set)
    const heroCar = buildStylizedCar(setConfig.carColor || '#F5D033');
    heroCar.position.set(-1.3, 0, -0.45);
    group.add(heroCar);

    updaters.push((localTime, progress) => {
      heroCar.position.x = THREE.MathUtils.lerp(-1.6, 0.45, EASINGS.smooth(progress));
      heroCar.position.y = Math.abs(Math.sin(localTime * 12)) * 0.015;
    });
  } else {
    // empty_stage
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.2, 0.18, 36),
      new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.85 })
    );
    base.position.y = -0.09;
    base.receiveShadow = true;
    group.add(base);
  }

  // Optional JSON-declared Sight Gag Signs
  if (Array.isArray(setConfig.signs)) {
    for (const sDef of setConfig.signs) {
      const sign = buildSightGagSign({
        title: sDef.title || 'NOTICE',
        subtitle: sDef.subtitle || 'NOTHING TO SEE HERE',
        bgHex: sDef.bgHex || '#F5D033',
        textHex: sDef.textHex || '#15151A',
        width: sDef.width ?? 1.45,
        height: sDef.height ?? 0.62,
        withPost: sDef.withPost ?? true,
      });
      if (Array.isArray(sDef.pos)) sign.position.set(...sDef.pos);
      if (typeof sDef.rotY === 'number') sign.rotation.y = sDef.rotY;
      group.add(sign);
    }
  }

  // Optional JSON-declared Extra Props
  if (Array.isArray(setConfig.props)) {
    for (const pDef of setConfig.props) {
      group.add(buildExtraProp(pDef));
    }
  }

  return {
    group,
    update(localTime, progress) {
      for (const fn of updaters) fn(localTime, progress);
    },
    dispose() {
      for (const d of disposables) {
        if (typeof d.dispose === 'function') d.dispose();
      }
      group.traverse((n) => {
        if (n.geometry) n.geometry.dispose();
        if (n.material) {
          const mats = Array.isArray(n.material) ? n.material : [n.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
    },
  };
}
