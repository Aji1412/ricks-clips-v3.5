import * as THREE from 'three';
import { STYLE_BIBLE } from '../style-bible.js';

/**
 * LightingAndSkyRig (v3.5)
 * Implements Warm-vs-Cool Golden Hour & Night Lantern lighting,
 * sharp-edged painterly sky dome with glowing sun disc, distant atmospheric hills (Layer 1),
 * and PMREM environment reflections.
 */
export class LightingAndSkyRig {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this._setupSkyDome();
    this._setupDistantHorizonHills();
    this._setupLights();
  }

  _setupSkyDome() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1024;
    const ctx = c.getContext('2d');

    const { daySkyZenith, daySkyHorizon, goldenHorizon, cloudLit, cloudShadow } = STYLE_BIBLE.palette.atmosphere;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 680);
    skyGrad.addColorStop(0.0, daySkyZenith);
    skyGrad.addColorStop(0.55, daySkyHorizon);
    skyGrad.addColorStop(1.0, goldenHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 2048, 1024);

    // Glowing Golden-Hour Sun Disc + Halo aligned with 3/4 back-side key light
    const sunX = 760;
    const sunY = 445;
    const sunHalo = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 260);
    sunHalo.addColorStop(0.0, 'rgba(255, 252, 232, 1.0)');
    sunHalo.addColorStop(0.18, 'rgba(255, 224, 150, 0.78)');
    sunHalo.addColorStop(0.55, 'rgba(246, 198, 142, 0.25)');
    sunHalo.addColorStop(1.0, 'rgba(246, 198, 142, 0.0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(0, 0, 2048, 1024);

    // Sharp-edged painterly brushstroke clouds with warm under-glow & cool slate shadow
    const drawCloud = (cx, cy, rx, ry) => {
      ctx.fillStyle = cloudShadow;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 16, rx * 0.96, ry * 0.85, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - rx * 0.5, cy + 18, rx * 0.52, ry * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cloudLit;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - rx * 0.55, cy + 6, rx * 0.55, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + rx * 0.55, cy + 6, rx * 0.55, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    drawCloud(360, 240, 175, 48);
    drawCloud(1020, 210, 210, 56);
    drawCloud(1580, 265, 185, 46);
    drawCloud(640, 340, 130, 32);

    const skyTex = new THREE.CanvasTexture(c);
    skyTex.colorSpace = THREE.SRGBColorSpace;

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(48, 36, 24),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    );
    this.scene.add(skyDome);

    if (this.renderer) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(skyDome).texture;
      pmrem.dispose();
    }

    this.scene.fog = new THREE.FogExp2(goldenHorizon, 0.015);
  }

  _setupDistantHorizonHills() {
    // Layer 1 (Far Background): Soft atmospheric silhouettes without harsh outlines
    const { distantHillFar, distantHillNear } = STYLE_BIBLE.palette.atmosphere;
    const makeHillRing = (radius, height, colorHex, freq, phase) => {
      const geo = new THREE.CylinderGeometry(radius, radius, height, 64, 1, true);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y > 0) {
          const angle = Math.atan2(pos.getZ(i), pos.getX(i));
          const wave = Math.sin(angle * freq + phase) * 1.1 + Math.cos(angle * (freq * 2) - phase) * 0.45;
          pos.setY(i, y + wave);
        }
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.BackSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = height * 0.45 - 0.3;
      this.scene.add(mesh);
    };

    makeHillRing(36, 4.8, distantHillFar, 5, 0.4);
    makeHillRing(29, 3.2, distantHillNear, 7, 1.9);
  }

  _setupLights() {
    const { daySunKey, daySunRim, coolSkyFill, groundBounce } = STYLE_BIBLE.palette.lighting;

    // 3/4 Back-Side Low-Angle Golden Hour Sun (18 deg elevation)
    this.sunLight = new THREE.DirectionalLight(daySunKey, 2.85);
    this.sunLight.position.set(-8.5, 4.2, -7.5);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 30;
    const d = 8.5;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    // Warm Amber Rim Light Fill from behind-right to sculpt silhouettes
    this.rimLight = new THREE.DirectionalLight(daySunRim, 0.72);
    this.rimLight.position.set(6.5, 3.4, -6.5);
    this.scene.add(this.rimLight);

    // Cool Cobalt-Slate Sky Fill vs Warm Terracotta Ground Bounce
    this.hemiLight = new THREE.HemisphereLight(coolSkyFill, groundBounce, 1.10);
    this.scene.add(this.hemiLight);
  }
}
