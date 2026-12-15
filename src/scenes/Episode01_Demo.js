/**
 * Episode01_Demo.js
 * Complete 4-shot playable 9:16 demo episode (~14s loop) demonstrating every Style Bible layer:
 *   Shot 1 (0.0-3.5s): Paradox Hook — Prison cell shovel strike + impact shake + glowing hole
 *   Shot 2 (3.5-7.5s): Ant-Farm Cutaway Dolly-Out (Prison -> Tunnel -> Bank Vault)
 *   Shot 3 (7.5-11.0s): Diegetic X-Ray Reveal — Brown Deep guard (white sclera) + sight gag sign
 *   Shot 4 (11.0-14.5s): Battlefield Wet Mud & Hollow Tree Cutaway Finale
 */

import * as THREE from 'three';
import { StylizedCharacter } from '../character/CharacterBuilder.js';
import { buildAntFarmCutaway } from '../environment/CutawayBuilder.js';
import { DiegeticScreen } from '../environment/DiegeticScreen.js';
import { buildPuddleTerrain } from '../environment/PuddleTerrain.js';
import { buildSightGagSign } from '../environment/SightGagSign.js';
import { EASINGS } from '../core/CameraRig.js';

export function buildDemoEpisode(parentScene) {
  const episodeRoot = new THREE.Group();
  episodeRoot.name = 'Episode01_Demo';
  parentScene.add(episodeRoot);

  // =========================================================================
  // SHOT 1: PRISON CELL HOOK (0.0s - 3.5s)
  // =========================================================================
  const shot1Group = new THREE.Group();
  episodeRoot.add(shot1Group);

  const cellFloor = new THREE.Mesh(
    new THREE.BoxGeometry(7, 0.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x4a5562, roughness: 0.85 })
  );
  cellFloor.position.y = -0.1;
  cellFloor.receiveShadow = true;
  shot1Group.add(cellFloor);

  const cellBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(7, 4.5, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.88 })
  );
  cellBackWall.position.set(0, 2.2, -2.0);
  cellBackWall.receiveShadow = true;
  shot1Group.add(cellBackWall);

  // Glowing hole in floor (expands with overshoot when shovel hits)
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
  shot1Group.add(holeMesh);

  const holeLight = new THREE.PointLight(0xff9f1c, 4.5, 5.5);
  holeLight.position.set(0.35, 0.35, 0.25);
  shot1Group.add(holeLight);

  // Diegetic sight gag sign on cell wall
  const cellSign = buildSightGagSign({
    title: 'A.A.C. SHOVEL CO.',
    subtitle: 'NO DIGGING AFTER 9PM',
    bgHex: '#E8DFCA',
    width: 1.5,
    height: 0.65,
    withPost: false,
  });
  cellSign.position.set(-1.15, 2.05, -1.84);
  shot1Group.add(cellSign);

  const prisoner1 = new StylizedCharacter({
    name: 'PrisonerHook',
    skin: 'cream_warm',
    outfitColor: 0xe67e22,
    hat: 'beanie',
    rightProp: 'shovel',
    expression: 'smug',
  });
  prisoner1.root.position.set(-0.35, 0, 0.05);
  prisoner1.root.rotation.y = 0.28;
  shot1Group.add(prisoner1.root);

  // =========================================================================
  // SHOT 2: ANT-FARM CUTAWAY DOLLY-OUT (3.5s - 7.5s)
  // =========================================================================
  const shot2Group = new THREE.Group();
  episodeRoot.add(shot2Group);

  const cutaway = buildAntFarmCutaway();
  shot2Group.add(cutaway.root);

  const crawler = new StylizedCharacter({
    name: 'TunnelCrawler',
    skin: 'brown_tan',
    outfitColor: 0xe67e22,
    hat: 'robber_mask',
    expression: 'nervous',
  });
  crawler.root.position.set(-2.4, -2.92, -0.75);
  crawler.root.rotation.y = Math.PI * 0.5;
  crawler.root.scale.setScalar(0.68);
  shot2Group.add(crawler.root);

  // Street guard strolling above ground
  const streetGuard = new StylizedCharacter({
    name: 'StreetGuard',
    skin: 'cream_light',
    outfitColor: 0x263b59,
    hat: 'guard_cap',
    rightProp: 'mug',
    expression: 'neutral',
  });
  streetGuard.root.position.set(-0.8, 0.02, -0.7);
  streetGuard.root.scale.setScalar(0.76);
  shot2Group.add(streetGuard.root);

  // =========================================================================
  // SHOT 3: DIEGETIC X-RAY REVEAL (7.5s - 11.0s)
  // =========================================================================
  const shot3Group = new THREE.Group();
  episodeRoot.add(shot3Group);

  const secFloor = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b4450, roughness: 0.78 })
  );
  secFloor.position.y = -0.1;
  secFloor.receiveShadow = true;
  shot3Group.add(secFloor);

  const secWall = new THREE.Mesh(
    new THREE.BoxGeometry(8, 4.5, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x2b3644, roughness: 0.85 })
  );
  secWall.position.set(0, 2.2, -1.8);
  secWall.receiveShadow = true;
  shot3Group.add(secWall);

  const xrayScreen = new DiegeticScreen({ mode: 'xray', width: 2.1, height: 1.3 });
  xrayScreen.group.position.set(0.05, 1.85, -1.55);
  shot3Group.add(xrayScreen.group);

  const xraySign = buildSightGagSign({
    title: 'STAFF EXIT',
    subtitle: 'DEFINITELY JUST LUNCH',
    bgHex: '#F5D033',
    width: 1.4,
    height: 0.58,
    withPost: true,
  });
  xraySign.position.set(-1.35, 0, -0.7);
  xraySign.rotation.y = 0.3;
  shot3Group.add(xraySign);

  const deepGuard = new StylizedCharacter({
    name: 'DeepSkinGuard',
    skin: 'brown_deep', // Showcases automatic white sclera readability!
    outfitColor: 0x1f3352,
    hat: 'guard_cap',
    rightProp: 'lunchbox',
    expression: 'wink',
  });
  deepGuard.root.position.set(0.35, 0, 0.15);
  deepGuard.root.rotation.y = -0.22;
  shot3Group.add(deepGuard.root);

  // =========================================================================
  // SHOT 4: BATTLEFIELD PUDDLE TERRAIN & HOLLOW TREE (11.0s - 14.5s)
  // =========================================================================
  const shot4Group = new THREE.Group();
  episodeRoot.add(shot4Group);

  const terrain = buildPuddleTerrain({ size: 14, segments: 44, waterLevel: -0.05 });
  shot4Group.add(terrain.group);

  // Stylized hollow armored observation tree
  const treeGroup = new THREE.Group();
  treeGroup.position.set(0.65, 0, -0.8);
  shot4Group.add(treeGroup);

  const steelCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 2.8, 16),
    new THREE.MeshStandardMaterial({ color: 0x606c78, metalness: 0.85, roughness: 0.28 })
  );
  steelCore.position.y = 1.4;
  steelCore.castShadow = true;
  treeGroup.add(steelCore);

  const barkLeft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.60, 2.85, 14, 1, false, Math.PI * 0.5, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.92 })
  );
  barkLeft.position.y = 1.4;
  barkLeft.castShadow = true;
  treeGroup.add(barkLeft);

  const barkRight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.60, 2.85, 14, 1, false, -Math.PI * 0.5, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.92 })
  );
  barkRight.position.y = 1.4;
  barkRight.castShadow = true;
  treeGroup.add(barkRight);

  // Warm lantern glow
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffb703,
      emissiveIntensity: 2.6,
    })
  );
  lantern.position.set(-0.55, 0.35, 0.35);
  shot4Group.add(lantern);

  const lanternLight = new THREE.PointLight(0xffb703, 4.0, 6.0);
  lanternLight.position.copy(lantern.position);
  shot4Group.add(lanternLight);

  const scout = new StylizedCharacter({
    name: 'BattlefieldScout',
    skin: 'brown_tan',
    outfitColor: 0x7d7445,
    hat: 'helmet',
    rightProp: 'flashlight',
    expression: 'shocked',
  });
  scout.root.position.set(-0.65, 0.04, 0.4);
  scout.root.rotation.y = 0.35;
  shot4Group.add(scout.root);

  // =========================================================================
  // TIMELINE SHOT DEFINITIONS
  // =========================================================================
  const shots = [
    {
      id: 'shot_1_hook',
      label: 'Shot 1 • Hook Sel Penjara',
      startSec: 0.0,
      endSec: 3.5,
      biome: 'institutional',
      crossDissolveSec: 0.38,
      camera: {
        fovStart: 42,
        fovEnd: 38,
        posFrom: [0.3, 2.35, 4.3],
        posTo: [0.1, 1.85, 3.3],
        lookAtFrom: [0.0, 0.95, 0.0],
        lookAtTo: [0.1, 0.72, 0.1],
        easing: 'smooth',
        shake: { start: 0.28, end: 0.48, intensity: 0.14 },
      },
      sfxCues: [
        { at: 0.90, type: 'shovel_hit', volume: 0.85 },
        { at: 1.02, type: 'pop', volume: 0.65 },
      ],
      captions: [
        { start: 0.0, end: 1.0, text: 'He dug' },
        { start: 1.0, end: 2.1, text: 'a tunnel' },
        { start: 2.1, end: 3.5, text: 'under his cell.' },
      ],
      onUpdate({ localTime, audioState }) {
        prisoner1.applyPose('dig', localTime, audioState);
        const holePop = localTime < 0.95 ? 0.01 : EASINGS.overshoot(Math.min(1, (localTime - 0.95) / 0.35));
        holeMesh.scale.set(holePop, 1, holePop);
        holeLight.intensity = 1.2 + holePop * 3.8;
        prisoner1.setExpression(localTime > 1.3 ? 'happy' : 'smug');
      },
      group: shot1Group,
    },
    {
      id: 'shot_2_cutaway',
      label: 'Shot 2 • Ant-Farm Cutaway',
      startSec: 3.5,
      endSec: 7.5,
      biome: 'urban_day',
      fadeInSec: 0.25,
      crossDissolveSec: 0.0,
      camera: {
        fovStart: 27,
        fovEnd: 25,
        posFrom: [-1.4, -0.9, 9.2],
        posTo: [0.4, -0.3, 13.8],
        lookAtFrom: [-1.2, -1.2, -0.6],
        lookAtTo: [0.3, -0.5, -0.6],
        easing: 'smooth',
      },
      sfxCues: [
        { at: 0.06, type: 'whoosh', volume: 0.65 },
      ],
      captions: [
        { start: 0.0, end: 1.1, text: 'Yet it' },
        { start: 1.1, end: 2.2, text: "didn't lead" },
        { start: 2.2, end: 4.0, text: 'to freedom.' },
      ],
      onUpdate({ localTime, progress, audioState }) {
        crawler.applyPose('crawl', localTime, audioState);
        crawler.root.position.x = THREE.MathUtils.lerp(-2.2, 2.1, progress);
        streetGuard.applyPose('walk', localTime, null);
        streetGuard.root.position.x = THREE.MathUtils.lerp(-1.4, 1.4, progress);
        cutaway.vaultWheel.rotation.z = localTime * 0.9;
      },
      group: shot2Group,
    },
    {
      id: 'shot_3_xray',
      label: 'Shot 3 • Layar X-Ray Diegetik',
      startSec: 7.5,
      endSec: 11.0,
      biome: 'institutional',
      crossDissolveSec: 0.35,
      camera: {
        fovStart: 39,
        fovEnd: 35,
        posFrom: [-0.3, 1.65, 4.1],
        posTo: [0.15, 1.55, 3.25],
        lookAtFrom: [0.05, 1.35, -0.5],
        lookAtTo: [0.22, 1.42, -0.6],
        easing: 'smooth',
      },
      sfxCues: [
        { at: 0.25, type: 'beep', volume: 0.55 },
        { at: 1.80, type: 'pop', volume: 0.55 },
      ],
      captions: [
        { start: 0.0, end: 1.1, text: 'You see,' },
        { start: 1.1, end: 2.2, text: 'the guards' },
        { start: 2.2, end: 3.5, text: 'were in on it.' },
      ],
      onUpdate({ localTime, audioState }) {
        xrayScreen.update(localTime);
        deepGuard.applyPose('hold_prop', localTime, audioState);
        deepGuard.setExpression(localTime > 1.8 ? 'wink' : 'smug');
      },
      group: shot3Group,
    },
    {
      id: 'shot_4_puddle',
      label: 'Shot 4 • Lumpur & Pohon Baja',
      startSec: 11.0,
      endSec: 14.5,
      biome: 'battlefield',
      fadeInSec: 0.25,
      camera: {
        fovStart: 40,
        fovEnd: 34,
        posFrom: [-1.4, 1.8, 4.5],
        posTo: [0.4, 1.55, 3.55],
        lookAtFrom: [0.0, 1.15, -0.3],
        lookAtTo: [0.35, 1.25, -0.6],
        easing: 'smooth',
      },
      sfxCues: [
        { at: 0.82, type: 'metallic_clank', volume: 0.72 },
        { at: 1.40, type: 'pop', volume: 0.55 },
      ],
      captions: [
        { start: 0.0, end: 1.1, text: 'Even the' },
        { start: 1.1, end: 2.2, text: 'fake tree' },
        { start: 2.2, end: 3.5, text: 'was armor.' },
      ],
      onUpdate({ localTime, audioState }) {
        scout.applyPose(localTime > 1.4 ? 'shocked' : 'hold_prop', localTime, audioState);
        // Exploded-view cutaway: bark shells split open smoothly
        const splitT = Math.max(0, Math.min(1, (localTime - 0.8) / 1.1));
        const offset = EASINGS.overshoot(splitT) * 0.42;
        barkLeft.position.x = -offset;
        barkRight.position.x = offset;
      },
      group: shot4Group,
    },
  ];

  // Hide all except first initially
  for (let i = 0; i < shots.length; i++) {
    shots[i].group.visible = i === 0;
  }

  return {
    root: episodeRoot,
    shots,
  };
}
