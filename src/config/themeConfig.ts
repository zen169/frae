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
    shadowColor: 'rgba(84, 48, 22, 0.24)'
  },
  hud: {
    surface: 'rgba(255, 251, 246, 0.88)',
    border: 'rgba(218, 179, 141, 0.55)',
    textPrimary: '#4A3121',
    textSecondary: '#8A6347',
    accentCoral: '#F07D62',
    accentHoney: '#F4B63F',
    accentMint: '#5CB08B',
    accentSky: '#68B2E8',
    xpTrack: '#F0DFCE',
    xpFill: '#F4A261',
    devBtnBg: '#FFF0DF',
    devBtnText: '#8C5835'
  },
  freya: {
    furMain: '#E6A76A', // warm golden caramel
    furShade: '#CC8649', // deeper ear/tail accent
    chestCream: '#FFF2E1', // fluffy chest & snout cream
    earInner: '#F4B5A7', // soft rosy inner ear
    noseDark: '#3B251B', // glossy button nose
    eyeDark: '#231610', // expressive dark eyes
    eyeHighlight: '#FFFFFF', // specular catchlight
    cheekBlush: '#F49F8E', // subtle rosy cheeks
    collarStrap: '#E86F5A', // cozy coral collar
    collarTag: '#F5C451', // golden name tag
    pawPad: '#F2B8A6' // rosy toe accent
  }
} as const;

