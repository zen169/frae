/**
 * Single-source warm cozy palette — tweak these tokens to re-theme the entire HUD in one place.
 */
const COZY = {
  honeyLight: '#F6C278',
  honey: '#E69B45',
  honeyDeep: '#BC7126',
  creamLight: '#FFFDF5',
  cream: '#FFF6E5',
  creamDeep: '#E8D2AE',
  roseLight: '#F29F8F',
  rose: '#DF7A68',
  roseDeep: '#B85444',
  cocoaLight: '#6A4D3D',
  cocoa: '#4A3428',
  cocoaDeep: '#332219'
} as const;

/**
 * Central color palette for the cozy 3D room, HUD chrome, and 3D Freya template.
 * Edit values here to restyle the app without touching component logic.
 */
export const THEME_CONFIG = {
  cozyPalette: COZY,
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
    surface: 'rgba(255, 249, 238, 0.92)',
    border: 'rgba(196, 154, 112, 0.56)',
    textPrimary: COZY.cocoa,
    textSecondary: '#86624B',
    accentCoral: COZY.rose,
    accentHoney: COZY.honey,
    accentMint: '#5CB08B',
    accentSky: '#68B2E8',
    accentLavender: '#8B79D9',
    xpTrack: '#EAD9C4',
    xpFill: COZY.honey,
    devBtnBg: '#FFF0DF',
    devBtnText: '#8C5835'
  },
  /** 3D room material & atmospheric fog palettes (`house`, `kitchen`, `toilet`, `bedroom`). */
  rooms3D: {
    house: {
      wall: '#FBF0E2', wainscot: '#EDD5BC', trim: '#DFBA95', baseboard: '#CFA47B',
      floorA: '#C99669', floorB: '#BC875A', floorLine: '#92613A',
      ambientBgTop: '#F9EBD9', ambientBgBottom: '#DFBE9D', fogColor: '#F3DEC4',
      rugOuter: '#E69B45', rugMid: '#FFF1DB', rugInner: '#DF7A68',
      accent: '#E9B484', curtain: '#F4C2AE', skyTop: '#A8DCFF', skyBottom: '#FFF1D6'
    },
    kitchen: {
      wall: '#FFF3DF', wainscot: '#F4DBC0', trim: '#E3B98E', baseboard: '#CCA072',
      floorA: '#CEA071', floorB: '#C19060', floorLine: '#98693E',
      ambientBgTop: '#FDECD2', ambientBgBottom: '#E4BF94', fogColor: '#F6E0C3',
      rugOuter: '#E69B45', rugMid: '#FFF4E2', rugInner: '#D47B4C',
      accent: '#F5E7CE', curtain: '#F9D6A5', skyTop: '#B5E3FF', skyBottom: '#FFF3D9'
    },
    toilet: {
      wall: '#F7FCFD', wainscot: '#BCECF7', trim: '#FFFFFF', baseboard: '#CBE8EE',
      floorA: '#64CEF2', floorB: '#53C0EA', floorLine: '#2B8EB8',
      ambientBgTop: '#DFF4FD', ambientBgBottom: '#93D7EE', fogColor: '#CFEEFA',
      rugOuter: '#DFBA88', rugMid: '#EBD3AF', rugInner: '#D6AC78',
      accent: '#7CD39E', curtain: '#A8E5F7', skyTop: '#9BE0FA', skyBottom: '#E6F9FF'
    },
    bedroomLit: {
      wall: '#EDE5F5', wainscot: '#DFD2EC', trim: '#C6B3D8', baseboard: '#B099C6',
      floorA: '#BA9476', floorB: '#AC8668', floorLine: '#846046',
      ambientBgTop: '#EAE1F3', ambientBgBottom: '#CFBEDD', fogColor: '#E5DCEF',
      rugOuter: '#A68CE0', rugMid: '#F3EEFF', rugInner: '#7C60B8',
      accent: '#FFE29C', curtain: '#C7B4DE', skyTop: '#B5DCFF', skyBottom: '#FFF1D9'
    },
    bedroom: {
      wall: '#404569', wainscot: '#313654', trim: '#525882', baseboard: '#252940',
      floorA: '#6E503F', floorB: '#624536', floorLine: '#432D22',
      ambientBgTop: '#232844', ambientBgBottom: '#3D314F', fogColor: '#2E3250',
      rugOuter: '#9A82C9', rugMid: '#DDD4F4', rugInner: '#735AA6',
      accent: '#FFE29C', curtain: '#6B6794', skyTop: '#161C3B', skyBottom: '#2F3B6D'
    }
  },
  /** Unified cozy HUD tokens derived from COZY (only bottom 4 liquid meters stay semantic). */
  gameHud: {
    pillBg: `linear-gradient(180deg, ${COZY.cocoaLight} 0%, ${COZY.cocoa} 100%)`,
    pillBorder: 'rgba(51, 34, 25, 0.56)',
    levelBg: `linear-gradient(180deg, ${COZY.honeyLight} 0%, ${COZY.honey} 58%, ${COZY.honeyDeep} 100%)`,
    xpTrack: 'rgba(74, 52, 40, 0.56)',
    xpFill: COZY.cream,
    pesoBg: `linear-gradient(145deg, ${COZY.cream} 0%, ${COZY.honeyLight} 46%, ${COZY.honeyDeep} 100%)`,
    pesoBorder: 'rgba(116, 66, 16, 0.58)',
    pesoText: COZY.cocoaDeep,
    streakBg: `linear-gradient(180deg, ${COZY.honeyLight} 0%, ${COZY.honey} 58%, ${COZY.honeyDeep} 100%)`,
    bellBg: `linear-gradient(180deg, ${COZY.honeyLight} 0%, ${COZY.honey} 58%, ${COZY.honeyDeep} 100%)`,
    settingsBg: `linear-gradient(180deg, ${COZY.honeyLight} 0%, ${COZY.honey} 58%, ${COZY.honeyDeep} 100%)`,
    miniGameBg: `linear-gradient(180deg, ${COZY.roseLight} 0%, ${COZY.rose} 58%, ${COZY.roseDeep} 100%)`,
    noteBg: `linear-gradient(180deg, ${COZY.creamLight} 0%, ${COZY.cream} 62%, ${COZY.creamDeep} 100%)`,
    noteIcon: COZY.cocoa,
    chatBg: 'linear-gradient(180deg, #FDE2AA 0%, #EBA94E 58%, #C4792B 100%)',
    affectionBg: `linear-gradient(180deg, ${COZY.roseLight} 0%, ${COZY.rose} 60%, ${COZY.roseDeep} 100%)`,
    shopBg: `linear-gradient(180deg, ${COZY.honeyLight} 0%, ${COZY.honey} 58%, ${COZY.honeyDeep} 100%)`,
    shopIcon: COZY.cream,
    happyIconStroke: COZY.cocoa,
    unreadDot: COZY.roseDeep,
    navInterior: 'rgba(74, 52, 40, 0.72)',
    navRim: 'rgba(51, 34, 25, 0.58)',
    activeGlow: `0 0 0 2.5px ${COZY.cream}D9, 0 8px 18px rgba(51, 34, 25, 0.36)`,
    kitchenTint: 'rgba(255, 206, 146, 0.14)',
    toiletTint: 'rgba(138, 214, 248, 0.16)'
  },
  /** Fast directional whip-swipe room-switch timings (ms) and motion-streak veil colors. */
  roomTransition: {
    swapDelayMs: 95, totalDurationMs: 225,
    dayVeil: 'rgba(255, 244, 224, 0.56)', nightVeil: 'rgba(35, 38, 66, 0.62)',
    streakColorDay: 'rgba(255, 250, 238, 0.68)', streakColorNight: 'rgba(130, 148, 220, 0.48)'
  },
  /** Bottom-to-top liquid fill colors & percentage thresholds. */
  liquidNav: {
    highThreshold: 70, midThreshold: 50, lowThreshold: 30,
    highColor: '#22C55E', midColor: '#EAB308', lowColor: '#F97316', criticalColor: '#EF4444'
  },
  /** Matched to Freya 4-view turnaround sheet: warm golden-peach-tan & creamy white. */
  freya: {
    furMain: '#EBC295', // warm golden-tan (back, sides, ears, outer thighs, upper tail)
    furShade: '#DCA976', // slightly richer peach-tan shading (ear folds, tail base, back accent)
    chestCream: '#FFF8EE', // creamy-white (blaze, muzzle, chest ruff, belly, white socks/paws, tail tip)
    earInner: '#F4B8C4', // soft pink inner ears
    noseDark: '#3E2924', // dark brown button nose
    eyeDark: '#170C08', // deep glossy dark pupil
    eyeIris: '#5A331C', // warm rich chestnut-brown iris
    eyeIrisGlow: '#8E532C', // soft amber lower-iris bounce
    eyeSclera: '#FFF8F0', // delicate warm off-white outer edge
    eyebrowFur: '#C48A55', // cute golden-tan eyebrow accents
    eyeHighlight: '#FFFFFF', // crisp dual white catchlights
    mouthInner: '#4A2426', // cozy dark mouth interior behind tongue
    tonguePink: '#F08EA4', // happy soft pink tongue
    cheekBlush: '#F4ABA8', // subtle rosy cheeks
    collarStrap: '#E86F5A', // default cozy coral collar
    collarTag: '#F5C451', // golden name tag
    pawPad: '#F0B6B8' // soft pink paw pad accent
  }
} as const;
