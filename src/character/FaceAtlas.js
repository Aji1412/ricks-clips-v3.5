/**
 * FaceAtlas.js
 * Stepped 2D facial expression renderer onto CanvasTexture.
 * v1.2: Supports stepped TTS mouthLevel (0 = expression default, 1 = talk mid, 2 = talk wide)
 * synced to deterministic speech RMS envelope or word beats.
 */

import * as THREE from 'three';
import { INK_HEX, SCLERA_HEX, SWEAT_HEX } from './SkinPalette.js';

export const EXPRESSIONS = [
  'neutral',
  'happy',
  'smug',
  'shocked',
  'nervous',
  'angry',
  'wink',
  'suspicious',
];

export class FaceAtlas {
  constructor(size = 512) {
    this.size = size;
    this.canvas = document.createElement('canvas');
    this.canvas.width = size;
    this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    this.currentExpression = 'neutral';
    this.whiteSclera = false;
    this.blinking = false;
    this.mouthLevel = 0;
    this.draw('neutral', false, false, 0);
  }

  draw(expression = 'neutral', whiteSclera = false, blinking = false, mouthLevel = 0) {
    if (
      this.currentExpression === expression &&
      this.whiteSclera === whiteSclera &&
      this.blinking === blinking &&
      this.mouthLevel === mouthLevel &&
      this._initialized
    ) {
      return;
    }
    this._initialized = true;
    this.currentExpression = expression;
    this.whiteSclera = whiteSclera;
    this.blinking = blinking;
    this.mouthLevel = mouthLevel;

    const ctx = this.ctx;
    const S = this.size;
    ctx.clearRect(0, 0, S, S);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK_HEX;
    ctx.fillStyle = INK_HEX;

    const lx = S * 0.36;
    const rx = S * 0.64;
    const ey = S * 0.46;

    const drawEyeDot = (x, y, r = S * 0.042, forceSclera = false) => {
      if (blinking) {
        ctx.lineWidth = S * 0.026;
        ctx.beginPath();
        ctx.moveTo(x - r * 1.15, y);
        ctx.lineTo(x + r * 1.15, y);
        ctx.stroke();
        return;
      }
      if (whiteSclera || forceSclera) {
        ctx.fillStyle = SCLERA_HEX;
        ctx.strokeStyle = INK_HEX;
        ctx.lineWidth = S * 0.02;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.55, r * 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = INK_HEX;
      ctx.beginPath();
      ctx.arc(x, y, r * (whiteSclera || forceSclera ? 0.78 : 1.0), 0, Math.PI * 2);
      ctx.fill();

      if (whiteSclera || forceSclera) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawSweatDrop = (x, y, scale = 1.0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = SWEAT_HEX;
      ctx.strokeStyle = INK_HEX;
      ctx.lineWidth = S * 0.018;
      ctx.beginPath();
      ctx.moveTo(0, -S * 0.075);
      ctx.bezierCurveTo(S * 0.055, -S * 0.005, S * 0.055, S * 0.065, 0, S * 0.065);
      ctx.bezierCurveTo(-S * 0.055, S * 0.065, -S * 0.055, -S * 0.005, 0, -S * 0.075);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const drawTalkingMouth = (level) => {
      ctx.save();
      ctx.strokeStyle = INK_HEX;
      ctx.lineWidth = S * 0.024;
      if (level === 1) {
        // Mid-open stepped talking oval
        ctx.fillStyle = '#2A181A';
        ctx.beginPath();
        ctx.ellipse(S * 0.5, S * 0.66, S * 0.088, S * 0.048, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (level >= 2) {
        // Wide-open stepped talking D-mouth with teeth & tongue
        ctx.fillStyle = '#2A181A';
        ctx.beginPath();
        ctx.moveTo(S * 0.37, S * 0.61);
        ctx.quadraticCurveTo(S * 0.5, S * 0.60, S * 0.63, S * 0.61);
        ctx.quadraticCurveTo(S * 0.63, S * 0.76, S * 0.5, S * 0.76);
        ctx.quadraticCurveTo(S * 0.37, S * 0.76, S * 0.37, S * 0.61);
        ctx.closePath();
        ctx.fill();

        // Tongue accent
        ctx.fillStyle = '#E06C75';
        ctx.beginPath();
        ctx.ellipse(S * 0.5, S * 0.73, S * 0.065, S * 0.028, 0, 0, Math.PI * 2);
        ctx.fill();

        // Upper teeth bar
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(S * 0.40, S * 0.615, S * 0.20, S * 0.028);

        // Re-stroke border cleanly
        ctx.beginPath();
        ctx.moveTo(S * 0.37, S * 0.61);
        ctx.quadraticCurveTo(S * 0.5, S * 0.60, S * 0.63, S * 0.61);
        ctx.quadraticCurveTo(S * 0.63, S * 0.76, S * 0.5, S * 0.76);
        ctx.quadraticCurveTo(S * 0.37, S * 0.76, S * 0.37, S * 0.61);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    };

    ctx.lineWidth = S * 0.026;

    switch (expression) {
      case 'happy': {
        drawEyeDot(lx, ey, S * 0.042);
        drawEyeDot(rx, ey, S * 0.042);
        ctx.beginPath();
        ctx.arc(lx, ey - S * 0.085, S * 0.055, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rx, ey - S * 0.085, S * 0.055, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        if (mouthLevel > 0) {
          drawTalkingMouth(mouthLevel);
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(S * 0.34, S * 0.61);
          ctx.quadraticCurveTo(S * 0.5, S * 0.78, S * 0.66, S * 0.61);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'smug': {
        drawEyeDot(lx, ey + S * 0.01, S * 0.04);
        drawEyeDot(rx, ey + S * 0.01, S * 0.04);
        ctx.lineWidth = S * 0.028;
        ctx.beginPath();
        ctx.moveTo(lx - S * 0.07, ey - S * 0.055);
        ctx.lineTo(lx + S * 0.075, ey - S * 0.035);
        ctx.moveTo(rx - S * 0.075, ey - S * 0.055);
        ctx.lineTo(rx + S * 0.07, ey - S * 0.095);
        ctx.stroke();
        if (mouthLevel > 0) {
          drawTalkingMouth(mouthLevel);
        } else {
          ctx.beginPath();
          ctx.moveTo(S * 0.38, S * 0.66);
          ctx.quadraticCurveTo(S * 0.55, S * 0.68, S * 0.66, S * 0.59);
          ctx.stroke();
        }
        break;
      }

      case 'shocked': {
        drawEyeDot(lx, ey - S * 0.01, S * 0.046, true);
        drawEyeDot(rx, ey - S * 0.01, S * 0.046, true);
        ctx.beginPath();
        ctx.arc(lx, ey - S * 0.11, S * 0.06, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rx, ey - S * 0.11, S * 0.06, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        if (mouthLevel === 1) {
          drawTalkingMouth(1);
        } else {
          ctx.fillStyle = INK_HEX;
          ctx.beginPath();
          ctx.ellipse(S * 0.5, S * 0.67, S * 0.075, S * 0.095, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        drawSweatDrop(S * 0.80, S * 0.36, 0.95);
        break;
      }

      case 'nervous': {
        drawEyeDot(lx, ey, S * 0.036, true);
        drawEyeDot(rx, ey, S * 0.036, true);
        ctx.beginPath();
        ctx.moveTo(lx - S * 0.07, ey - S * 0.05);
        ctx.lineTo(lx + S * 0.06, ey - S * 0.10);
        ctx.moveTo(rx - S * 0.06, ey - S * 0.10);
        ctx.lineTo(rx + S * 0.07, ey - S * 0.05);
        ctx.stroke();
        if (mouthLevel > 0) {
          drawTalkingMouth(mouthLevel);
        } else {
          ctx.beginPath();
          ctx.moveTo(S * 0.36, S * 0.66);
          ctx.quadraticCurveTo(S * 0.43, S * 0.61, S * 0.50, S * 0.66);
          ctx.quadraticCurveTo(S * 0.57, S * 0.71, S * 0.64, S * 0.65);
          ctx.stroke();
        }
        drawSweatDrop(S * 0.80, S * 0.34, 1.05);
        drawSweatDrop(S * 0.21, S * 0.42, 0.65);
        break;
      }

      case 'angry': {
        drawEyeDot(lx, ey + S * 0.015, S * 0.042);
        drawEyeDot(rx, ey + S * 0.015, S * 0.042);
        ctx.lineWidth = S * 0.032;
        ctx.beginPath();
        ctx.moveTo(lx - S * 0.075, ey - S * 0.09);
        ctx.lineTo(lx + S * 0.07, ey - S * 0.03);
        ctx.moveTo(rx + S * 0.075, ey - S * 0.09);
        ctx.lineTo(rx - S * 0.07, ey - S * 0.03);
        ctx.stroke();
        if (mouthLevel > 0) {
          drawTalkingMouth(mouthLevel);
        } else {
          ctx.lineWidth = S * 0.026;
          ctx.beginPath();
          ctx.moveTo(S * 0.36, S * 0.69);
          ctx.quadraticCurveTo(S * 0.50, S * 0.58, S * 0.64, S * 0.69);
          ctx.stroke();
        }
        break;
      }

      case 'wink': {
        drawEyeDot(lx, ey, S * 0.044);
        ctx.lineWidth = S * 0.028;
        ctx.beginPath();
        ctx.moveTo(rx - S * 0.06, ey + S * 0.015);
        ctx.quadraticCurveTo(rx, ey - S * 0.045, rx + S * 0.06, ey + S * 0.015);
        ctx.stroke();
        if (mouthLevel > 0) {
          drawTalkingMouth(mouthLevel);
        } else {
          ctx.beginPath();
          ctx.moveTo(S * 0.36, S * 0.63);
          ctx.quadraticCurveTo(S * 0.50, S * 0.73, S * 0.65, S * 0.61);
          ctx.stroke();
        }
        break;
      }

      case 'suspicious': {
        ctx.lineWidth = S * 0.028;
        if (whiteSclera) {
          ctx.fillStyle = SCLERA_HEX;
          ctx.fillRect(lx - S * 0.065, ey - S * 0.015, S * 0.13, S * 0.05);
          ctx.fillRect(rx - S * 0.065, ey - S * 0.015, S * 0.13, S * 0.05);
        }
        drawEyeDot(lx + S * 0.018, ey + S * 0.01, S * 0.026);
        drawEyeDot(rx + S * 0.018, ey + S * 0.01, S * 0.026);
        ctx.beginPath();
        ctx.moveTo(lx - S * 0.075, ey - S * 0.02);
        ctx.lineTo(lx + S * 0.075, ey - S * 0.02);
        ctx.moveTo(rx - S * 0.075, ey - S * 0.02);
        ctx.lineTo(rx + S * 0.075, ey - S * 0.02);
        ctx.stroke();
        if (mouthLevel > 0) {
          drawTalkingMouth(mouthLevel);
        } else {
          ctx.beginPath();
          ctx.moveTo(S * 0.42, S * 0.66);
          ctx.lineTo(S * 0.62, S * 0.65);
          ctx.stroke();
        }
        break;
      }

      case 'neutral':
      default: {
        drawEyeDot(lx, ey, S * 0.042);
        drawEyeDot(rx, ey, S * 0.042);
        ctx.lineWidth = S * 0.022;
        ctx.beginPath();
        ctx.moveTo(lx - S * 0.05, ey - S * 0.085);
        ctx.lineTo(lx + S * 0.05, ey - S * 0.085);
        ctx.moveTo(rx - S * 0.05, ey - S * 0.085);
        ctx.lineTo(rx + S * 0.05, ey - S * 0.085);
        ctx.stroke();
        if (mouthLevel > 0) {
          drawTalkingMouth(mouthLevel);
        } else {
          ctx.lineWidth = S * 0.025;
          ctx.beginPath();
          ctx.moveTo(S * 0.40, S * 0.65);
          ctx.quadraticCurveTo(S * 0.50, S * 0.69, S * 0.60, S * 0.65);
          ctx.stroke();
        }
        break;
      }
    }

    this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture.dispose();
  }
}
