import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { STYLE_BIBLE } from './style-bible.js';
import { CharacterRig25D } from './rig/CharacterRig25D.js';
import { EXPRESSIONS } from './rig/ExpressionStateMachine.js';
import { PBRDioramaFactory, fbm2D } from './environment/PBRDioramaFactory.js';
import { LightingAndSkyRig } from './environment/LightingAndSkyRig.js';

// 1. Renderer Setup (ACES Filmic + Soft Shadows)
const container = document.getElementById('stage-container');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = STYLE_BIBLE.postProcessing.toneMappingExposure;
container.appendChild(renderer.domElement);

// 2. Scene & 9:16 Vertical Camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, STYLE_BIBLE.format.aspectRatio, 0.1, 100);
camera.position.set(0.15, 1.48, 4.65);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.05, 1.02, 0);
controls.enableDamping = true;

// 3. Post-Processing Pipeline (RenderPass + Selective UnrealBloom + ACES OutputPass)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(container.clientWidth, container.clientHeight),
  STYLE_BIBLE.postProcessing.bloomStrength,
  STYLE_BIBLE.postProcessing.bloomRadius,
  STYLE_BIBLE.postProcessing.bloomThreshold
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

// 4. Layer 1 & Lighting: Painterly Sky Dome + Sun Halo + Distant Hills + Warm-vs-Cool Rig
new LightingAndSkyRig(scene, renderer);

// 5. Layer 2: Multi-Map PBR Diorama Stage (Organic Wet Mud Courtyard + Beveled Props)
const pbr = new PBRDioramaFactory(renderer);

// Sculpted organic courtyard ground with FBM wet mud & mirror puddles
const groundGeo = new THREE.PlaneGeometry(24, 24, 48, 48);
groundGeo.rotateX(-Math.PI / 2);
const gPos = groundGeo.attributes.position;
for (let i = 0; i < gPos.count; i++) {
  const x = gPos.getX(i);
  const z = gPos.getZ(i);
  const distFromCenter = Math.hypot(x, z);
  // Keep central character stage level while gently undulating outer terrain
  const mask = Math.min(1, Math.max(0, (distFromCenter - 2.2) / 5.0));
  const h = (fbm2D(x * 0.35 + 4.0, z * 0.35 + 2.0, 3) - 0.5) * 0.45 * mask;
  gPos.setY(i, h);
}
groundGeo.computeVertexNormals();

const groundMat = pbr.createWetMudMaterial([5, 5]);
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.receiveShadow = true;
scene.add(ground);

// Midground Architectural Diorama Set (Municipal Teal + Terracotta Roof + Hand-Inked Timber)
const tealWallMat = pbr.createMultiMapMaterial({
  size: 512,
  repeat: [2, 2],
  roughness: 0.72,
  normalScale: 0.75,
  paintMaps(aCtx, hCtx, rCtx, oCtx, s) {
    aCtx.fillStyle = STYLE_BIBLE.palette.structure.municipalTeal;
    aCtx.fillRect(0, 0, s, s);
    // Subtle plaster texture + base dampness gradient
    for (let y = 0; y < s; y += 4) {
      for (let x = 0; x < s; x += 4) {
        const n = fbm2D((x / s) * 12, (y / s) * 12, 3);
        const shade = 0.88 + n * 0.22;
        aCtx.fillStyle = `rgba(255, 240, 215, ${(shade - 0.95) * 0.35})`;
        aCtx.fillRect(x, y, 4, 4);
        const hv = Math.round(115 + n * 40);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.fillRect(x, y, 4, 4);
      }
    }
    // Horizontal architectural trim seams
    aCtx.strokeStyle = STYLE_BIBLE.palette.structure.municipalTealShadow;
    aCtx.lineWidth = 8;
    [128, 256, 384].forEach((y) => {
      aCtx.beginPath(); aCtx.moveTo(0, y); aCtx.lineTo(s, y); aCtx.stroke();
      hCtx.fillStyle = 'rgb(60,60,60)'; hCtx.fillRect(0, y - 4, s, 8);
      oCtx.fillStyle = 'rgb(135,135,135)'; oCtx.fillRect(0, y - 4, s, 8);
    });
  },
});

const roofMat = pbr.createPainterlyWoodMaterial(STYLE_BIBLE.palette.structure.terracottaBrick, [3, 2]);
const timberMat = pbr.createPainterlyWoodMaterial(STYLE_BIBLE.palette.structure.warmTimber, [2, 2]);
const brassMat = new THREE.MeshPhysicalMaterial({
  color: STYLE_BIBLE.palette.accents.focalYellow,
  metalness: 0.92,
  roughness: 0.20,
  clearcoat: 0.4,
});

// Stylized Kiosk / Diorama Building on Left Midground
const buildingGroup = new THREE.Group();
buildingGroup.position.set(-1.35, 0, -1.15);
buildingGroup.rotation.y = 0.32;
scene.add(buildingGroup);

