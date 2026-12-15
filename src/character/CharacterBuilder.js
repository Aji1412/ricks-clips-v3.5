/**
 * CharacterBuilder.js
 * True 3D stylized capsule/ellipsoid character with inverted-hull outline,
 * cream & brown skin palette switcher, stepped FaceAtlas, NoodleLimbs, hats, and props.
 */

import * as THREE from 'three';
import { getSkinToken, INK_COLOR, LIMB_CHARCOAL_COLOR } from './SkinPalette.js';
import { FaceAtlas } from './FaceAtlas.js';
import { NoodleLimb } from './NoodleLimb.js';

export class StylizedCharacter {
  constructor(options = {}) {
    this.root = new THREE.Group();
    this.root.name = options.name || 'StylizedCharacter';

    this.skinKey = options.skin || 'cream_warm';
    this.outfitHex = options.outfitColor ?? 0xe67e22; // Prison orange default
    this.limbColorMode = options.limbColorMode || 'charcoal'; // 'charcoal' | 'skin'
    this.expression = options.expression || 'neutral';
    this.stepFps = options.stepFps ?? 10;

    this.outlineMat = new THREE.MeshBasicMaterial({
      color: INK_COLOR,
      side: THREE.BackSide,
    });

    const skinToken = getSkinToken(this.skinKey);
    this.skinMat = new THREE.MeshStandardMaterial({
      color: skinToken.base,
      roughness: 0.88,
      metalness: 0.0,
    });

    this.outfitMat = new THREE.MeshStandardMaterial({
      color: this.outfitHex,
      roughness: 0.84,
      metalness: 0.02,
    });

    // --- Torso Pivot (hip level at Y = 0.62) ---
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.62, 0);
    this.root.add(this.torsoGroup);

    const torsoGeo = new THREE.CapsuleGeometry(0.24, 0.42, 10, 20);
    this.torsoMesh = new THREE.Mesh(torsoGeo, this.outfitMat);
    this.torsoMesh.scale.set(1.0, 1.0, 0.72); // Slightly flattened 3D capsule
    this.torsoMesh.position.set(0, 0.34, 0);
    this.torsoMesh.castShadow = true;
    this.torsoMesh.receiveShadow = true;
    this.torsoGroup.add(this.torsoMesh);

    this.torsoOutline = new THREE.Mesh(torsoGeo, this.outlineMat);
    this.torsoOutline.scale.set(1.06, 1.04, 0.78);
    this.torsoOutline.position.copy(this.torsoMesh.position);
    this.torsoGroup.add(this.torsoOutline);

