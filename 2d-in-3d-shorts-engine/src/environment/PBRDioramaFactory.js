import * as THREE from 'three';
import { STYLE_BIBLE } from '../style-bible.js';

/**
 * Deterministic 2D Value Noise + Fractal Brownian Motion (FBM)
 * Used to synthesize rich organic micro-grain, wood fibers, mud ripples, and stone pores.
 */
function hash2D(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function noise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x, y, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2D(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

/**
 * PBRDioramaFactory (v3.5)
 * Synthesizes paired Albedo + Tangent-Space Normal + Roughness Variation + Cavity AO maps
 * with FBM procedural surface grain, clearcoat puddles, and hand-inked contours.
 */
export class PBRDioramaFactory {
  constructor(renderer) {
    this.maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
    this.outlines = [];
  }

  createMultiMapMaterial(options) {
    const {
      size = 512,
      repeat = [1, 1],
      roughness = 0.75,
      metalness = 0.02,
      clearcoat = 0.0,
      clearcoatRoughness = 0.08,
      sheen = 0.0,
      normalScale = 0.75,
      aoIntensity = 0.80,
      paintMaps,
    } = options;

    const makeCanvas = () => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      return c;
    };

    const albedoC = makeCanvas();
    const heightC = makeCanvas();
    const roughC = makeCanvas();
    const aoC = makeCanvas();

    const aCtx = albedoC.getContext('2d');
    const hCtx = heightC.getContext('2d');
    const rCtx = roughC.getContext('2d');
    const oCtx = aoC.getContext('2d');

    hCtx.fillStyle = 'rgb(128,128,128)';
    hCtx.fillRect(0, 0, size, size);
    const baseR = Math.round(roughness * 255);
    rCtx.fillStyle = `rgb(${baseR},${baseR},${baseR})`;
    rCtx.fillRect(0, 0, size, size);
    oCtx.fillStyle = 'rgb(255,255,255)';
    oCtx.fillRect(0, 0, size, size);

    if (paintMaps) {
      paintMaps(aCtx, hCtx, rCtx, oCtx, size);
    }

    const normalC = this._heightToNormalCanvas(heightC, 2.8);

    const wrapTex = (canvas, isSRGB = false) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat[0], repeat[1]);
      tex.anisotropy = this.maxAniso;
      if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const map = wrapTex(albedoC, true);
    const normalMap = wrapTex(normalC, false);
    const roughnessMap = wrapTex(roughC, false);
    const aoMap = wrapTex(aoC, false);
    aoMap.channel = 0;

    return new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(normalScale, normalScale),
      roughnessMap,
      roughness: 1.0,
      aoMap,
      aoMapIntensity: aoIntensity,
      metalness,
      clearcoat,
      clearcoatRoughness,
      sheen,
    });
  }

  /**
   * Ready-to-use Wet Mud & Mirror Puddle Courtyard PBR Material
   */
  createWetMudMaterial(repeat = [4, 4]) {
    return this.createMultiMapMaterial({
      size: 512,
      repeat,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      normalScale: 0.85,
      aoIntensity: 0.85,
      paintMaps(aCtx, hCtx, rCtx, oCtx, s) {
        const aImg = aCtx.createImageData(s, s);
        const hImg = hCtx.createImageData(s, s);
        const rImg = rCtx.createImageData(s, s);
        const oImg = oCtx.createImageData(s, s);

        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const nx = (x / s) * 10;
            const ny = (y / s) * 10;
            const n = fbm2D(nx, ny, 4);
            const micro = fbm2D(nx * 4.5, ny * 4.5, 2);
            const idx = (y * s + x) * 4;

            // Puddle mask where FBM dips below 0.36
            const isPuddle = n < 0.36;
            const rimBand = n >= 0.36 && n < 0.42;

            let r = 107 + (n - 0.5) * 46 + (micro - 0.5) * 18;
            let g = 68 + (n - 0.5) * 32 + (micro - 0.5) * 12;
            let b = 42 + (n - 0.5) * 22 + (micro - 0.5) * 10;
            let hVal = 110 + n * 95 + (micro - 0.5) * 24;
            let roughVal = 118 + (micro - 0.5) * 36;
            let aoVal = 215 + n * 40;

            if (isPuddle) {
              r = 56;
              g = 38;
              b = 29;
              hVal = 72;
              roughVal = 11; // Mirror reflection (roughness ~0.043)
              aoVal = 190;
            } else if (rimBand) {
              r *= 0.78;
              g *= 0.76;
              b *= 0.80;
              roughVal = 48;
            }

            aImg.data[idx] = Math.max(0, Math.min(255, r));
            aImg.data[idx + 1] = Math.max(0, Math.min(255, g));
            aImg.data[idx + 2] = Math.max(0, Math.min(255, b));
            aImg.data[idx + 3] = 255;

            const hc = Math.max(0, Math.min(255, hVal));
            hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hc;
            hImg.data[idx + 3] = 255;

            const rc = Math.max(8, Math.min(245, roughVal));
            rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rc;
            rImg.data[idx + 3] = 255;

            const oc = Math.max(120, Math.min(255, aoVal));
            oImg.data[idx] = oImg.data[idx + 1] = oImg.data[idx + 2] = oc;
            oImg.data[idx + 3] = 255;
          }
        }

        aCtx.putImageData(aImg, 0, 0);
        hCtx.putImageData(hImg, 0, 0);
        rCtx.putImageData(rImg, 0, 0);
        oCtx.putImageData(oImg, 0, 0);
      },
    });
  }

  /**
   * Ready-to-use Hand-Inked Painterly Timber Plank PBR Material
   */
  createPainterlyWoodMaterial(baseHex = '#B68958', repeat = [2, 2]) {
    const baseCol = new THREE.Color(baseHex);
    const br = Math.round(baseCol.r * 255);
    const bg = Math.round(baseCol.g * 255);
    const bb = Math.round(baseCol.b * 255);

    return this.createMultiMapMaterial({
      size: 512,
      repeat,
      roughness: 0.74,
      clearcoat: 0.08,
      normalScale: 0.80,
      paintMaps(aCtx, hCtx, rCtx, oCtx, s) {
        const aImg = aCtx.createImageData(s, s);
        const hImg = hCtx.createImageData(s, s);
        const rImg = rCtx.createImageData(s, s);
        const oImg = oCtx.createImageData(s, s);

        for (let y = 0; y < s; y++) {
          const plankIdx = Math.floor((y / s) * 4);
          const plankLocalY = ((y / s) * 4) % 1;
          const isSeam = plankLocalY < 0.045 || plankLocalY > 0.955;

          for (let x = 0; x < s; x++) {
            const grain = fbm2D((x / s) * 4 + plankIdx * 3.1, (y / s) * 28, 3);
            const idx = (y * s + x) * 4;

            let mul = 0.86 + grain * 0.28;
            let hVal = 128 + (grain - 0.5) * 55;
            let rVal = 185 + (grain - 0.5) * 40;
            let aoVal = 240;

            if (isSeam) {
              mul = 0.28; // Hand-inked plank groove
              hVal = 40;
              rVal = 235;
              aoVal = 110;
            }

            aImg.data[idx] = Math.min(255, br * mul);
            aImg.data[idx + 1] = Math.min(255, bg * mul);
            aImg.data[idx + 2] = Math.min(255, bb * mul);
            aImg.data[idx + 3] = 255;

            hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = Math.max(0, Math.min(255, hVal));
            hImg.data[idx + 3] = 255;

            rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = Math.max(0, Math.min(255, rVal));
            rImg.data[idx + 3] = 255;

            oImg.data[idx] = oImg.data[idx + 1] = oImg.data[idx + 2] = aoVal;
            oImg.data[idx + 3] = 255;
          }
        }

        aCtx.putImageData(aImg, 0, 0);
        hCtx.putImageData(hImg, 0, 0);
        rCtx.putImageData(rImg, 0, 0);
        oCtx.putImageData(oImg, 0, 0);
      },
    });
  }

  _heightToNormalCanvas(heightCanvas, strength = 2.4) {
    const w = heightCanvas.width;
    const h = heightCanvas.height;
    const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext('2d');
    const outImg = outCtx.createImageData(w, h);
    const dst = outImg.data;

    const sample = (x, y) => {
      const wx = (x + w) % w;
      const wy = (y + h) % h;
      return src[(wy * w + wx) * 4] / 255;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
        const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const idx = (y * w + x) * 4;
        dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
        dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
        dst[idx + 3] = 255;
      }
    }
    outCtx.putImageData(outImg, 0, 0);
    return outCanvas;
  }

  addInkOutline(mesh, thickness = 1.022, color = STYLE_BIBLE.palette.ink) {
    const outlineMat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.BackSide,
    });
    const outline = new THREE.Mesh(mesh.geometry, outlineMat);
    outline.scale.setScalar(thickness);
    mesh.add(outline);
    this.outlines.push(outline);
    return outline;
  }

  setOutlinesVisible(visible) {
    this.outlines.forEach((o) => {
      o.visible = visible;
    });
  }

  addContactAO(parent, width, depth, y = 0.003, opacity = 0.42) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
    g.addColorStop(0, `rgba(22, 14, 18, ${opacity})`);
    g.addColorStop(1, 'rgba(22, 14, 18, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);

    const tex = new THREE.CanvasTexture(c);
    const geo = new THREE.PlaneGeometry(width, depth);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  }
}
