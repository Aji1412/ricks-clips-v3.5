import * as THREE from 'three';
import { STYLE_BIBLE } from '../style-bible.js';
import { ExpressionStateMachine } from './ExpressionStateMachine.js';

/**
 * CharacterRig25D (v3.5 Hi-DPI Supersampled)
 * Modular 2.5D layered billboard character rig:
 * - Zero heavy runtime SVG meshes
 * - 2x supersampled Hi-DPI CanvasTextures + max anisotropy for razor-sharp ink lines
 * - Strict 1:3.2 head-to-height ratio, zero neck, pill torso (~90% head width)
 * - Golden-hour rim-light crescent & 3-band volumetric skin/costume shading
 * - UV-offset Texture Atlas for rubber-hose spline arms (pivots embedded inside torso)
 * - Light-responsive 512x512 CanvasTexture dynamic face layer
 */
export class CharacterRig25D {
  constructor(options = {}) {
    const {
      name = 'Character',
      height = 1.65,
      skinTone = STYLE_BIBLE.palette.skinTones.warmCream,
      outfitPrimary = '#24324D',
      outfitSecondary = '#C45D3B',
      hairColor = '#1B1615',
      initialEmotion = 'neutral',
      maxAnisotropy = 8,
      drawOutfitDetails = null, // Optional callback(ctx, bx, by, bw, bh, ink, lw)
      drawHeadgear = null,      // Optional callback(ctx, w, h, hairColor, ink, lw)
    } = options;

    this.name = name;
    this.totalHeight = height;
    this.skinTone = skinTone;
    this.outfitPrimary = outfitPrimary;
    this.outfitSecondary = outfitSecondary;
    this.hairColor = hairColor;
    this.maxAnisotropy = maxAnisotropy;
    this.drawOutfitDetails = drawOutfitDetails;
    this.drawHeadgear = drawHeadgear;

    this.root = new THREE.Group();
    this.root.name = `Character_${name}`;

    this.stateMachine = new ExpressionStateMachine(initialEmotion);
    this.isTalking = false;

    // Unified Hi-DPI pixel-to-world scale so every black outline has razor-sharp uniform thickness
    const spec = STYLE_BIBLE.characterSpec;
    this.headWorldH = height * spec.headToTotalHeightRatio;
    this.headWorldW = this.headWorldH * 1.06;
    this.torsoWorldW = this.headWorldW * spec.torsoWidthToHeadWidth;
    this.torsoWorldH = this.headWorldH * 0.98;
    this.legWorldH = this.torsoWorldH * spec.legLengthToTorsoHeight;
    this.pxPerUnit = 560 / this.headWorldH;
    this.strokePx = 19;

    this.meshes = {};
    this._buildLayers();
  }

  _createCanvasPlane(wWorld, hWorld, zOffset, drawFn) {
    const cw = Math.max(96, Math.round(wWorld * this.pxPerUnit));
    const ch = Math.max(96, Math.round(hWorld * this.pxPerUnit));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (drawFn) drawFn(ctx, cw, ch);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;

    // Hybrid toon-lit material receiving directional light tint while keeping crisp ink lines
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.18,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const geo = new THREE.PlaneGeometry(wWorld, hWorld);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = zOffset;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return { mesh, canvas, ctx, tex, wWorld, hWorld };
  }

