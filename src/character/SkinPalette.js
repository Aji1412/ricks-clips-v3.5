/**
 * SkinPalette.js
 * Calibrated cream & brown skin tone tokens for Three.js ACESFilmicToneMapping.
 * Ensures facial ink (#15151A) stays legible across daylight, prison, and sci-fi lighting.
 */

export const SKIN_PALETTE = {
  cream_light: {
    key: 'cream_light',
    label: 'Krem Terang',
    base: 0xf6dec2,
    baseHex: '#F6DEC2',
    shadow: 0xd8b28e,
    rim: 0xfff0dc,
    requireWhiteSclera: false,
  },
  cream_warm: {
    key: 'cream_warm',
    label: 'Krem Hangat',
    base: 0xe8c39e,
    baseHex: '#E8C39E',
    shadow: 0xc4946a,
    rim: 0xf7dbc0,
    requireWhiteSclera: false,
  },
  brown_tan: {
    key: 'brown_tan',
    label: 'Coklat Sawo Matang',
    base: 0xc68b59,
    baseHex: '#C68B59',
    shadow: 0x966138,
    rim: 0xdfa878,
    requireWhiteSclera: false,
  },
  brown_deep: {
    key: 'brown_deep',
    label: 'Coklat Gelap',
    base: 0x8d5524,
    baseHex: '#8D5524',
    shadow: 0x5e3614,
    rim: 0xb0723c,
    requireWhiteSclera: true,
  },
};

export const INK_HEX = '#15151A';
export const INK_COLOR = 0x15151a;
export const LIMB_CHARCOAL_COLOR = 0x1a1614;
export const SCLERA_HEX = '#F8F6F0';
export const SWEAT_HEX = '#8CD8F8';

export function getSkinToken(skinKey = 'cream_warm') {
  return SKIN_PALETTE[skinKey] || SKIN_PALETTE.cream_warm;
}

export function listSkinKeys() {
  return Object.keys(SKIN_PALETTE);
}
