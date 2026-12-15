/**
 * PuddleTerrain.js
 * Two-layer battlefield mud & glossy puddle system:
 *   1) Displaced matte mud terrain (roughness 0.86) with depressed craters
 *   2) Flat reflective water plane (roughness 0.05, metalness 0.16) intersecting the depressions
 */

import * as THREE from 'three';

export function buildPuddleTerrain({ size = 14, segments = 48, waterLevel = -0.06 } = {}) {
  const group = new THREE.Group();
  group.name = 'PuddleTerrain';

  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI * 0.5);

  const pos = geo.attributes.position;
  const colors = [];
  const cHigh = new THREE.Color(0x6b4b38);
  const cLow = new THREE.Color(0x3a2519);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Organic hills + depressed puddle basins
    const wave =
      Math.sin(x * 0.7) * Math.cos(z * 0.65) * 0.16 +
      Math.sin(x * 1.7 + z * 1.2) * 0.06;

    // Keep character staging center mildly flat with nearby puddles
    const crater1 = Math.exp(-((x - 1.3) ** 2 + (z - 0.8) ** 2) * 0.9) * -0.22;
    const crater2 = Math.exp(-((x + 1.5) ** 2 + (z + 0.6) ** 2) * 0.7) * -0.26;
    const y = wave + crater1 + crater2;

    pos.setY(i, y);

    const t = THREE.MathUtils.clamp((y + 0.25) / 0.45, 0, 1);
    tmp.copy(cLow).lerp(cHigh, t);
    colors.push(tmp.r, tmp.g, tmp.b);
  }

  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mudMesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  mudMesh.receiveShadow = true;
  group.add(mudMesh);

  // Glossy intersecting puddle sheet
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({
      color: 0x4b5c6b,
      roughness: 0.05,
      metalness: 0.18,
      envMapIntensity: 1.8,
      transparent: true,
      opacity: 0.82,
    })
  );
  waterMesh.rotation.x = -Math.PI * 0.5;
  waterMesh.position.y = waterLevel;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  return { group, mudMesh, waterMesh };
}