  _buildLayers() {
    const z = STYLE_BIBLE.characterSpec.zSublayers;
    const ink = STYLE_BIBLE.palette.ink;
    const lw = this.strokePx;

    // Grounded Contact AO Shadow
    const aoCanvas = document.createElement('canvas');
    aoCanvas.width = 128;
    aoCanvas.height = 128;
    const aoCtx = aoCanvas.getContext('2d');
    const aoGrad = aoCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
    aoGrad.addColorStop(0, 'rgba(20, 12, 16, 0.46)');
    aoGrad.addColorStop(1, 'rgba(20, 12, 16, 0)');
    aoCtx.fillStyle = aoGrad;
    aoCtx.fillRect(0, 0, 128, 128);

    const shadowGeo = new THREE.PlaneGeometry(this.torsoWorldW * 1.45, this.torsoWorldW * 1.15);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(aoCanvas),
      transparent: true,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.004;
    this.root.add(this.contactShadow);

    // Z0: Long Straight Pipe Legs (110%-130% torso height)
    const legSpanW = this.torsoWorldW * 0.65;
    const legLayer = this._createCanvasPlane(legSpanW, this.legWorldH + 0.06, z.legs, (ctx, w, h) => {
      const pipeW = Math.round(this.torsoWorldW * 0.13 * this.pxPerUnit);
      ctx.strokeStyle = ink;
      ctx.lineWidth = pipeW;
      ctx.lineCap = 'round';
      const xL = w * 0.36;
      const xR = w * 0.64;
      const topY = pipeW * 0.5;
      const botY = h - pipeW * 0.55;
      ctx.beginPath(); ctx.moveTo(xL, topY); ctx.lineTo(xL, botY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xR, topY); ctx.lineTo(xR, botY); ctx.stroke();
    });
    legLayer.mesh.position.y = (this.legWorldH + 0.06) * 0.5;
    this.meshes.legs = legLayer.mesh;
    this.root.add(legLayer.mesh);

    // Torso Pivot Group (anchored at bottom of pill torso)
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.y = this.legWorldH;
    this.root.add(this.torsoGroup);

    // Z2: Vertical Pill-Shaped Capsule Torso (~90% head width) with 3-Band Shading & Costume Line-Art
    const pad = 0.05;
    const torsoLayer = this._createCanvasPlane(
      this.torsoWorldW + pad * 2,
      this.torsoWorldH + pad * 2,
      z.torso,
      (ctx, w, h) => {
        const p = pad * this.pxPerUnit;
        const bx = p;
        const by = p;
        const bw = w - p * 2;
        const bh = h - p * 2;
        const r = bw * 0.46;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, r);
        ctx.fillStyle = this.outfitPrimary;
        ctx.fill();
        ctx.clip();

        // 3-band cylindrical shading + sun-side golden rim crescent
        const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        grad.addColorStop(0.0, 'rgba(255, 224, 174, 0.38)');
        grad.addColorStop(0.14, 'rgba(255, 235, 205, 0.14)');
        grad.addColorStop(0.58, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(1.0, 'rgba(18, 16, 36, 0.42)');
        ctx.fillStyle = grad;
        ctx.fillRect(bx, by, bw, bh);

        // Tunic placket & buttons line-art
        ctx.strokeStyle = ink;
        ctx.lineWidth = lw * 0.55;
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.5, by + bh * 0.12);
        ctx.lineTo(bx + bw * 0.5, by + bh * 0.66);
        ctx.stroke();

        [0.28, 0.42, 0.56].forEach((vy) => {
          ctx.fillStyle = STYLE_BIBLE.palette.accents.focalYellow;
          ctx.beginPath();
          ctx.arc(bx + bw * 0.5, by + bh * vy, lw * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        // Waist sash / belt
        ctx.fillStyle = this.outfitSecondary;
        ctx.fillRect(bx, by + bh * 0.66, bw, bh * 0.17);
        ctx.strokeStyle = ink;
        ctx.lineWidth = lw * 0.65;
        ctx.beginPath();
        ctx.moveTo(bx, by + bh * 0.66); ctx.lineTo(bx + bw, by + bh * 0.66);
        ctx.moveTo(bx, by + bh * 0.83); ctx.lineTo(bx + bw, by + bh * 0.83);
        ctx.stroke();

        // Subtle cloth fold strokes
        ctx.strokeStyle = 'rgba(27, 22, 21, 0.35)';
        ctx.lineWidth = lw * 0.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.24, by + bh * 0.52);
        ctx.quadraticCurveTo(bx + bw * 0.32, by + bh * 0.60, bx + bw * 0.28, by + bh * 0.65);
        ctx.moveTo(bx + bw * 0.76, by + bh * 0.50);
        ctx.quadraticCurveTo(bx + bw * 0.68, by + bh * 0.58, bx + bw * 0.72, by + bh * 0.64);
        ctx.stroke();

        if (this.drawOutfitDetails) {
          this.drawOutfitDetails(ctx, bx, by, bw, bh, ink, lw);
        }
        ctx.restore();

        // Uniform outer black ink outline
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, r);
        ctx.strokeStyle = ink;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    );
    torsoLayer.mesh.position.y = this.torsoWorldH * 0.5;
    this.meshes.torso = torsoLayer.mesh;
    this.torsoGroup.add(torsoLayer.mesh);

    // Z3: UV-Offset Texture Atlas for Rubber-Hose Arms (embedded inside torso shoulders, zero gaps)
    this._buildArmAtlas(z.arms);

    // Head Pivot Group (attached directly on top of pill torso — ZERO neck)
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = this.torsoWorldH * 0.96;
    this.torsoGroup.add(this.headGroup);

    // Z1: Back Hair Silhouette
    const backHairLayer = this._createCanvasPlane(
      this.headWorldW * 1.18,
      this.headWorldH * 1.18,
      z.backHair,
      (ctx, w, h) => {
        ctx.fillStyle = this.hairColor;
        ctx.strokeStyle = ink;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.48, w * 0.43, h * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    );
    backHairLayer.mesh.position.y = this.headWorldH * 0.5;
    this.meshes.backHair = backHairLayer.mesh;
    this.headGroup.add(backHairLayer.mesh);

    // Z4: Large Organic Oval Head Base (Human Cream-to-Brown Volumetric Shading + Golden Rim Crescent)
    const headLayer = this._createCanvasPlane(
      this.headWorldW + pad * 2,
      this.headWorldH + pad * 2,
      z.headBase,
      (ctx, w, h) => {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const rx = (this.headWorldW * 0.5) * this.pxPerUnit;
        const ry = (this.headWorldH * 0.5) * this.pxPerUnit;

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = this.skinTone.base;
        ctx.fill();
        ctx.clip();

        // Warm lit crescent on left + cool hue-shifted core shadow on right
        const skinGrad = ctx.createLinearGradient(cx - rx, cy - ry * 0.3, cx + rx, cy + ry * 0.4);
        skinGrad.addColorStop(0.0, this.skinTone.lit);
        skinGrad.addColorStop(0.55, this.skinTone.base);
        skinGrad.addColorStop(1.0, this.skinTone.shadow);
        ctx.fillStyle = skinGrad;
        ctx.fillRect(0, 0, w, h);

        // Golden-hour rim-light crescent on sun-facing edge
        ctx.strokeStyle = STYLE_BIBLE.palette.lighting.daySunRim;
        ctx.lineWidth = lw * 1.3;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.ellipse(cx + rx * 0.06, cy, rx * 0.96, ry * 0.96, 0, Math.PI * 0.65, Math.PI * 1.35);
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Chin contact AO
        const chinGrad = ctx.createRadialGradient(cx, cy + ry * 0.95, rx * 0.1, cx, cy + ry * 0.95, rx * 0.85);
        chinGrad.addColorStop(0, this.skinTone.ao);
        chinGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.38;
        ctx.fillStyle = chinGrad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();

        // Uniform outer black ink outline
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = ink;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    );
    headLayer.mesh.position.y = this.headWorldH * 0.5;
    this.meshes.headBase = headLayer.mesh;
    this.headGroup.add(headLayer.mesh);

    // Z5: Light-Responsive Offscreen 512x512 CanvasTexture Face Layer
    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 512;
    this.faceCanvas.height = 512;
    this.faceCtx = this.faceCanvas.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.faceTex.anisotropy = this.maxAnisotropy;

    const faceMat = new THREE.MeshStandardMaterial({
      map: this.faceTex,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.85,
      metalness: 0.0,
      depthWrite: false,
    });
    const faceMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(this.headWorldW * 1.05, this.headWorldH * 1.05),
      faceMat
    );
    faceMesh.position.set(0, this.headWorldH * 0.5, z.faceLayer);
    this.meshes.faceLayer = faceMesh;
    this.headGroup.add(faceMesh);

    // Z6: Front Hair & Headgear Layer
    const headgearLayer = this._createCanvasPlane(
      this.headWorldW * 1.24,
      this.headWorldH * 1.24,
      z.headgear,
      (ctx, w, h) => {
        if (this.drawHeadgear) {
          this.drawHeadgear(ctx, w, h, this.hairColor, ink, lw);
        } else {
          ctx.fillStyle = this.hairColor;
          ctx.strokeStyle = ink;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(w * 0.16, h * 0.34);
          ctx.quadraticCurveTo(w * 0.5, h * 0.04, w * 0.84, h * 0.34);
          ctx.quadraticCurveTo(w * 0.65, h * 0.24, w * 0.52, h * 0.33);
          ctx.quadraticCurveTo(w * 0.36, h * 0.23, w * 0.16, h * 0.34);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Subtle cel-shaded hair sheen highlight
          ctx.strokeStyle = 'rgba(255, 224, 174, 0.32)';
          ctx.lineWidth = lw * 0.45;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.quadraticCurveTo(w * 0.38, h * 0.14, w * 0.54, h * 0.16);
          ctx.stroke();
        }
      }
    );
    headgearLayer.mesh.position.y = this.headWorldH * 0.5;
    this.meshes.headgear = headgearLayer.mesh;
    this.headGroup.add(headgearLayer.mesh);

    this._renderFace();
  }

  _buildArmAtlas(zOffset) {
    const spec = STYLE_BIBLE.characterSpec;
    const ink = STYLE_BIBLE.palette.ink;
    const tubeW = Math.round(this.torsoWorldW * spec.armWidthToTorsoWidth * this.pxPerUnit);
    const armLen = this.torsoWorldH * spec.armLengthToTorsoHeight;

    // 4-frame horizontal UV atlas (512x1024 per frame -> 2048x1024 total Hi-DPI)
    const frameW = 512;
    const frameH = 1024;
    const atlas = document.createElement('canvas');
    atlas.width = frameW * 4;
    atlas.height = frameH;
    const ctx = atlas.getContext('2d');

    const poses = [
      (c, ox) => {
        c.moveTo(ox + 140, 140);
        c.quadraticCurveTo(ox + 88, 480, ox + 136, 820);
      },
      (c, ox) => {
        c.moveTo(ox + 140, 140);
        c.quadraticCurveTo(ox + 290, 270, ox + 430, 240);
      },
      (c, ox) => {
        c.moveTo(ox + 140, 280);
        c.quadraticCurveTo(ox + 280, 170, ox + 390, 72);
      },
      (c, ox) => {
        c.moveTo(ox + 140, 140);
        c.quadraticCurveTo(ox + 84, 440, ox + 330, 450);
      },
    ];

    poses.forEach((drawCurve, idx) => {
      const ox = idx * frameW;
      ctx.save();
      ctx.lineCap = 'round';

      ctx.beginPath();
      drawCurve(ctx, ox);
      ctx.strokeStyle = ink;
      ctx.lineWidth = tubeW;
      ctx.stroke();

      ctx.beginPath();
      drawCurve(ctx, ox);
      ctx.strokeStyle = this.outfitPrimary;
      ctx.lineWidth = Math.max(8, tubeW - this.strokePx * 1.35);
      ctx.stroke();

      const endPts = [
        [ox + 136, 820],
        [ox + 430, 240],
        [ox + 390, 72],
        [ox + 330, 450],
      ][idx];
      ctx.beginPath();
      ctx.arc(endPts[0], endPts[1], tubeW * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = this.skinTone.base;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = this.strokePx * 0.72;
      ctx.stroke();
      ctx.restore();
    });

    const createArmPlane = (isLeft) => {
      const tex = new THREE.CanvasTexture(atlas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.maxAnisotropy;
      tex.repeat.set(0.25, 1.0);
      tex.offset.set(0, 0);

      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.18,
        roughness: 0.78,
        side: THREE.DoubleSide,
      });

      const wWorld = armLen * 0.65;
      const hWorld = armLen * 1.25;
      const geo = new THREE.PlaneGeometry(wWorld, hWorld);
      geo.translate(wWorld * 0.22, -hWorld * 0.36, 0);

      const mesh = new THREE.Mesh(geo, mat);
      const shoulderX = this.torsoWorldW * (isLeft ? -0.34 : 0.34);
      mesh.position.set(shoulderX, this.torsoWorldH * 0.78, zOffset);
      if (isLeft) mesh.scale.x = -1;
      mesh.castShadow = true;
      return { mesh, tex };
    };

    this.leftArm = createArmPlane(true);
    this.rightArm = createArmPlane(false);
    this.torsoGroup.add(this.leftArm.mesh, this.rightArm.mesh);
  }

  setArmPose(leftIdx, rightIdx = leftIdx) {
    this.leftArm.tex.offset.x = (leftIdx % 4) * 0.25;
    this.rightArm.tex.offset.x = (rightIdx % 4) * 0.25;
  }

  setEmotion(emotion, forceImpulse = false) {
    this.stateMachine.setEmotion(emotion, forceImpulse);
  }

  _renderFace() {
    const ctx = this.faceCtx;
    const W = 512;
    const H = 512;
    const ink = STYLE_BIBLE.palette.ink;
    const p = this.stateMachine.getVisualParams(this.isTalking);

    ctx.clearRect(0, 0, W, H);

    const eyeY = H * 0.50;
    const eyeSpan = 76;

    [-1, 1].forEach((side) => {
      const ex = W * 0.5 + side * eyeSpan;
      const rX = 24 * p.eyeScale;
      const rY = 28 * p.eyeScale * (1 - p.lidTop * 0.72);

      if (p.eyeScale > 1.05 || p.lidTop > 0.1) {
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, rX, Math.max(5, rY), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 7;
        ctx.stroke();
      }

      const pupilR = (p.eyeScale > 1.05 ? 11 : 17) * p.pupilScale;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, pupilR, Math.max(3, pupilR * (1 - p.lidTop * 0.65)), 0, 0, Math.PI * 2);
      ctx.fill();

      if (p.lidTop > 0.15) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(ex - rX * 1.1, eyeY - rY * 0.4);
        ctx.lineTo(ex + rX * 1.1, eyeY - rY * 0.4);
        ctx.stroke();
      }
    });

    [-1, 1].forEach((side) => {
      const bx = W * 0.5 + side * eyeSpan;
      const asymY = side === 1 ? -p.browAsymmetry * 16 : p.browAsymmetry * 8;
      const by = eyeY - 46 + p.browOffsetY + asymY;
      const angle = side * p.browAngle * (side === 1 && p.browAsymmetry > 0.5 ? -0.4 : 1);

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(angle);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(30, 0);
      ctx.stroke();
      ctx.restore();
    });

    if (p.furrow > 0.2) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.globalAlpha = p.furrow;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 10, eyeY - 52);
      ctx.lineTo(W * 0.5 - 6, eyeY - 32);
      ctx.moveTo(W * 0.5 + 10, eyeY - 52);
      ctx.lineTo(W * 0.5 + 6, eyeY - 32);
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }

    const my = H * 0.68;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (p.mouthType === 'shocked') {
      ctx.fillStyle = '#5E2328';
      ctx.beginPath();
      ctx.ellipse(W * 0.5, my + 6, 24, 32 + p.talkOpen * 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.mouthType === 'angry') {
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.roundRect(W * 0.5 - 38, my - 12, 76, 28 + p.talkOpen * 10, 8);
      ctx.fill();
      ctx.stroke();
    } else if (p.mouthType === 'suspicious') {
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 34, my + 4);
      ctx.quadraticCurveTo(W * 0.5, my - 6, W * 0.5 + 36, my + 8);
      ctx.stroke();
    } else if (p.mouthType === 'panicked') {
      ctx.beginPath();
      for (let i = -36; i <= 36; i += 6) {
        const wy = my + Math.sin(i * 0.25 + p.time * 18) * 7;
        if (i === -36) ctx.moveTo(W * 0.5 + i, wy);
        else ctx.lineTo(W * 0.5 + i, wy);
      }
      ctx.stroke();
    } else if (p.mouthType === 'greedy' || p.mouthType === 'happy') {
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 48, my - 8);
      ctx.quadraticCurveTo(W * 0.5, my + 38 + p.talkOpen * 12, W * 0.5 + 48, my - 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      if (p.talkOpen > 0.2) {
        ctx.ellipse(W * 0.5, my, 20, 12 * p.talkOpen, 0, 0, Math.PI * 2);
      } else {
        ctx.moveTo(W * 0.5 - 26, my);
        ctx.quadraticCurveTo(W * 0.5, my + 8, W * 0.5 + 26, my);
      }
      ctx.stroke();
    }

    if (p.sweatdrop > 0.05) {
      const bobY = Math.sin(p.time * 10) * 5;
      const sx = W * 0.5 + 124;
      const sy = H * 0.36 + bobY;
      ctx.save();
      ctx.globalAlpha = p.sweatdrop;
      ctx.fillStyle = STYLE_BIBLE.palette.sweatCyan;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 26);
      ctx.bezierCurveTo(sx + 20, sy + 4, sx + 18, sy + 24, sx, sy + 24);
      ctx.bezierCurveTo(sx - 18, sy + 24, sx - 20, sy + 4, sx, sy - 26);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    this.faceTex.needsUpdate = true;
  }

  update(dt, camera = null) {
    this.stateMachine.update(dt, this.isTalking);
    const s = this.stateMachine.getSquashScale();

    this.torsoGroup.scale.set(s.torsoScaleX, s.torsoScaleY, 1);
    this.headGroup.scale.set(s.headScaleX, s.headScaleY, 1);
    this.contactShadow.scale.set(s.torsoScaleX, 1, s.torsoScaleX);

    if (camera) {
      const dx = camera.position.x - this.root.position.x;
      const dz = camera.position.z - this.root.position.z;
      this.root.rotation.y = Math.atan2(dx, dz);
    }

    this._renderFace();
  }
}
