/**
 * CutawayBuilder.js
 * Builds the signature 3-layer Z-axis Ant-Farm / Dollhouse cutaway:
 *   Layer 1 (Y > 0, Z <= 0): Full 3D street with prison left, asphalt center, bank right.
 *   Layer 2 (Y <= 0, Z = 0): Extruded geological strata cutout mask (castShadow = false).
 *   Layer 3 (Y <= 0, Z < 0): 3D red-brick vertical shaft, U-trough tunnel, and glowing bank vault.
 */

import * as THREE from 'three';

function createStrataTexture() {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // 4 Geological layers from Style Bible
  const bands = [
    { y0: 0.00, y1: 0.16, color: '#B98B56' }, // Topsoil
    { y0: 0.16, y1: 0.42, color: '#F2D29B' }, // Cream Sand
    { y0: 0.42, y1: 0.72, color: '#DE7A48' }, // Orange Clay
    { y0: 0.72, y1: 1.00, color: '#B5B2C2' }, // Bedrock
  ];

  for (const b of bands) {
    ctx.fillStyle = b.color;
    ctx.fillRect(0, b.y0 * h, w, (b.y1 - b.y0) * h + 2);
  }

  // Stylized strata wave lines
  ctx.strokeStyle = 'rgba(40, 28, 22, 0.35)';
  ctx.lineWidth = 4;
  for (let i = 1; i < bands.length; i++) {
    const baseY = bands[i].y0 * h;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const y = baseY + Math.sin(x * 0.015 + i * 2) * 7;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Decorative pebbles & bedrock cracks (deterministic pseudo-random)
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 120; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.74;
    const rx = 4 + rand() * 11;
    const ry = 3 + rand() * 6;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,236,0.55)' : 'rgba(90,56,34,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bedrock fractures
  ctx.strokeStyle = 'rgba(42, 40, 56, 0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const sx = rand() * w;
    const sy = h * 0.74 + rand() * h * 0.22;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rand() - 0.5) * 60, sy + (rand() - 0.5) * 30);
    ctx.lineTo(sx + (rand() - 0.5) * 90, sy + (rand() - 0.5) * 45);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function buildAntFarmCutaway() {
  const root = new THREE.Group();
  root.name = 'AntFarmCutaway';

  const W = 11.0;
  const H = 4.6;

  // =========================================================
  // LAYER 2: Z = 0 Front Geological Cutout Mask (with holes!)
  // =========================================================
  const outer = new THREE.Shape();
  outer.moveTo(-W / 2, 0);
  outer.lineTo(W / 2, 0);
  outer.lineTo(W / 2, -H);
  outer.lineTo(-W / 2, -H);
  outer.closePath();

  // Combined L-shaped tunnel + vertical shaft + vault cavity cutout
  const cavityHole = new THREE.Path();
  // Vertical prison shaft on left (x: -3.2 to -2.2, y: -0.25 to -2.85)
  // -> Horizontal tunnel (x: -2.2 to 1.4, y: -2.85 to -1.95)
  // -> Bank vault room on right (x: 1.4 to 4.1, y: -2.95 to -0.35)
  cavityHole.moveTo(-3.2, -0.22);
  cavityHole.lineTo(-2.25, -0.22);
  cavityHole.lineTo(-2.25, -1.95);
  cavityHole.lineTo(1.35, -1.95);
  cavityHole.lineTo(1.35, -0.32);
  cavityHole.lineTo(4.05, -0.32);
  cavityHole.lineTo(4.05, -2.95);
  cavityHole.lineTo(-3.2, -2.95);
  cavityHole.closePath();
  outer.holes.push(cavityHole);

  const maskGeo = new THREE.ShapeGeometry(outer, 4);
  // Normalize UVs cleanly across [-W/2..W/2] x [-H..0]
  const pos = maskGeo.attributes.position;
  const uv = maskGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + W / 2) / W;
    const v = 1.0 - (-pos.getY(i)) / H;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;

  const strataMat = new THREE.MeshStandardMaterial({
    map: createStrataTexture(),
    roughness: 0.9,
    metalness: 0.0,
  });

  const frontMask = new THREE.Mesh(maskGeo, strataMat);
  frontMask.position.z = 0.02;
  frontMask.castShadow = false; // Crucial: never block interior lighting!
  frontMask.receiveShadow = true;
  root.add(frontMask);

  // Dark cutaway rim outline around the hole edge for comic readability
  const rimPoints = cavityHole.getPoints().map((p) => new THREE.Vector3(p.x, p.y, 0.04));
  rimPoints.push(rimPoints[0].clone());
  const rimLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(rimPoints),
    new THREE.LineBasicMaterial({ color: 0x15151a })
  );
  root.add(rimLine);

  // =========================================================
  // LAYER 3: Z < 0 Underground 3D Cavity (Shaft, Tunnel, Vault)
  // =========================================================
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x8e4234, roughness: 0.88 });
  const dirtCavityMat = new THREE.MeshStandardMaterial({ color: 0x4f3524, roughness: 0.95 });
  const vaultWallMat = new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.65, metalness: 0.25 });

  // Back wall behind entire cutout
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 3.2), dirtCavityMat);
  backWall.position.set(0.3, -1.65, -1.65);
  backWall.receiveShadow = true;
  root.add(backWall);

  // Vertical red-brick shaft walls
  const shaftBack = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.75, 0.14), brickMat);
  shaftBack.position.set(-2.72, -1.55, -1.45);
  root.add(shaftBack);

  // Tunnel floor (where character crawls)
  const tunnelFloor = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 1.8), dirtCavityMat);
  tunnelFloor.position.set(0.4, -3.02, -0.85);
  tunnelFloor.receiveShadow = true;
  root.add(tunnelFloor);

  // Tunnel ceiling
  const tunnelCeil = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.18, 1.7), dirtCavityMat);
  tunnelCeil.position.set(-0.45, -1.88, -0.85);
  root.add(tunnelCeil);

  // Bank vault interior chamber (right side)
  const vaultBack = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.75, 0.16), vaultWallMat);
  vaultBack.position.set(2.7, -1.62, -1.52);
  vaultBack.receiveShadow = true;
  root.add(vaultBack);

  const vaultFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.14, 1.65),
    new THREE.MeshStandardMaterial({ color: 0x2e3745, roughness: 0.45, metalness: 0.2 })
  );
  vaultFloor.position.set(2.7, -2.92, -0.82);
  vaultFloor.receiveShadow = true;
  root.add(vaultFloor);

  // Oversized round steel bank vault door inside vault
  const vaultDoor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 0.16, 24),
    new THREE.MeshStandardMaterial({ color: 0x8b98a8, metalness: 0.85, roughness: 0.25 })
  );
  vaultDoor.rotation.x = Math.PI * 0.5;
  vaultDoor.position.set(2.7, -1.65, -1.36);
  root.add(vaultDoor);

  const vaultWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.045, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.18 })
  );
  vaultWheel.position.set(2.7, -1.65, -1.24);
  root.add(vaultWheel);

  // Gold bars & cash stacks inside vault
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 0.85, roughness: 0.22 });
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3 - r; c++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.22), goldMat);
      bar.position.set(3.25 + c * 0.36 + r * 0.16, -2.76 + r * 0.16, -0.75);
      bar.castShadow = true;
      root.add(bar);
    }
  }

  // Practical warm interior lights (no harsh cutoff, brightens crawling character)
  const tunnelGlow = new THREE.PointLight(0xff9f1c, 3.6, 5.5, 1.5);
  tunnelGlow.position.set(-1.1, -2.3, -0.4);
  root.add(tunnelGlow);

  const vaultLight = new THREE.PointLight(0xfff1c4, 4.2, 6.0, 1.4);
  vaultLight.position.set(2.7, -0.8, -0.5);
  root.add(vaultLight);

  // =========================================================
  // LAYER 1: Y > 0 Full 3D Perspective Street (Above Ground)
  // =========================================================
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(11.0, 0.16, 12.0),
    new THREE.MeshStandardMaterial({ color: 0x4b5159, roughness: 0.88 })
  );
  road.position.set(0, -0.06, -6.0);
  road.receiveShadow = true;
  root.add(road);

  // Road dashed lines receding into -Z
  const dashMat = new THREE.MeshStandardMaterial({ color: 0xf5d033, roughness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.9), dashMat);
    dash.position.set(-0.35, 0.03, -1.0 - i * 1.8);
    root.add(dash);
  }

  // Left building: Prison block
  const prisonBlock = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.4, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x5c6d7a, roughness: 0.85 })
  );
  prisonBlock.position.set(-3.4, 1.7, -2.5);
  prisonBlock.castShadow = true;
  prisonBlock.receiveShadow = true;
  root.add(prisonBlock);

  // Prison barred window
  const cellWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.65, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x18222e, roughness: 0.9 })
  );
  cellWindow.position.set(-3.1, 2.2, -0.38);
  root.add(cellWindow);

  // Right building: Classical Bank facade
  const bankBlock = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 3.6, 4.2),
    new THREE.MeshStandardMaterial({ color: 0xd8cbb8, roughness: 0.8 })
  );
  bankBlock.position.set(2.9, 1.8, -2.5);
  bankBlock.castShadow = true;
  bankBlock.receiveShadow = true;
  root.add(bankBlock);

  // Bank columns
  const colGeo = new THREE.CylinderGeometry(0.14, 0.16, 2.6, 12);
  const colMat = new THREE.MeshStandardMaterial({ color: 0xeee6d8, roughness: 0.75 });
  for (let i = 0; i < 3; i++) {
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(1.75 + i * 1.15, 1.3, -0.25);
    col.castShadow = true;
    root.add(col);
  }

  // Bank pediment roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 1.0, 4),
    new THREE.MeshStandardMaterial({ color: 0xb9aa96, roughness: 0.8 })
  );
  roof.rotation.y = Math.PI * 0.25;
  roof.position.set(2.9, 4.05, -2.5);
  root.add(roof);

  return {
    root,
    tunnelGlow,
    vaultWheel,
  };
}
