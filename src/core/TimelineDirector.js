/**
 * TimelineDirector.js
 * Deterministic timeline engine v1.2:
 *  - Evaluates active shot, biome lighting, camera track, cross-dissolve veil
 *  - Supports global TTS/SRT/JSON captions override OR per-shot captions
 *  - Evaluates AudioBeatSync state (speech RMS, stepped mouth, BPM beat pulse)
 *  - Passes audioState into CameraRig & shot onUpdate callbacks
 */

import { EASINGS } from './CameraRig.js';

export class TimelineDirector {
  constructor({ lighting, cameraRig, captionOverlay, audioSync = null, dissolveEl = null }) {
    this.lighting = lighting;
    this.cameraRig = cameraRig;
    this.captionOverlay = captionOverlay;
    this.audioSync = audioSync;
    this.dissolveEl = dissolveEl;

    this.shots = [];
    this.duration = 0;
    this.currentTime = 0;
    this.activeShotId = null;
    this.dissolveAlpha = 0;

    // Optional episode-wide caption array compiled by TranscriptSync
    this.globalCaptions = null;
    this.lastAudioState = null;
  }

  loadEpisode(episodeDef) {
    this.shots = episodeDef.shots || [];
    this.duration = this.shots.reduce((max, s) => Math.max(max, s.endSec), 0);
    this.activeShotId = null;
    this.evaluateAt(0);
  }

  setGlobalCaptions(captionsArray) {
    this.globalCaptions = Array.isArray(captionsArray) && captionsArray.length ? captionsArray : null;
  }

  getActiveShot(timeSec) {
    if (!this.shots.length) return null;
    const t = Math.max(0, Math.min(this.duration - 0.0001, timeSec));
    for (const s of this.shots) {
      if (t >= s.startSec && t < s.endSec) return s;
    }
    return this.shots[this.shots.length - 1];
  }

  _findActiveCaption(shot, localTime, globalTime) {
    if (this.globalCaptions) {
      for (const c of this.globalCaptions) {
        if (globalTime >= c.start && globalTime < c.end) {
          return { caption: c, elapsed: globalTime - c.start };
        }
      }
      return { caption: null, elapsed: 0 };
    }

    if (Array.isArray(shot.captions)) {
      for (const c of shot.captions) {
        if (localTime >= c.start && localTime < c.end) {
          return {
            caption: {
              ...c,
              start: shot.startSec + c.start,
              end: shot.startSec + c.end,
            },
            elapsed: localTime - c.start,
          };
        }
      }
    }
    return { caption: null, elapsed: 0 };
  }

  evaluateAt(timeSec, { isPlaying = false } = {}) {
    this.currentTime = Math.max(0, Math.min(this.duration, timeSec));
    const shot = this.getActiveShot(this.currentTime);
    if (!shot) return null;

    const shotDur = Math.max(0.001, shot.endSec - shot.startSec);
    const localTime = Math.max(0, this.currentTime - shot.startSec);
    const progress = Math.max(0, Math.min(1, localTime / shotDur));

    // Toggle shot scene group visibility
    if (this.activeShotId !== shot.id) {
      this.activeShotId = shot.id;
      for (const s of this.shots) {
        if (s.group) s.group.visible = s.id === shot.id;
      }
      if (shot.biome && this.lighting) {
        this.lighting.applyBiome(shot.biome);
      }
    }

    // 1. Evaluate active caption first (used for fallback syllable sync when no VO file uploaded)
    const { caption: activeCap, elapsed: capElapsed } = this._findActiveCaption(
      shot,
      localTime,
      this.currentTime
    );

    // 2. Evaluate Audio & Beat Sync state
    let audioState = null;
    if (this.audioSync) {
      audioState = this.audioSync.evaluateAt(this.currentTime, activeCap);
      this.audioSync.syncPlayback(this.currentTime, isPlaying, shot.sfxCues || [], shot.startSec);
    }
    this.lastAudioState = audioState;

    // 3. Update camera (with beat-synced FOV pulse)
    if (shot.camera && this.cameraRig) {
      this.cameraRig.evaluateTrack(shot.camera, progress, this.currentTime, audioState);
    }

    // 4. Update shot animation hook (with audioState for stepped mouth & beat bounce)
    if (typeof shot.onUpdate === 'function') {
      shot.onUpdate({
        globalTime: this.currentTime,
        localTime,
        progress,
        shot,
        audioState,
      });
    }

    // 5. Cross-dissolve veil near shot boundaries
    let alpha = 0;
    const dissolveDur = shot.crossDissolveSec ?? 0;
    if (dissolveDur > 0 && localTime > shotDur - dissolveDur) {
      alpha = (localTime - (shotDur - dissolveDur)) / dissolveDur;
    }
    if (shot.fadeInSec > 0 && localTime < shot.fadeInSec) {
      alpha = Math.max(alpha, 1 - localTime / shot.fadeInSec);
    }
    this.dissolveAlpha = Math.max(0, Math.min(1, alpha));
    if (this.dissolveEl) {
      this.dissolveEl.style.opacity = this.dissolveAlpha.toFixed(3);
    }

    // 6. Update 2D Caption Overlay with overshoot pop + subtle beat emphasis
    if (this.captionOverlay) {
      if (activeCap) {
        const popT = Math.min(1, capElapsed / 0.14);
        const beatBoost = audioState ? audioState.beatState.downbeatPulse * 0.035 * audioState.beatCameraPulse : 0;
        const popScale = 0.86 + 0.14 * EASINGS.overshoot(popT) + beatBoost;
        this.captionOverlay.setText(activeCap.text, popScale);
      } else {
        this.captionOverlay.setText('', 1.0);
      }
    }

    return { shot, localTime, progress, audioState };
  }

  /**
   * Exports all caption chunks, shot boundaries, and BPM markers as a clean JSON manifest
   * for Reaper, Premiere, CapCut, or external render scripts.
   */
  exportSyncManifest() {
    const captions = this.globalCaptions
      ? this.globalCaptions
      : this.shots.flatMap((s) =>
          (s.captions || []).map((c) => ({
            shotId: s.id,
            start: Number((s.startSec + c.start).toFixed(3)),
            end: Number((s.startSec + c.end).toFixed(3)),
            text: c.text,
          }))
        );

    return {
      engine: 'DioramaExplainerEngine',
      version: '1.2.0',
      durationSec: Number(this.duration.toFixed(3)),
      bpm: this.audioSync ? this.audioSync.bpm : 120,
      beatOffsetSec: this.audioSync ? this.audioSync.beatOffsetSec : 0,
      shots: this.shots.map((s) => ({
        id: s.id,
        label: s.label,
        biome: s.biome,
        startSec: s.startSec,
        endSec: s.endSec,
        sfxCues: s.sfxCues || [],
      })),
      captions,
    };
  }
}
