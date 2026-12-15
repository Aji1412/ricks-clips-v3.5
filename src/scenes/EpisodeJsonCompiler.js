/**
 * EpisodeJsonCompiler.js
 * Compiles a pure JSON Episode Specification into a live Three.js Episode
 * ready for TimelineDirector — zero JavaScript coding required!
 */

import * as THREE from 'three';
import { StylizedCharacter } from '../character/CharacterBuilder.js';
import { buildDioramaSet, CAMERA_PRESETS, parseColorHex } from './SetLibrary.js';

export function validateEpisodeJson(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Root JSON harus berupa objek episode.');
  }
  if (!Array.isArray(data.shots) || data.shots.length === 0) {
    throw new Error('JSON harus memiliki minimal 1 item di dalam array "shots".');
  }
  data.shots.forEach((s, idx) => {
    if (!s.id) throw new Error(`Shot #${idx + 1} wajib memiliki "id".`);
    const dur = Number(s.durationSec ?? (s.endSec - s.startSec));
    if (!Number.isFinite(dur) || dur <= 0.2) {
      throw new Error(`Shot "${s.id}" memiliki durasi tidak valid (minimal 0.2 detik).`);
    }
  });
  return true;
}

/**
 * Normalizes shot startSec/endSec automatically from durationSec so editors
 * never have to recalculate cumulative timestamps manually!
 */
export function normalizeEpisodeTimings(rawData) {
  const clone = JSON.parse(JSON.stringify(rawData));
  let cursor = 0;
  clone.shots = (clone.shots || []).map((s, idx) => {
    const dur = Number(s.durationSec ?? (s.endSec - s.startSec) ?? 3.5);
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number((cursor + dur).toFixed(3));
    cursor = endSec;
    return {
      ...s,
      id: s.id || `shot_${idx + 1}`,
      durationSec: Number(dur.toFixed(3)),
      startSec,
      endSec,
    };
  });
  return clone;
}

/**
 * Compiles normalized JSON episode into Three.js SceneGroups + runtime shots[]
 */
export function compileEpisodeFromJson(rawData, parentScene) {
  validateEpisodeJson(rawData);
  const spec = normalizeEpisodeTimings(rawData);

  const episodeRoot = new THREE.Group();
  episodeRoot.name = `Episode_${spec.title || 'Custom'}`;
  parentScene.add(episodeRoot);

  const allCharacters = [];
  const allSets = [];

  const runtimeShots = spec.shots.map((sDef, idx) => {
    const shotGroup = new THREE.Group();
    shotGroup.name = sDef.id;
    episodeRoot.add(shotGroup);

    // 1. Build Environment Set from JSON
    const setInstance = buildDioramaSet(sDef.set || { type: 'prison_cell' });
    shotGroup.add(setInstance.group);
    allSets.push(setInstance);

    // 2. Build Characters from JSON
    const charEntries = (sDef.characters || []).map((cDef, cIdx) => {
      const char = new StylizedCharacter({
        name: cDef.name || `Char_${idx}_${cIdx}`,
        skin: cDef.skin || 'cream_warm',
        outfitColor: parseColorHex(cDef.outfitColor, 0xe67e22),
        limbColorMode: cDef.limbColorMode || 'charcoal',
        hat: cDef.hat || 'none',
        rightProp: cDef.rightProp || 'none',
        leftProp: cDef.leftProp || 'none',
        expression: cDef.expression || 'neutral',
      });

      const posFrom = Array.isArray(cDef.posFrom) ? cDef.posFrom : (Array.isArray(cDef.pos) ? cDef.pos : [0, 0, 0]);
      const posTo = Array.isArray(cDef.posTo) ? cDef.posTo : posFrom;

      char.root.position.set(...posFrom);
      char.root.rotation.y = cDef.rotY ?? 0;
      char.root.scale.setScalar(cDef.scale ?? 1.0);
      shotGroup.add(char.root);
      allCharacters.push(char);

      return { char, def: cDef, posFrom, posTo };
    });

    // 3. Resolve Camera Preset + Overrides
    const preset = CAMERA_PRESETS[sDef.cameraPreset] || {};
    const cameraTrack = {
      ...preset,
      ...(sDef.camera || {}),
    };

    return {
      id: sDef.id,
      label: sDef.label || `Shot ${idx + 1}`,
      startSec: sDef.startSec,
      endSec: sDef.endSec,
      biome: sDef.biome || 'institutional',
      storyBeat: sDef.storyBeat || {
        act: `ACT_${Math.min(4, idx + 1)}`,
        bridgeType: 'HARD_CUT',
        bridgeNote: '',
      },
      fadeInSec: sDef.fadeInSec ?? 0,
      crossDissolveSec: sDef.crossDissolveSec ?? 0,
      camera: cameraTrack,
      sfxCues: sDef.sfxCues || [],
      captions: sDef.captions || [],
      group: shotGroup,
      onUpdate({ localTime, progress, audioState }) {
        setInstance.update(localTime, progress);
        for (const entry of charEntries) {
          const { char, def, posFrom, posTo } = entry;

          // Expression swap at timestamp
          let activeExpr = def.expression || 'neutral';
          if (def.expressionAfter && localTime >= def.expressionAfter.atSec) {
            activeExpr = def.expressionAfter.expression;
          }
          char.setExpression(activeExpr);

          // Pose swap at timestamp
          let activePose = def.pose || 'idle';
          if (def.poseAfter && localTime >= def.poseAfter.atSec) {
            activePose = def.poseAfter.pose;
          }

          // Only apply TTS mouth sync if character has talkSync enabled (default true for first char)
          const useAudio = def.talkSync === false ? null : audioState;
          char.applyPose(activePose, localTime, useAudio);

          // Linear path interpolation posFrom -> posTo
          if (posFrom !== posTo) {
            char.root.position.set(
              THREE.MathUtils.lerp(posFrom[0], posTo[0], progress),
              THREE.MathUtils.lerp(posFrom[1], posTo[1], progress),
              THREE.MathUtils.lerp(posFrom[2], posTo[2], progress)
            );
          }
        }
      },
    };
  });

  // Only show first shot initially
  runtimeShots.forEach((s, i) => {
    s.group.visible = i === 0;
  });

  return {
    title: spec.title || 'Custom Episode',
    bpm: spec.bpm || 122,
    spec,
    root: episodeRoot,
    shots: runtimeShots,
    dispose() {
      allCharacters.forEach((c) => c.dispose());
      allSets.forEach((s) => s.dispose());
      parentScene.remove(episodeRoot);
    },
  };
}
