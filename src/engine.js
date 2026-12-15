/**
 * engine.js (v1.3)
 * DioramaEngine — High-level entry point combining RendererSetup, StageLighting,
 * CameraRig, TimelineDirector, CaptionOverlay, AudioBeatSync, TranscriptSync,
 * Data-Driven JSON Episode Compiler (hot-reloadable), Character Sandbox, and Audio-Baked Exporter.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RendererSetup } from './core/RendererSetup.js';
import { StageLighting } from './core/StageLighting.js';
import { CameraRig } from './core/CameraRig.js';
import { CaptionOverlay } from './core/CaptionOverlay.js';
import { TimelineDirector } from './core/TimelineDirector.js';
import { FrameExporter } from './core/FrameExporter.js';
import { AudioBeatSync } from './audio/AudioBeatSync.js';
import { StylizedCharacter } from './character/CharacterBuilder.js';
import { compileEpisodeFromJson } from './scenes/EpisodeJsonCompiler.js';
import { EPISODE_TEMPLATES } from './scenes/EpisodeTemplates.js';

export class DioramaEngine {
  constructor({ canvas, captionEl, dissolveEl, width = 540, height = 960 }) {
    this.canvas = canvas;
    this.mode = 'episode'; // 'episode' | 'sandbox'
    this.isPlaying = true;
    this.loop = true;
    this.fps = 30;
    this.lastFrameTimestamp = 0;

    this.scene = new THREE.Scene();
    this.rendererSetup = new RendererSetup(canvas, width, height);
    this.lighting = new StageLighting(this.scene, this.rendererSetup.renderer);
    this.cameraRig = new CameraRig(width / height);
    this.rendererSetup.initPostProcessing(this.scene, this.cameraRig.camera);

    this.audioSync = new AudioBeatSync();
    this.captionOverlay = new CaptionOverlay(captionEl);
    this.director = new TimelineDirector({
      lighting: this.lighting,
      cameraRig: this.cameraRig,
      captionOverlay: this.captionOverlay,
      audioSync: this.audioSync,
      dissolveEl,
    });
    this.exporter = new FrameExporter(this);

    this.episode = null;
    this.currentEpisodeJson = null;

    // Load Default JSON Episode Template
    this.loadEpisodeFromJson(EPISODE_TEMPLATES.ep01_prison_heist);

    // Build Character Sandbox Group
    this._initSandbox();

    // OrbitControls for Sandbox Mode
    this.orbit = new OrbitControls(this.cameraRig.camera, canvas);
    this.orbit.enableDamping = true;
    this.orbit.enabled = false;
    this.orbit.target.set(0, 1.0, 0);

    this.sandboxTime = 0;
    this.sandboxManualArm = false;
    this.sandboxArmTarget = { x: 0.42, y: 0.46, z: 0.28 };
    this.sandboxPose = 'idle';
    this.sandboxTalkDemo = true;

    this.onTick = null;
    this.onEpisodeLoaded = null;
    this._rafId = null;
  }

  /**
   * Hot-reloads a completely new 3D Episode purely from a JSON object (zero JS code needed).
   */
  loadEpisodeFromJson(jsonData) {
    if (this.episode && typeof this.episode.dispose === 'function') {
      this.episode.dispose();
    }
    this.audioSync.syncPlayback(0, false);

    const compiled = compileEpisodeFromJson(jsonData, this.scene);
    this.episode = compiled;
    this.currentEpisodeJson = compiled.spec;

    if (compiled.bpm) {
      this.audioSync.bpm = compiled.bpm;
    }

    this.director.setGlobalCaptions(null);
    this.director.loadEpisode(compiled);

    if (this.mode === 'sandbox') {
      this.episode.root.visible = false;
    } else {
      this.director.evaluateAt(0, { isPlaying: false });
      this.renderCurrentFrame();
    }

    if (typeof this.onEpisodeLoaded === 'function') {
      this.onEpisodeLoaded(compiled);
    }
    return compiled;
  }

  _initSandbox() {
    this.sandboxGroup = new THREE.Group();
    this.sandboxGroup.name = 'CharacterSandbox';
    this.sandboxGroup.visible = false;
    this.scene.add(this.sandboxGroup);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.8, 0.16, 36),
      new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.85 })
    );
    floor.position.y = -0.08;
    floor.receiveShadow = true;
    this.sandboxGroup.add(floor);

    const grid = new THREE.GridHelper(6, 12, 0x56ccf2, 0x263242);
    grid.position.y = 0.01;
    this.sandboxGroup.add(grid);

    this.sandboxChar = new StylizedCharacter({
      name: 'SandboxHero',
      skin: 'cream_warm',
      outfitColor: 0xe67e22,
      hat: 'beanie',
      rightProp: 'shovel',
      expression: 'smug',
    });
    this.sandboxGroup.add(this.sandboxChar.root);
  }

  unlockAudio() {
    this.audioSync.ensureContext();
  }

  setMode(nextMode) {
    this.mode = nextMode;
    const isSandbox = nextMode === 'sandbox';

    if (this.episode) this.episode.root.visible = !isSandbox;
    this.sandboxGroup.visible = isSandbox;
    this.orbit.enabled = isSandbox;

    if (isSandbox) {
      this.audioSync.syncPlayback(this.director.currentTime, false);
      this.cameraRig.camera.fov = 38;
      this.cameraRig.camera.updateProjectionMatrix();
      this.cameraRig.camera.position.set(0.2, 1.55, 4.1);
      this.orbit.target.set(0, 0.95, 0);
      this.orbit.update();
      this.captionOverlay.setText('Sandbox 360°', 1.0);
    } else {
      this.director.activeShotId = null;
      this.director.evaluateAt(this.director.currentTime, { isPlaying: this.isPlaying });
    }
  }

  play() {
    this.unlockAudio();
    this.isPlaying = true;
  }

  pause() {
    this.isPlaying = false;
    this.audioSync.syncPlayback(this.director.currentTime, false);
  }

  seek(timeSec) {
    this.director.evaluateAt(timeSec, { isPlaying: false });
    this.renderCurrentFrame();
  }

  renderCurrentFrame() {
    this.rendererSetup.render(this.scene, this.cameraRig.camera);
  }

  startLoop() {
    const loopFn = (nowMs) => {
      this._rafId = requestAnimationFrame(loopFn);
      if (!this.lastFrameTimestamp) this.lastFrameTimestamp = nowMs;
      const dt = Math.min(0.05, (nowMs - this.lastFrameTimestamp) / 1000);
      this.lastFrameTimestamp = nowMs;

      if (this.mode === 'episode') {
        if (this.isPlaying && !this.exporter.isExporting) {
          let nextT = this.director.currentTime + dt;
          if (nextT >= this.director.duration) {
            nextT = this.loop ? nextT % this.director.duration : this.director.duration;
          }
          const info = this.director.evaluateAt(nextT, { isPlaying: true });
          if (this.onTick && info) this.onTick(info);
        }
      } else {
        this.sandboxTime += dt;
        const fakeCap = this.sandboxTalkDemo
          ? { start: 0, end: 9999, text: 'Talking beat sync test one two three' }
          : null;
        const audioState = this.audioSync.evaluateAt(this.sandboxTime, fakeCap);
        this.sandboxChar.applyPose(this.sandboxPose, this.sandboxTime, audioState);
        if (this.sandboxManualArm) {
          this.sandboxChar.setRightArmManual(
            this.sandboxArmTarget.x,
            this.sandboxArmTarget.y,
            this.sandboxArmTarget.z
          );
        }
        this.orbit.update();
      }

      this.renderCurrentFrame();
    };
    this._rafId = requestAnimationFrame(loopFn);
  }

  stopLoop() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
  }
}

export * from './character/SkinPalette.js';
export * from './character/FaceAtlas.js';
export * from './character/NoodleLimb.js';
export * from './character/CharacterBuilder.js';
export * from './core/StageLighting.js';
export * from './audio/AudioBeatSync.js';
export * from './audio/TranscriptSync.js';
export * from './audio/ProceduralSFX.js';
export * from './environment/CutawayBuilder.js';
export * from './environment/DiegeticScreen.js';
export * from './environment/PuddleTerrain.js';
export * from './environment/SightGagSign.js';
export * from './scenes/SetLibrary.js';
export * from './scenes/EpisodeJsonCompiler.js';
export * from './scenes/EpisodeTemplates.js';
