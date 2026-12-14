# 2D-in-3D Shorts Engine (`Style Bible v3.5`)

A modular **Three.js WebGL template** and **AI Agent Skill (`SKILL.md`)** for producing vertical `9:16` (`1080x1920`) 2.5D-in-3D animated short videos with a Hi-DPI layered 2.5D character rig, expression state machine, FBM multi-map PBR diorama pipeline, and `EffectComposer` bloom post-processing.

## Repository Structure

```text
2d-in-3d-shorts-engine/
├── index.html                             # Vertical 9:16 starter stage + live emotion & shader tester
├── package.json                           # Three.js ES module configuration
├── SKILL.md                               # Reusable AI Agent Skill instructions
├── README.md                              # Setup & GitHub guide
├── .gitignore                             # Standard Node/OS/render ignore rules
├── references/
│   └── style-bible.json                   # Master 5-Layer Style Bible v3.5 (JSON)
└── src/
    ├── style-bible.js                     # Exportable JS Style Bible (palette, ratios, easing)
    ├── main.js                            # 4-layer volumetric starter scene + EffectComposer Bloom
    ├── rig/
    │   ├── CharacterRig25D.js             # Hi-DPI modular 2.5D character rig (1:3.2 ratio)
    │   └── ExpressionStateMachine.js      # Emotion state machine + squash-and-stretch springs
    └── environment/
        ├── PBRDioramaFactory.js           # FBM multi-map PBR generator + ink outlines + contact AO
        └── LightingAndSkyRig.js           # Warm-vs-Cool Golden Hour lighting + sun halo + distant hills
```

## Quick Start (Local Preview)

```bash
npx serve .
# or with Python:
python3 -m http.server 8080
```

## Push Directly to GitHub

```bash
cd 2d-in-3d-shorts-engine
git init
git add .
git commit -m "feat: add 2D-in-3D Shorts Engine and Style Bible v3.5 template"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<REPO_NAME>.git
git push -u origin main
```