const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.45, 1.35), tealWallMat);
bodyMesh.position.y = 0.725;
bodyMesh.castShadow = true;
bodyMesh.receiveShadow = true;
pbr.addInkOutline(bodyMesh, 1.016);
buildingGroup.add(bodyMesh);

const roofGeo = new THREE.ConeGeometry(1.38, 0.68, 4);
roofGeo.rotateY(Math.PI / 4);
const roofMesh = new THREE.Mesh(roofGeo, roofMat);
roofMesh.position.y = 1.78;
roofMesh.castShadow = true;
pbr.addInkOutline(roofMesh, 1.022);
buildingGroup.add(roofMesh);
pbr.addContactAO(buildingGroup, 2.1, 1.8, 0.004, 0.48);

// Timber Post-and-Rail Fence + Brushed Brass Beacon Prop
const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.95, 10);
[-0.4, 0.9, 1.85].forEach((px, idx) => {
  const post = new THREE.Mesh(postGeo, timberMat);
  post.position.set(px, 0.475, -1.55 + idx * 0.12);
  post.castShadow = true;
  pbr.addInkOutline(post, 1.04);
  pbr.addContactAO(scene, 0.28, 0.28, 0.003, 0.38);
  scene.add(post);
});

const brassOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 16), brassMat);
brassOrb.position.set(-0.4, 1.04, -1.55);
brassOrb.castShadow = true;
pbr.addInkOutline(brassOrb, 1.04);
scene.add(brassOrb);

// 6. Layer 3: Hi-DPI Modular 2.5D Layered Billboard Protagonist
const heroCharacter = new CharacterRig25D({
  name: 'Protagonist',
  height: 1.72,
  skinTone: STYLE_BIBLE.palette.skinTones.warmCream,
  outfitPrimary: '#24324D',
  outfitSecondary: STYLE_BIBLE.palette.accents.focalYellow,
  hairColor: '#1B1615',
  initialEmotion: 'neutral',
  maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
});
heroCharacter.root.position.set(0.32, 0, 0.28);
scene.add(heroCharacter.root);

// 7. Layer 4: Foreground Framing Silhouette & Floating Golden Dust Motes
const fgBeamMat = new THREE.MeshStandardMaterial({
  color: '#241814',
  roughness: 0.9,
});
const fgPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.6, 10), fgBeamMat);
fgPostL.position.set(-1.38, 1.1, 2.35);
fgPostL.rotation.z = -0.06;
scene.add(fgPostL);

const dustCount = 48;
const dustGeo = new THREE.BufferGeometry();
const dustPositions = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  dustPositions[i * 3] = (Math.random() - 0.5) * 4.5;
  dustPositions[i * 3 + 1] = 0.25 + Math.random() * 2.2;
  dustPositions[i * 3 + 2] = (Math.random() - 0.3) * 3.5;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dustMat = new THREE.PointsMaterial({
  color: 0xffe4a8,
  size: 0.032,
  transparent: true,
  opacity: 0.65,
});
const dustParticles = new THREE.Points(dustGeo, dustMat);
scene.add(dustParticles);

// 8. Interactive Studio UI Wiring
const btnContainer = document.getElementById('emotion-buttons');
EXPRESSIONS.forEach((emotion) => {
  const btn = document.createElement('button');
  btn.textContent = emotion;
  btn.onclick = () => {
    heroCharacter.setEmotion(emotion, true);
    heroCharacter.setArmPose(
      emotion === 'shocked' || emotion === 'panicked' ? 2 : emotion === 'angry' ? 1 : 0,
      emotion === 'suspicious' ? 3 : 0
    );
    document.getElementById('caption-box').textContent = `State: ${emotion}`;
  };
  btnContainer.appendChild(btn);
});

const bloomBtn = document.getElementById('toggle-bloom');
if (bloomBtn) {
  bloomBtn.onclick = () => {
    bloomPass.enabled = !bloomPass.enabled;
    bloomBtn.textContent = `Bloom PostFX: ${bloomPass.enabled ? 'ON' : 'OFF'}`;
  };
}

const inkBtn = document.getElementById('toggle-ink');
let outlinesOn = true;
if (inkBtn) {
  inkBtn.onclick = () => {
    outlinesOn = !outlinesOn;
    pbr.setOutlinesVisible(outlinesOn);
    inkBtn.textContent = `3D Ink Outlines: ${outlinesOn ? 'ON' : 'OFF'}`;
  };
}

// 9. Render Loop
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  controls.update();
  heroCharacter.update(dt, camera);

  // Subtle floating motion on Layer 4 golden dust particles
  dustParticles.position.y = Math.sin(t * 0.7) * 0.05;
  dustParticles.rotation.y = t * 0.03;

  composer.render();
}
animate();

window.addEventListener('resize', () => {
  const w = container.clientWidth;
  const h = container.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});
