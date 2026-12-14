---
name: 2d-in-3d-shorts-director
description: Directs, scripts, and builds vertical 9:16 2.5D-in-3D animated short videos in Three.js using Style Bible v3.5. Use when creating scripts, beat-by-beat storyboards, or Three.js WebGL scenes featuring Hi-DPI modular 2.5D layered characters (1:3.2 head-to-height ratio, zero neck, pill torso, rubber-hose arms, pipe legs, light-responsive CanvasTexture face expressions) inside multi-map FBM PBR mid-poly 3D dioramas with EffectComposer bloom.
---

# 2D-in-3D Shorts Director (Style Bible v3.5)

Builds and directs vertical `9:16` (`1080x1920`, `30 FPS`) animated short films combining a **Hi-DPI Modular 2.5D Layered Billboard Character Rig** inside a **Multi-Map FBM Stylized PBR + Hand-Inked NPR 3D Diorama**.

## Reference Architecture

- `references/style-bible.json` — Complete 5-Layer Style Bible specification (JSON).
- `src/style-bible.js` — Exportable ES module constants, 60-30-10 living palette, easing curves, and rig ratios.
- `src/rig/CharacterRig25D.js` — Hi-DPI (`2x` supersampled) layered 2.5D character builder (`1:3.2` ratio, zero neck, pill torso, UV-atlas rubber-hose arms, pipe legs, light-responsive `512x512` `CanvasTexture` face).
- `src/rig/ExpressionStateMachine.js` — Emotion controller (`neutral`, `shocked`, `angry`, `suspicious`, `panicked`, `happy`, `greedy`) with damped squash-and-stretch springs.
- `src/environment/PBRDioramaFactory.js` — FBM procedural Albedo + Normal + Roughness + Cavity AO generator (`createWetMudMaterial`, `createPainterlyWoodMaterial`) with clearcoat puddles and inverted-hull ink outlines.
- `src/environment/LightingAndSkyRig.js` — Warm-vs-Cool Golden Hour & Rim lighting with glowing sun halo, sharp-edged painterly sky dome, and distant atmospheric hill silhouettes.

## Core Design Rules

1. **Retention & Pacing (Layer 1):** Open on frame 0 with an immediate literal action and paradox hook (`0-3.5s`). Maintain `175-185 WPM` deadpan narration, `2.5-3.3` cuts per 10s, and end abruptly on a mechanical cutaway or comedic mic-drop with zero CTA.
2. **Modular 2.5D Character Rig (Layer 2):**
   - Ratio `1 : 3.2` head-to-total-height, large oval head attached directly onto a vertical pill-shaped torso (`~90%` head width) with **zero neck**.
   - Thin rubber-hose spline arms (`~14%` torso width, `85%-95%` torso height) with embedded shoulder pivots (zero gaps) and long straight black pipe legs (`110%-130%` torso height).
   - Human cream-to-brown skin tones (`warmCream`, `goldenTan`, `nusantaraBrown` — never paper-white `#FFFFFF` skin) with golden-hour rim crescent shading.
   - Light-responsive `512x512` `CanvasTexture` face layer driven by `ExpressionStateMachine` with emotion-triggered head/torso squash-and-stretch.
3. **Living 60-30-10 Color, FBM PBR & PostFX (Layer 2):** Hue-shift shadows cooler/deeper and highlights warmer; never use dead grey. Use `EffectComposer` + `UnrealBloomPass` + `OutputPass` (`ACESFilmic`), FBM procedural surface grain, and 4 volumetric depth layers.
4. **Camera & Captions (Layers 3 & 4):** Keep focal subjects in `35%-55%` vertical safe zone and ultra-bold rounded sentence-case captions (`#FFFFFF` fill, `#0B0B0D` stroke, `1-2` words per chunk, no karaoke highlight) at `72%-75%` height.
