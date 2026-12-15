/**
 * DiegeticScreen.js
 * In-world storyteller monitor (CCTV, Airport/Prison X-Ray, NASA Mission Control).
 * Uses a custom GLSL local scanline + phosphor glow shader (never global CRT).
 */

import * as THREE from 'three';

const SCREEN_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SCREEN_FRAG = `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uScanlineStrength;
  uniform vec3 uTint;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float scan = sin(vUv.y * 220.0 + uTime * 3.0) * 0.5 + 0.5;
    float scanFactor = mix(1.0, 0.82 + 0.18 * scan, uScanlineStrength);

    // Subtle CRT edge vignette
    vec2 centered = vUv - 0.5;
    float vig = 1.0 - dot(centered, centered) * 0.65;

    // Slight flicker
    float flicker = 0.98 + 0.02 * sin(uTime * 32.0);
    vec3 col = tex.rgb * uTint * scanFactor * vig * flicker * 1.18;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export class DiegeticScreen {
  constructor({ mode = 'xray', width = 2.1, height = 1.35 } = {}) {
    this.mode = mode;
    this.group = new THREE.Group();
    this.group.name = `DiegeticScreen_${mode}`;

    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 320;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    // Chunky stylized 3D monitor bezel
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.18, height + 0.18, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x242a34, roughness: 0.72, metalness: 0.2 })
    );
    frame.castShadow = true;
    frame.receiveShadow = true;
    this.group.add(frame);

    this.uniforms = {
      uMap: { value: this.texture },
      uTime: { value: 0 },
      uScanlineStrength: { value: 0.75 },
      uTint: { value: new THREE.Color(1.0, 1.0, 1.0) },
    };

    const screenMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: SCREEN_VERT,
      fragmentShader: SCREEN_FRAG,
    });

    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMat);
    screenMesh.position.z = 0.115;
    this.group.add(screenMesh);

    this.update(0);
  }

  update(timeSec) {
    this.uniforms.uTime.value = timeSec;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    if (this.mode === 'xray') {
      ctx.fillStyle = '#071B26';
      ctx.fillRect(0, 0, W, H);

      // Header bar
      ctx.fillStyle = '#123A4F';
      ctx.fillRect(0, 0, W, 42);
      ctx.fillStyle = '#56CCF2';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('LANE 2 • STAFF SCREENING', 16, 28);

      // Moving pastel lunchbox silhouettes filled with glowing $ bills
      const scroll = (timeSec * 85) % (W + 220);
      const bx = W + 60 - scroll;
      ctx.strokeStyle = '#56CCF2';
      ctx.lineWidth = 4;
      ctx.strokeRect(bx, 95, 160, 118);

      // Stacked cash silhouettes inside X-ray
      ctx.fillStyle = 'rgba(255, 196, 61, 0.85)';
      ctx.fillRect(bx + 18, 120, 124, 34);
      ctx.fillRect(bx + 24, 162, 112, 34);
      ctx.fillStyle = '#071B26';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('$$$ $$$', bx + 26, 147);
      ctx.fillText('$$$ $$$', bx + 28, 189);

      // Alert footer
      const blink = Math.floor(timeSec * 4) % 2 === 0;
      ctx.fillStyle = blink ? '#FF9F1C' : '#E53935';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('DETECTED: CURRENCY 97%', 16, H - 24);
    } else if (this.mode === 'cctv') {
      ctx.fillStyle = '#121820';
      ctx.fillRect(0, 0, W, H);

      // Stylized cell grid lines
      ctx.strokeStyle = '#2c3d4f';
      ctx.lineWidth = 3;
      for (let x = 70; x < W; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 40);
        ctx.lineTo(x, H - 40);
        ctx.stroke();
      }
      // Glowing hole silhouette on floor
      ctx.fillStyle = '#FF9F1C';
      ctx.beginPath();
      ctx.ellipse(W * 0.52, H * 0.72, 65, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // CAM 24 REC overlay
      ctx.fillStyle = '#E8EEF5';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('CAM 24 • CELL BLOCK B', 18, 32);

      if (Math.floor(timeSec * 2) % 2 === 0) {
        ctx.fillStyle = '#E53935';
        ctx.beginPath();
        ctx.arc(W - 88, 24, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('REC', W - 70, 32);
    } else {
      // NASA / Sci-Fi alert monitor
      ctx.fillStyle = '#12182A';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#E53935';
      ctx.fillRect(20, 20, W - 40, 56);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('FLUSH WINDOW: NO GO', 64, 58);

      ctx.fillStyle = '#56CCF2';
      ctx.font = 'bold 34px monospace';
      ctx.fillText('NO FLUSHING', 110, 165);
      ctx.fillText('TONIGHT', 155, 215);
    }

    this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture.dispose();
  }
}
