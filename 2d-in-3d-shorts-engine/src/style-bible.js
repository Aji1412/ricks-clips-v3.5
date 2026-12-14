/**
 * STYLE BIBLE v3.5 — 2.5D-in-3D Living PBR Diorama Specification
 * Master configuration for Three.js vertical 9:16 animated shorts.
 */

export const STYLE_BIBLE = {
  id: '2.5d_in_3d_living_pbr_diorama_v3.5',

  format: {
    aspectRatio: 9 / 16,
    width: 1080,
    height: 1920,
    fps: 30,
    safeZones: {
      focalSubjectYPct: [0.35, 0.55],
      captionBandYPct: [0.72, 0.75],
      bottomUiClearancePct: 0.20,
    },
  },

  // 60-30-10 Living Color Palette (Hue-shifted shadows, zero dead grey)
  palette: {
    ink: '#1B1615',
    sweatCyan: '#7CD6FF',
    captionFill: '#FFFFFF',
    captionStroke: '#0B0B0D',

    skinTones: {
      warmCream: { lit: '#FFE0BE', base: '#F2C9A0', shadow: '#C98E68', ao: '#9C6245' },
      goldenTan: { lit: '#F0BD92', base: '#D89F72', shadow: '#A66A46', ao: '#7A462B' },
      nusantaraBrown: { lit: '#BD7F59', base: '#9F6442', shadow: '#6E3E26', ao: '#4B2717' },
    },

    atmosphere: {
      daySkyZenith: '#2860C2',
      daySkyHorizon: '#8EC5F2',
      goldenHorizon: '#F6C68E',
      cloudLit: '#FFF6E6',
      cloudShadow: '#6F7896',
      distantHillFar: '#5D80AD',
      distantHillNear: '#476A94',
      nightSkyZenith: '#111C38',
      nightSkyHorizon: '#223663',
    },

    structure: {
      municipalTeal: '#109A8E',
      municipalTealShadow: '#095F5C',
      terracottaBrick: '#C45D3B',
      terracottaShadow: '#7A3524',
      wetMud: '#6B442A',
      wetMudShadow: '#3D2417',
      tintedAsphalt: '#4B4852',
      tintedAsphaltShadow: '#282630',
      warmTimber: '#B68958',
      timberCrease: '#2C1E15',
    },

    accents: {
      focalYellow: '#FFD41F',
      focalYellowShadow: '#D49500',
      hiVisLime: '#C6F51D',
      signalCrimson: '#D92332',
      marqueeEmerald: '#18A85B',
    },

    lighting: {
      daySunKey: '#FFE4B5',
      daySunRim: '#FFD78A',
      coolSkyFill: '#5E7CA8',
      groundBounce: '#C87848',
      nightMoonKey: '#94B8E6',
      nightMoonRim: '#7AC8FF',
      practicalAmber: '#FFAE36',
    },
  },

  // Character Rig Proportions (v3.5 Standard)
  characterSpec: {
    headToTotalHeightRatio: 1 / 3.2,
    torsoWidthToHeadWidth: 0.90,
    armWidthToTorsoWidth: 0.14,
    armLengthToTorsoHeight: 0.90,
    legLengthToTorsoHeight: 1.22,
    neckGap: 0, // Head sits directly on pill torso
    outlinePx1080p: 6,
    zSublayers: {
      legs: -0.014,
      backHair: -0.009,
      torso: 0.0,
      arms: 0.007,
      headBase: 0.014,
      faceLayer: 0.020,
      headgear: 0.026,
    },
  },

  // PBR Material Presets
  materials: {
    puddleClearcoat: { roughness: 0.05, metalness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.05 },
    brushedMetal: { roughness: 0.22, metalness: 0.92, clearcoat: 0.25 },
    tactileWood: { roughness: 0.76, metalness: 0.02, clearcoat: 0.08 },
    wovenFabric: { roughness: 0.86, metalness: 0.0, sheen: 0.35 },
    cutawaySoil: { roughness: 0.90, metalness: 0.0 },
  },

  // Post-Processing Preset
  postProcessing: {
    toneMappingExposure: 1.06,
    bloomThreshold: 1.02,
    bloomStrength: 0.28,
    bloomRadius: 0.55,
  },

  // Motion & Easing Curves
  easing: {
    standardDolly: (t) => cubicBezier(0.42, 0.0, 0.20, 1.0, t),
    revealZoom: (t) => cubicBezier(0.16, 1.0, 0.30, 1.0, t),
    overshootPop: (t) => cubicBezier(0.34, 1.56, 0.64, 1.0, t),
  },

  squashStretch: {
    emotionImpulse: 0.16,
    springFrequency: 26.0,
    springDamping: 9.5,
    headFollowDelaySec: 0.04,
  },
};

export function cubicBezier(p1x, p1y, p2x, p2y, t) {
  const u = Math.max(0, Math.min(1, t));
  const cx = 3 * p1x;
  const bx = 3 * (p2x - p1x) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;

  let x = u;
  for (let i = 0; i < 6; i++) {
    const currentX = ((ax * x + bx) * x + cx) * x - u;
    const dx = (3 * ax * x + 2 * bx) * x + cx;
    if (Math.abs(dx) < 1e-6) break;
    x -= currentX / dx;
  }
  return ((ay * x + by) * x + cy) * x;
}
