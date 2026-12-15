/**
 * StageLighting.js
 * Implements the 4 reference biome lighting presets (institutional, scifi, urban_day, battlefield)
 * with warm-vs-cool contrast, 2048 shadow frustum, FogExp2, and PMREM environment reflections.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const BIOME_PRESETS = {
  institutional: {
    label: 'Prison / Bank Heist',
    bg: 0x2c3e50,
    fogColor: 0x22303f,
    fogDensity: 0.018,
    hemiSky: 0x7ea6cf,
    hemiGround: 0x5c3c24,
    hemiIntensity: 0.85,
    keyColor: 0xfff1d6,
    keyIntensity: 2.3,
    keyPos: [6, 10, 7],
    rimColor: 0xff9f1c,
    rimIntensity: 1.4,
    rimPos: [-5, 4, -4],
  },
  scifi: {
    label: 'Sci-Fi Spacecraft',
    bg: 0x0b1026,
    fogColor: 0x090d20,
    fogDensity: 0.012,
    hemiSky: 0x56ccf2,
    hemiGround: 0x1a1f36,
    hemiIntensity: 0.75,
    keyColor: 0xe6f6ff,
    keyIntensity: 2.1,
    keyPos: [5, 9, 8],
    rimColor: 0xff7a1a,
    rimIntensity: 1.8,
    rimPos: [-6, 3, -3],
  },
  urban_day: {
    label: 'Urban Daylight',
    bg: 0x63a4e8,
    fogColor: 0x8ec0f0,
    fogDensity: 0.014,
    hemiSky: 0xd9ecff,
    hemiGround: 0x6b6054,
    hemiIntensity: 1.05,
    keyColor: 0xfff8e6,
    keyIntensity: 2.6,
    keyPos: [8, 12, 6],
    rimColor: 0xffffff,
    rimIntensity: 0.9,
    rimPos: [-6, 5, -5],
  },
  battlefield: {
    label: 'WWI Mud Battlefield',
    bg: 0x44628a,
    fogColor: 0x5b6d7d,
    fogDensity: 0.028,
    hemiSky: 0x9fb8d4,
    hemiGround: 0x4a3426,
    hemiIntensity: 0.85,
    keyColor: 0xffe0b2,
    keyIntensity: 2.0,
    keyPos: [7, 9, 5],
    rimColor: 0xffb703,
    rimIntensity: 1.7,
    rimPos: [-5, 3, -3],
  },
};

export class StageLighting {
  constructor(scene, renderer) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'StageLightingRig';
    scene.add(this.group);

    // PMREM procedural environment for realistic reflections on wet mud, glass, chrome
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0x7ea6cf, 0x5c3c24, 0.85);
    this.group.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 2.3);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    const d = 10;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 35;
    this.group.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xff9f1c, 1.4);
    this.group.add(this.rimLight);

    this.currentBiome = null;
    this.applyBiome('institutional');
  }

  applyBiome(biomeKey = 'institutional') {
    const p = BIOME_PRESETS[biomeKey] || BIOME_PRESETS.institutional;
    this.currentBiome = biomeKey;

    this.scene.background = new THREE.Color(p.bg);
    this.scene.fog = new THREE.FogExp2(p.fogColor, p.fogDensity);

    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;

    this.keyLight.color.setHex(p.keyColor);
    this.keyLight.intensity = p.keyIntensity;
    this.keyLight.position.set(...p.keyPos);

    this.rimLight.color.setHex(p.rimColor);
    this.rimLight.intensity = p.rimIntensity;
    this.rimLight.position.set(...p.rimPos);
  }

  dispose() {
    if (this.envRT) this.envRT.dispose();
  }
}
