/**
 * RendererSetup.js
 * Three.js WebGL2 pipeline calibrated to the Style Bible:
 * ACESFilmicToneMapping, SRGBColorSpace, 2048 PCFSoftShadowMap,
 * and selective UnrealBloomPass (threshold 0.88).
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export class RendererSetup {
  constructor(canvas, width = 540, height = 960) {
    this.width = width;
    this.height = height;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Needed for deterministic PNG & WebM export
    });

    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.useBloom = true;
  }

  initPostProcessing(scene, camera) {
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.42, // strength
      0.35, // radius
      0.88  // high threshold: only emissives & specular glints bloom
    );
    this.composer.addPass(this.bloomPass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  setSceneAndCamera(scene, camera) {
    if (!this.composer) {
      this.initPostProcessing(scene, camera);
    } else {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
    }
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
  }

  render(scene, camera) {
    if (this.useBloom && this.composer) {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
      this.composer.render();
    } else {
      this.renderer.render(scene, camera);
    }
  }

  dispose() {
    this.renderer.dispose();
  }
}
