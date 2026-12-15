/**
 * CameraRig.js
 * 9:16 PerspectiveCamera controller supporting cubic-bezier tracks,
 * cutaway narrow FOV transitions, subtle anti-static drift, deterministic impact shake,
 * and v1.2 BPM beat-synced micro FOV punch.
 */

import * as THREE from 'three';

export function cubicBezier(t, p1x, p1y, p2x, p2y) {
  const clamped = Math.max(0, Math.min(1, t));
  let u = clamped;
  for (let i = 0; i < 6; i++) {
    const inv = 1 - u;
    const x = 3 * inv * inv * u * p1x + 3 * inv * u * u * p2x + u * u * u;
    const dx = 3 * inv * inv * p1x + 6 * inv * u * (p2x - p1x) + 3 * u * u * (1 - p2x);
    if (Math.abs(dx) < 1e-5) break;
    u -= (x - clamped) / dx;
    u = Math.max(0, Math.min(1, u));
  }
  const inv = 1 - u;
  return 3 * inv * inv * u * p1y + 3 * inv * u * u * p2y + u * u * u;
}

export const EASINGS = {
  linear: (t) => t,
  smooth: (t) => cubicBezier(t, 0.25, 0.1, 0.25, 1.0),
  snappy: (t) => cubicBezier(t, 0.18, 0.88, 0.22, 1.0),
  overshoot: (t) => cubicBezier(t, 0.34, 1.56, 0.64, 1.0),
};

export class CameraRig {
  constructor(aspect = 9 / 16) {
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 120);
    this.camera.position.set(0, 1.6, 5.2);
    this.target = new THREE.Vector3(0, 1.0, 0);
    this.camera.lookAt(this.target);
  }

  evaluateTrack(track, localProgress, globalTimeSec, audioState = null) {
    const easeFn = EASINGS[track.easing || 'smooth'] || EASINGS.smooth;
    const e = easeFn(localProgress);

    const posFrom = track.posFrom || [0, 1.6, 5.0];
    const posTo = track.posTo || posFrom;
    const lookFrom = track.lookAtFrom || [0, 1.0, 0];
    const lookTo = track.lookAtTo || lookFrom;

    const px = THREE.MathUtils.lerp(posFrom[0], posTo[0], e);
    const py = THREE.MathUtils.lerp(posFrom[1], posTo[1], e);
    const pz = THREE.MathUtils.lerp(posFrom[2], posTo[2], e);

    const lx = THREE.MathUtils.lerp(lookFrom[0], lookTo[0], e);
    const ly = THREE.MathUtils.lerp(lookFrom[1], lookTo[1], e);
    const lz = THREE.MathUtils.lerp(lookFrom[2], lookTo[2], e);

    // Anti-static subtle breathing drift
    const driftAmt = track.idleDrift ?? 0.03;
    const driftX = Math.sin(globalTimeSec * 1.1) * driftAmt;
    const driftY = Math.cos(globalTimeSec * 0.85) * driftAmt * 0.6;

    // Deterministic impact shake window
    let shakeX = 0;
    let shakeY = 0;
    if (track.shake && localProgress >= track.shake.start && localProgress <= track.shake.end) {
      const decay = 1 - (localProgress - track.shake.start) / Math.max(0.001, track.shake.end - track.shake.start);
      const amp = (track.shake.intensity ?? 0.12) * decay;
      shakeX = Math.sin(globalTimeSec * 67.0) * amp;
      shakeY = Math.cos(globalTimeSec * 83.0) * amp;
    }

    // v1.2 Beat-synced subtle camera pulse (downbeat FOV punch + tiny vertical bounce)
    let beatFovDelta = 0;
    let beatLiftY = 0;
    if (audioState && audioState.beatState && audioState.beatCameraPulse > 0) {
      const strength = (track.beatPulseScale ?? 1.0) * audioState.beatCameraPulse;
      beatFovDelta = -audioState.beatState.downbeatPulse * strength * 1.35;
      beatLiftY = audioState.beatState.downbeatPulse * strength * 0.035;
    }

    this.camera.position.set(px + driftX + shakeX, py + driftY + shakeY + beatLiftY, pz);
    this.target.set(lx + shakeX * 0.4, ly + shakeY * 0.4, lz);

    const fovStart = track.fovStart ?? 40;
    const fovEnd = track.fovEnd ?? fovStart;
    const nextFov = THREE.MathUtils.lerp(fovStart, fovEnd, e) + beatFovDelta;
    if (Math.abs(this.camera.fov - nextFov) > 0.01) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.lookAt(this.target);
  }
}
