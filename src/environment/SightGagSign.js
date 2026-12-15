/**
 * SightGagSign.js
 * Generates unspoken diegetic 3D signs baked right into the diorama scenery
 * (Style Bible Signature Quirk #1).
 */

import * as THREE from 'three';

export function buildSightGagSign({
  title = 'CAUTION - X-RAY',
  subtitle = 'KEEP HANDS OUT OF TUNNEL',
  bgHex = '#F5D033',
  textHex = '#15151A',
  width = 1.65,
  height = 0.75,
  withPost = true,
} = {}) {
  const group = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = textHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 484, 228);

  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px sans-serif';
  ctx.fillText(title, 256, 94);

  ctx.font = '700 28px sans-serif';
  ctx.fillText(subtitle, 256, 168);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.07),
    [
      new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }),
      new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.8 }),
    ]
  );
  board.castShadow = true;
  board.position.y = withPost ? 1.15 : 0;
  group.add(board);

  if (withPost) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.045, 1.15, 10),
      new THREE.MeshStandardMaterial({ color: 0x5c6470, metalness: 0.6, roughness: 0.4 })
    );
    post.position.y = 0.55;
    post.castShadow = true;
    group.add(post);
  }

  return group;
}
