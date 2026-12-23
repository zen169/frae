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
  /** 3D room material palettes for the 4 playable rooms (`house`, `kitchen`, `toilet`, `bedroom`). */
  rooms3D: {
    house: {
      wall: '#FBF0E2', wainscot: '#EDD5BC', trim: '#DFBA95', baseboard: '#CFA47B',
      floorA: '#C99669', floorB: '#BC875A', floorLine: '#92613A',
      ambientBgTop: '#F9EBD9', ambientBgBottom: '#DFBE9D',
      rugOuter: '#F4A261', rugMid: '#FFE9D6', rugInner: '#E76F51',
      accent: '#E9B484', curtain: '#F4C2AE', skyTop: '#A8DCFF', skyBottom: '#EBF8FF'
    },
    kitchen: {
      wall: '#FFF3DF', wainscot: '#F4DBC0', trim: '#E3B98E', baseboard: '#CCA072',
      floorA: '#CEA071', floorB: '#C19060', floorLine: '#98693E',
      ambientBgTop: '#FDECD2', ambientBgBottom: '#E4BF94',
      rugOuter: '#E99D6B', rugMid: '#FFF3E1', rugInner: '#D97B4A',
      accent: '#F5E7CE', curtain: '#F9D6A5', skyTop: '#B5E3FF', skyBottom: '#FFF5E1'
    },
    toilet: {
      wall: '#EEF7F8', wainscot: '#CBE8EA', trim: '#A3CFD3', baseboard: '#89B8BD',
      floorA: '#D5E5E6', floorB: '#C4D9DB', floorLine: '#95B5B9',
      ambientBgTop: '#E5F3F5', ambientBgBottom: '#B8D6D9',
      rugOuter: '#77C3D4', rugMid: '#E9F9FC', rugInner: '#4DA6BC',
      accent: '#B9E3E8', curtain: '#BFE4EA', skyTop: '#AEE4FA', skyBottom: '#E8FAFF'
    },
    bedroom: {
      wall: '#404569', wainscot: '#313654', trim: '#525882', baseboard: '#252940',
      floorA: '#6E503F', floorB: '#624536', floorLine: '#432D22',
      ambientBgTop: '#232844', ambientBgBottom: '#3D314F',
      rugOuter: '#9A82C9', rugMid: '#DDD4F4', rugInner: '#735AA6',
      accent: '#FFE29C', curtain: '#6B6794', skyTop: '#161C3B', skyBottom: '#2F3B6D'
    }
  },
  /** Glossy casual-game HUD tokens & liquid-fill nav thresholds. */
  gameHud: {
    pillBg: 'linear-gradient(180deg, #5C4334 0%, #3E2A1F 100%)',
    pillBorder: 'rgba(28, 16, 10, 0.55)',
    levelBg: 'linear-gradient(180deg, #A37BFF 0%, #7C4FE0 58%, #6338C2 100%)',
    xpTrack: 'rgba(34, 24, 48, 0.42)',
    xpFill: '#22C55E',
    pesoBg: 'linear-gradient(145deg, #FDE68A 0%, #F5B841 48%, #C9821E 100%)',
    pesoBorder: 'rgba(116, 66, 16, 0.58)',
    pesoText: '#3B2312',
    streakBg: 'linear-gradient(180deg, #FFAC63 0%, #F28238 62%, #D9651E 100%)',
    bellBg: 'linear-gradient(180deg, #B794FF 0%, #8A61EE 60%, #6D45CC 100%)',
    settingsBg: 'linear-gradient(180deg, #8FD2FF 0%, #57A4EE 60%, #3A82CC 100%)',
    miniGameBg: 'linear-gradient(180deg, #A67FFF 0%, #7B4CE0 62%, #5E34BA 100%)',
    noteBg: 'linear-gradient(180deg, #FFEC8B 0%, #F6CB4E 62%, #DAA226 100%)',
    noteIcon: '#2E1E12',
    affectionBg: 'linear-gradient(180deg, #FF99B8 0%, #F06292 60%, #CE4472 100%)',
    shopBg: 'linear-gradient(180deg, #A77FFF 0%, #7D4EE2 58%, #6235C4 100%)',
    shopIcon: '#FDE047',
    unreadDot: '#EF4444',
    navInterior: 'rgba(42, 30, 24, 0.72)',
    navRim: 'rgba(30, 18, 12, 0.58)',
    activeGlow: '0 0 0 2.5px rgba(255, 255, 255, 0.78), 0 8px 18px rgba(48, 28, 16, 0.36)',
    kitchenTint: 'rgba(255, 206, 146, 0.14)',
    toiletTint: 'rgba(138, 214, 248, 0.16)'
  },
  /** Bottom-to-top liquid fill colors & percentage thresholds. */
  liquidNav: {
    highThreshold: 70,
    midThreshold: 50,
    lowThreshold: 30,
    highColor: '#22C55E',
    midColor: '#EAB308',
    lowColor: '#F97316',
    criticalColor: '#EF4444'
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