    // Subtle outfit collar / pocket accent
    const collarGeo = new THREE.TorusGeometry(0.145, 0.022, 8, 20);
    this.collarMesh = new THREE.Mesh(
      collarGeo,
      new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.9 })
    );
    this.collarMesh.rotation.x = Math.PI * 0.5;
    this.collarMesh.position.set(0, 0.66, 0);
    this.collarMesh.scale.set(1.0, 0.74, 1.0);
    this.torsoGroup.add(this.collarMesh);

    // --- Head Group (neck pivot at Y = 0.74 inside torsoGroup) ---
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.74, 0);
    this.torsoGroup.add(this.headGroup);

    const headGeo = new THREE.SphereGeometry(0.31, 24, 20);
    this.headMesh = new THREE.Mesh(headGeo, this.skinMat);
    this.headMesh.position.set(0, 0.28, 0);
    this.headMesh.scale.set(1.0, 0.98, 0.86);
    this.headMesh.castShadow = true;
    this.headMesh.receiveShadow = true;
    this.headGroup.add(this.headMesh);

    this.headOutline = new THREE.Mesh(headGeo, this.outlineMat);
    this.headOutline.position.copy(this.headMesh.position);
    this.headOutline.scale.set(1.055, 1.035, 0.915);
    this.headGroup.add(this.headOutline);

    // Curved front face decal patch (hugs ellipsoid smoothly with zero z-fighting)
    this.faceAtlas = new FaceAtlas(512);
    const facePatchGeo = new THREE.SphereGeometry(
      0.316,
      20,
      16,
      Math.PI * 0.25,
      Math.PI * 0.5,
      Math.PI * 0.22,
      Math.PI * 0.56
    );
    const faceMat = new THREE.MeshBasicMaterial({
      map: this.faceAtlas.texture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.faceMesh = new THREE.Mesh(facePatchGeo, faceMat);
    this.faceMesh.position.copy(this.headMesh.position);
    this.faceMesh.scale.set(1.0, 0.98, 0.875);
    // SphereGeometry phi=0 is +X, phi=PI/2 is +Z; center of [0.25PI..0.75PI] is +Z!
    this.headGroup.add(this.faceMesh);

    // Hat / Mask slot
    this.hatGroup = new THREE.Group();
    this.hatGroup.position.set(0, 0.28, 0);
    this.headGroup.add(this.hatGroup);

    // --- Noodle Limbs ---
    const limbColor = this.limbColorMode === 'skin' ? skinToken.base : LIMB_CHARCOAL_COLOR;
    const limbOutline = this.limbColorMode === 'skin';

    this.leftArm = new NoodleLimb({
      name: 'LeftArm',
      color: limbColor,
      useOutline: limbOutline,
      p0: new THREE.Vector3(-0.22, 0.54, 0),
      p2: new THREE.Vector3(-0.36, 0.14, 0.08),
      poleOffset: new THREE.Vector3(-0.14, 0.02, 0.04),
    });
    this.torsoGroup.add(this.leftArm.group);

    this.rightArm = new NoodleLimb({
      name: 'RightArm',
      color: limbColor,
      useOutline: limbOutline,
      p0: new THREE.Vector3(0.22, 0.54, 0),
      p2: new THREE.Vector3(0.36, 0.14, 0.08),
      poleOffset: new THREE.Vector3(0.14, 0.02, 0.04),
    });
    this.torsoGroup.add(this.rightArm.group);

    this.leftLeg = new NoodleLimb({
      name: 'LeftLeg',
      color: limbColor,
      useOutline: limbOutline,
      radius: 0.046,
      p0: new THREE.Vector3(-0.11, 0.62, 0),
      p2: new THREE.Vector3(-0.14, 0.04, 0),
      poleOffset: new THREE.Vector3(-0.04, 0.0, 0.08),
    });
    this.root.add(this.leftLeg.group);

    this.rightLeg = new NoodleLimb({
      name: 'RightLeg',
      color: limbColor,
      useOutline: limbOutline,
      radius: 0.046,
      p0: new THREE.Vector3(0.11, 0.62, 0),
      p2: new THREE.Vector3(0.14, 0.04, 0),
      poleOffset: new THREE.Vector3(0.04, 0.0, 0.08),
    });
    this.root.add(this.rightLeg.group);

    this.currentHat = 'none';
    this.currentProps = { left: 'none', right: 'none' };
    this.currentPose = 'idle';

    // Apply initial config
    this.setSkin(this.skinKey);
    this.setExpression(this.expression);
    if (options.hat) this.setHat(options.hat);
    if (options.rightProp) this.setProp('right', options.rightProp);
    if (options.leftProp) this.setProp('left', options.leftProp);
  }

  setSkin(skinKey) {
    this.skinKey = skinKey;
    const token = getSkinToken(skinKey);
    this.skinMat.color.setHex(token.base);
    this._syncLimbColors();
    this.faceAtlas.draw(this.expression, token.requireWhiteSclera, false);
  }

  setOutfitColor(hex) {
    this.outfitHex = hex;
    this.outfitMat.color.setHex(hex);
  }

  setLimbColorMode(mode) {
    this.limbColorMode = mode;
    this._syncLimbColors();
  }

  _syncLimbColors() {
    const token = getSkinToken(this.skinKey);
    const useSkin = this.limbColorMode === 'skin';
    const color = useSkin ? token.base : LIMB_CHARCOAL_COLOR;
    for (const limb of [this.leftArm, this.rightArm, this.leftLeg, this.rightLeg]) {
      limb.setStyle({ color, useOutline: useSkin });
      limb.rebuild(true);
    }
  }

  setExpression(expr, blinking = false) {
    this.expression = expr;
    const token = getSkinToken(this.skinKey);
    this.faceAtlas.draw(expr, token.requireWhiteSclera, blinking);
  }

  setHat(hatType = 'none') {
    this.currentHat = hatType;
    while (this.hatGroup.children.length > 0) {
      const c = this.hatGroup.children.pop();
      c.traverse((n) => {
        if (n.geometry) n.geometry.dispose();
      });
    }
    if (hatType === 'none') return;

    const addWithOutline = (mesh, scalePad = 1.07) => {
      mesh.castShadow = true;
      this.hatGroup.add(mesh);
      const out = new THREE.Mesh(mesh.geometry, this.outlineMat);
      out.position.copy(mesh.position);
      out.rotation.copy(mesh.rotation);
      out.scale.copy(mesh.scale).multiplyScalar(scalePad);
      this.hatGroup.add(out);
    };

    if (hatType === 'beanie') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.325, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: 0x303846, roughness: 0.92 })
      );
      cap.position.set(0, 0.03, 0);
      cap.scale.set(1.0, 0.95, 0.88);
      addWithOutline(cap, 1.05);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.305, 0.045, 8, 22),
        new THREE.MeshStandardMaterial({ color: 0x252b36, roughness: 0.95 })
      );
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(0, 0.04, 0);
      rim.scale.set(1.0, 0.88, 1.0);
      addWithOutline(rim, 1.06);
    } else if (hatType === 'guard_cap') {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.31, 0.28, 0.16, 18),
        new THREE.MeshStandardMaterial({ color: 0x1e2d45, roughness: 0.8 })
      );
      crown.position.set(0, 0.25, 0);
      crown.scale.set(1.0, 1.0, 0.88);
      addWithOutline(crown, 1.06);

      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.035, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.35 })
      );
      visor.position.set(0, 0.18, 0.24);
      visor.rotation.x = 0.18;
      addWithOutline(visor, 1.08);

      const badge = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.055, 0),
        new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 0.8, roughness: 0.2 })
      );
      badge.position.set(0, 0.25, 0.26);
      badge.scale.set(1, 1, 0.3);
      this.hatGroup.add(badge);
    } else if (hatType === 'helmet') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.345, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: 0x6b6f47, roughness: 0.72, metalness: 0.18 })
      );
      dome.position.set(0, 0.05, 0);
      dome.scale.set(1.02, 0.92, 0.92);
      addWithOutline(dome, 1.05);

      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.41, 0.43, 0.035, 22),
        new THREE.MeshStandardMaterial({ color: 0x5c603d, roughness: 0.75, metalness: 0.18 })
      );
      brim.position.set(0, 0.07, 0);
      brim.scale.set(1.0, 1.0, 0.92);
      addWithOutline(brim, 1.04);
    } else if (hatType === 'robber_mask') {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.318, 0.318, 0.14, 22, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x16171d, roughness: 0.95, side: THREE.DoubleSide })
      );
      band.position.set(0, 0.03, 0);
      band.scale.set(1.01, 1.0, 0.88);
      this.hatGroup.add(band);
    }
  }

  setProp(hand = 'right', propType = 'none') {
    this.currentProps[hand] = propType;
    const limb = hand === 'left' ? this.leftArm : this.rightArm;
    const socket = limb.propSocket;

    while (socket.children.length > 0) {
      const c = socket.children.pop();
      c.traverse((n) => {
        if (n.geometry) n.geometry.dispose();
      });
    }
    if (propType === 'none') return;

    const propGroup = new THREE.Group();

    if (propType === 'shovel') {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.05, 10),
        new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.85 })
      );
      handle.position.set(0, -0.25, 0);
      handle.castShadow = true;
      propGroup.add(handle);

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.30, 0.035),
        new THREE.MeshStandardMaterial({ color: 0x9aa4b0, metalness: 0.72, roughness: 0.3 })
      );
      blade.position.set(0, -0.82, 0);
      blade.castShadow = true;
      propGroup.add(blade);
      propGroup.rotation.z = -0.35;
    } else if (propType === 'money_bag') {
      const sack = new THREE.Mesh(
        new THREE.SphereGeometry(0.23, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xd9c29c, roughness: 0.92 })
      );
      sack.scale.set(1.0, 1.15, 0.85);
      sack.position.set(0, -0.24, 0);
      sack.castShadow = true;
      propGroup.add(sack);

      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.02, 8, 14),
        new THREE.MeshStandardMaterial({ color: 0x7d4c27, roughness: 0.9 })
      );
      tie.rotation.x = Math.PI * 0.5;
      tie.position.set(0, -0.02, 0);
      propGroup.add(tie);
    } else if (propType === 'lunchbox') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.22, 0.16),
        new THREE.MeshStandardMaterial({ color: 0xf4a9b8, roughness: 0.45, metalness: 0.1 })
      );
      box.position.set(0, -0.17, 0);
      box.castShadow = true;
      propGroup.add(box);

      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.06, 0.014, 8, 12, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
      );
      handle.position.set(0, -0.06, 0);
      propGroup.add(handle);
    } else if (propType === 'mug') {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.068, 0.14, 14),
        new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.3 })
      );
      cup.position.set(0, -0.05, 0.04);
      cup.castShadow = true;
      propGroup.add(cup);
    } else if (propType === 'flashlight') {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.03, 0.26, 12),
        new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.5, metalness: 0.4 })
      );
      body.rotation.x = Math.PI * 0.5;
      body.position.set(0, 0, 0.12);
      propGroup.add(body);

      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.036, 12),
        new THREE.MeshStandardMaterial({
          color: 0xfff5c0,
          emissive: 0xffe484,
          emissiveIntensity: 2.2,
        })
      );
      lens.position.set(0, 0, 0.252);
      propGroup.add(lens);
    }

    socket.add(propGroup);
  }

  /**
   * Deterministic pose evaluator. Given poseName + timeSec, computes
   * torso tilt, squash/stretch, head bob, and 3-pt NoodleLimb targets.
   */
  applyPose(poseName = 'idle', timeSec = 0, audioState = null) {
    this.currentPose = poseName;

    // Stepped comedic clock for subtle snappy beats (8-10 fps)
    const steppedT = Math.floor(timeSec * this.stepFps) / this.stepFps;
    const bob = Math.sin(timeSec * 3.2) * 0.025;

    // Reset base transforms
    this.torsoGroup.position.set(0, 0.62 + bob, 0);
    this.torsoGroup.rotation.set(0, 0, 0);
    this.torsoGroup.scale.set(1, 1, 1);
    this.headGroup.rotation.set(0, 0, 0);

    const lShoulder = new THREE.Vector3(-0.22, 0.54, 0);
    const rShoulder = new THREE.Vector3(0.22, 0.54, 0);
    const lHip = new THREE.Vector3(-0.11, 0.62 + bob, 0);
    const rHip = new THREE.Vector3(0.11, 0.62 + bob, 0);

    let lHand = new THREE.Vector3(-0.36, 0.14, 0.08);
    let rHand = new THREE.Vector3(0.36, 0.14, 0.08);
    let lArmPole = new THREE.Vector3(-0.14, 0.02, 0.04);
    let rArmPole = new THREE.Vector3(0.14, 0.02, 0.04);
    let lFoot = new THREE.Vector3(-0.14, 0.04, 0);
    let rFoot = new THREE.Vector3(0.14, 0.04, 0);
    let lArmBend = 'C';
    let rArmBend = 'C';

    if (poseName === 'dig') {
      const swing = Math.sin(timeSec * 7.0);
      this.torsoGroup.rotation.x = 0.25 + swing * 0.16;
      this.headGroup.rotation.x = -0.15;
      lHand.set(0.08, 0.24 - swing * 0.14, 0.36);
      rHand.set(0.26, 0.14 - swing * 0.18, 0.42);
      lArmPole.set(-0.18, 0.12, 0.12);
      rArmPole.set(0.22, 0.08, 0.10);
      lArmBend = 'V';
      rArmBend = 'V';
      lFoot.set(-0.18, 0.04, -0.06);
      rFoot.set(0.18, 0.04, 0.10);
    } else if (poseName === 'crawl') {
      const cycle = Math.sin(timeSec * 6.5);
      this.torsoGroup.position.set(0, 0.32, 0);
      this.torsoGroup.rotation.x = 1.25;
      this.headGroup.rotation.x = -0.95;
      lHand.set(-0.22, 0.48 + cycle * 0.16, 0.34);
      rHand.set(0.22, 0.48 - cycle * 0.16, 0.34);
      lFoot.set(-0.16, 0.08, -0.35 - cycle * 0.16);
      rFoot.set(0.16, 0.08, -0.35 + cycle * 0.16);
      lHip.set(-0.11, 0.34, -0.14);
      rHip.set(0.11, 0.34, -0.14);
    } else if (poseName === 'celebrate') {
      const hop = Math.abs(Math.sin(timeSec * 5.2)) * 0.14;
      this.torsoGroup.position.y = 0.62 + hop;
      this.torsoGroup.scale.set(1 - hop * 0.2, 1 + hop * 0.25, 1);
      lHand.set(-0.46, 0.96 + Math.sin(steppedT * 9) * 0.08, 0.12);
      rHand.set(0.46, 0.96 - Math.sin(steppedT * 9) * 0.08, 0.12);
      lArmPole.set(-0.22, -0.04, 0.08);
      rArmPole.set(0.22, -0.04, 0.08);
      lArmBend = 'V';
      rArmBend = 'V';
      lHip.y = 0.62 + hop;
      rHip.y = 0.62 + hop;
      lFoot.y = 0.04 + hop * 0.7;
      rFoot.y = 0.04 + hop * 0.7;
    } else if (poseName === 'shocked') {
      const jitter = Math.sin(steppedT * 28) * 0.03;
      this.torsoGroup.rotation.z = jitter;
      this.headGroup.rotation.z = -jitter * 1.4;
      lHand.set(-0.24, 0.88, 0.24);
      rHand.set(0.24, 0.88, 0.24);
      lArmPole.set(-0.34, -0.02, 0.06);
      rArmPole.set(0.34, -0.02, 0.06);
      lArmBend = 'V';
      rArmBend = 'V';
    } else if (poseName === 'walk') {
      const s = Math.sin(timeSec * 7.2);
      const c = Math.abs(Math.cos(timeSec * 7.2)) * 0.05;
      this.torsoGroup.position.y = 0.62 + c;
      this.torsoGroup.rotation.z = s * 0.06;
      lHand.set(-0.32, 0.18, s * 0.26);
      rHand.set(0.32, 0.18, -s * 0.26);
      lFoot.set(-0.13, Math.max(0.04, -s * 0.12 + 0.04), -s * 0.26);
      rFoot.set(0.13, Math.max(0.04, s * 0.12 + 0.04), s * 0.26);
    } else if (poseName === 'hold_prop') {
      this.torsoGroup.rotation.y = -0.08;
      lHand.set(-0.34, 0.16, 0.08);
      rHand.set(0.34, 0.42, 0.34);
      rArmPole.set(0.22, -0.08, 0.10);
      rArmBend = 'V';
    } else {
      // idle
      this.headGroup.rotation.z = Math.sin(timeSec * 1.8) * 0.04;
      lHand.set(-0.36, 0.14 + bob * 0.5, 0.08);
      rHand.set(0.36, 0.14 + bob * 0.5, 0.08);
    }

    this.leftArm.setPoints(lShoulder, lHand, lArmPole, lArmBend);
    this.rightArm.setPoints(rShoulder, rHand, rArmPole, rArmBend);
    this.leftLeg.setPoints(lHip, lFoot, new THREE.Vector3(-0.04, 0, 0.08), 'C');
    this.rightLeg.setPoints(rHip, rFoot, new THREE.Vector3(0.04, 0, 0.08), 'C');

    // Audio & TTS Beat Sync modulation (stepped talking mouth + syllable head bob + subtle beat squash)
    let mouthLevel = 0;
    if (audioState) {
      const speech = audioState.speechLevel || 0;
      mouthLevel = audioState.mouthLevel || 0;
      if (speech > 0.12) {
        this.headGroup.rotation.x += Math.sin(timeSec * 22) * speech * 0.065;
        this.torsoGroup.scale.y *= 1 + speech * 0.028;
        this.torsoGroup.scale.x *= 1 - speech * 0.014;
      }
      if (audioState.beatState && audioState.beatCameraPulse > 0.01) {
        const b = audioState.beatState.downbeatPulse * audioState.beatCameraPulse * 0.045;
        this.torsoGroup.position.y += b * 0.6;
        this.torsoGroup.scale.y *= 1 + b;
        this.torsoGroup.scale.x *= 1 - b * 0.5;
      }
    }

    // Periodic blink every ~3.4s for 0.12s (deterministic!)
    const blinkCycle = timeSec % 3.4;
    const isBlinking = blinkCycle > 3.26 && this.expression !== 'shocked' && this.expression !== 'wink';
    const token = getSkinToken(this.skinKey);
    this.faceAtlas.draw(this.expression, token.requireWhiteSclera, isBlinking, mouthLevel);
  }

  setRightArmManual(x, y, z) {
    this.rightArm.setPoints(
      new THREE.Vector3(0.22, 0.54, 0),
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(0.24, -0.06, 0.1),
      'V'
    );
  }

  dispose() {
    this.faceAtlas.dispose();
    this.leftArm.dispose();
    this.rightArm.dispose();
    this.leftLeg.dispose();
    this.rightLeg.dispose();
    this.skinMat.dispose();
    this.outfitMat.dispose();
    this.outlineMat.dispose();
  }
}
