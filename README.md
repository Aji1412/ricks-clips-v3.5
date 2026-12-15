# Diorama Explainer Engine v1.3 (Three.js • No-Code JSON Scene Editor + Audio & TTS Beat Sync)

Create complete 9:16 stylized 2.5D-in-3D diorama explainer videos **purely from JSON**—without editing a single line of JavaScript.

## Quick Start (Zero Build Required)

```bash
# Node.js
npx serve . -l 5173

# or Python 3
python -m http.server 5173
```

Open `http://localhost:5173` in your browser.

---

## What's New in v1.3 (No-Code JSON Scene Editor)

- **`src/scenes/SetLibrary.js`**: 7 ready-to-use procedural 3D diorama sets (`prison_cell`, `ant_farm_cutaway`, `security_room`, `battlefield_mud`, `space_cabin`, `urban_street`, `empty_stage`) + 5 camera presets + JSON-driven signs and props (`car`, `taxi`, `gold_stack`, `barrel`, `crate`).
- **`src/scenes/EpisodeJsonCompiler.js`**: Hot-reloads any JSON episode into Three.js scenes, auto-computes cumulative shot start/end timestamps from `durationSec`, disposes old GPU buffers cleanly, and validates schema errors.
- **`src/scenes/templates/`**: 3 ready-to-load JSON episode templates (`ep01_prison_heist.json`, `ep02_space_flush.json`, `ep03_spike_effect.json`) complete with `storyBeat` Act & Bridging annotations.
- **Tab `JSON Editor` inside `index.html`**:
  - Visual Shot Inspector (add/duplicate/delete shots, change diorama set, biome, skin tone, pose, expression, hat, prop, and captions with instant 3D preview).
  - Raw JSON Editor with **Apply JSON**, **Import `.json`**, and **Download `.json`** so you can paste AI-generated episode JSON directly into the engine.

## Serial storytelling: Randi in Majapahit-era Java

`STORY_BIBLE.md` defines the original serial direction: Randi starts with practical problems in his fictional village, travels outward, returns to face the consequences, and repeats that geographic expansion at a wider scale. Each chapter contains 5-10 linked, self-contained stories designed for 1-3 minutes each. Raras is Randi's close partner and dry-humor counterweight.

The story bible separates research anchors from reconstruction and invention. Its fictional characters, village, disputes, and episode plots are not historical claims. The existing JSON episodes are engine demonstrations, not historical story canon; their sets and props should not be presented as Majapahit material culture without further research.
