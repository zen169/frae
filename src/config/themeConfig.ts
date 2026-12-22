/**
 * Central color palette for the cozy 2D room, HUD chrome, and 3D Freya template.
 * Edit values here to restyle the app without touching component logic.
 */
export const THEME_CONFIG = {
  desktopFrame: {
    outerBgTop: '#F3E3D2',
    outerBgBottom: '#E6CEB6',
    frameBorder: '#FFFFFF',
    frameShadow: 'rgba(94, 58, 32, 0.22)'
  },
  room: {
    wallTop: '#FFF6EC',
    wallBottom: '#F8E7D4',
    wainscotBg: '#F1D9C0',
    wainscotTrim: '#E2C09E',
    baseboard: '#D8B08A',
    floorTop: '#C99669',
    floorMid: '#BA8558',
    floorBottom: '#A67247',
    floorLine: '#8E5E38',
    windowFrame: '#FFFDF9',
    windowSill: '#EAD2B9',
    skyTop: '#BEE4FF',
    skyBottom: '#EBF8FF',
    sunColor: '#FFE599',
    cloudColor: '#FFFFFF',
    sunbeamColor: 'rgba(255, 241, 198, 0.26)',
    curtainPrimary: '#F7C9B6',
    curtainFold: '#E8AC96',
    rugOuter: '#F4A261',
    rugMid: '#FFE6CF',
    rugInner: '#E76F51',
    potColor: '#D47B56',
    potRim: '#C06845',
    plantDark: '#5A8F6B',
    plantLight: '#76AF83',
    frameWood: '#B98359',
    frameArtBg: '#FFF1E3',
    frameHeart: '#EE8B79',
    shadowColor: 'rgba(84, 48, 22, 0.24)',
    nightOverlay: 'rgba(24, 24, 54, 0.56)',
    nightSkyTop: '#1A2145',
    nightSkyBottom: '#354175',
    moonColor: '#FFF3BF',
    lampGlow: 'rgba(255, 214, 138, 0.28)'
  },
  hud: {
    surface: 'rgba(255, 251, 246, 0.9)',
    border: 'rgba(218, 179, 141, 0.58)',
    textPrimary: '#4A3121',
    textSecondary: '#8A6347',
    accentCoral: '#F07D62',
    accentHoney: '#F4B63F',
    accentMint: '#5CB08B',
    accentSky: '#68B2E8',
    accentLavender: '#8B79D9',
    xpTrack: '#F0DFCE',
    xpFill: '#F4A261',
    devBtnBg: '#FFF0DF',
    devBtnText: '#8C5835'
  },
  /** Matched to real puppy Freya: warm golden-biscuit/light fawn & creamy white. */
  freya: {
    furMain: '#E5C08D', // warm golden-biscuit/light fawn (ears, temples, back, tail)
    furShade: '#D7AE76', // slightly deeper fawn shading for outer ears & tail base
    chestCream: '#FFF8EE', // creamy-white (blaze, muzzle, chest, belly, socks/paws)
    earInner: '#F4B6C2', // soft pink inner ears
    noseDark: '#3A2622', // dark brown button nose
    eyeDark: '#1F1918', // glossy dark espresso eyes
    eyeHighlight: '#FFFFFF', // white catchlights
    tonguePink: '#F08CA2', // cute soft pink tongue
    cheekBlush: '#F4A9A8', // subtle rosy cheeks
    collarStrap: '#E86F5A', // default cozy coral collar
    collarTag: '#F5C451', // golden name tag
    pawPad: '#F2B8B8' // soft pink toe accent
  }
} as const;
