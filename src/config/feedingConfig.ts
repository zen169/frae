/**
 * Eating celebration (`~1.25s relaxed chew -> ~0.85s gentle chin-lift swallow/gulp -> ~0.25s happy settle`),
 * liquid drinking/lapping animation (`~2.0s` tilt-down -> 4 rhythmic lapping dips -> satisfied lift + blink),
 * food-hover anticipation timings, 3D crumb/droplet physics, and Kitchen mouth-only drag-to-feed drop zone.
 */
export const FEEDING_CONFIG = {
  /** Total eating animation length after a successful solid-food feed (~2.35s). */
  eatingDurationSec: 2.35,
  /** Fraction spent chewing (~1.25s) before smoothly closing mouth for swallow/gulp. */
  chewPhaseEnd: 0.532,
  /** Fraction where swallow/gulp finishes (~2.10s), leaving ~0.25s happy blink & settle. */
  gulpPhaseEnd: 0.894,
  /** Mouth smooth close duration at start of gulp phase (seconds). */
  gulpMouthCloseSec: 0.22,
  /** Soft "gulp" SFX trigger offset after solid-food feeding starts (ms). */
  gulpSoundAtMs: 1380,

  /** Smooth relaxed chew/chomp motion during solid Phase 1 (~2.8 Hz). */
  chompFreqHz: 2.8,
  chompHeadPitchRad: 0.14,
  chompSnoutBobY: 0.016,
  chompSnoutSquash: 0.09,
  chompEarWiggleAmp: 0.14,
  tongueWiggleSpeed: 12,
  tongueWiggleAmp: 0.26,
  joyBounceHeight: 0.08,
  eatTailWagSpeed: 15,
  eatTailWagAmp: 0.56,
  eatMouthDampSpeed: 14,

  /** Solid Phase 2 gentle swallow/gulp chin-lift (~12°) & downward neck/spine ripple. */
  gulpHeadLiftRad: -0.21,
  gulpNeckLiftRad: -0.09,
  gulpNeckDipRad: 0.14,
  gulpSpineLiftRad: -0.032,

  /** Total liquid drinking/lapping animation length (~2.0s, zero chew/gulp). */
  drinkingDurationSec: 2.0,
  /** Fraction spent tilting neck & head down into lapping posture (~0.28s). */
  drinkTiltEnd: 0.14,
  /** Fraction where rhythmic lapping ends (~1.64s), leaving ~0.36s happy lift + blink. */
  drinkLapEnd: 0.82,
  /** Number of smooth rhythmic tongue lapping dips (4–5 cute dips). */
  drinkLapCount: 4,
  /** Forward-downward neck tilt angle during lapping (+X pitches nose down). */
  drinkNeckTiltRad: 0.34,
  /** Subtle neck follow-through bob per lap dip. */
  drinkNeckBobRad: 0.05,
  /** Base forward-downward head tilt angle during lapping (+X pitches nose down). */
  drinkHeadTiltRad: 0.24,
  /** Rhythmic scooping head nod amplitude per lap dip. */
  drinkHeadScoopRad: 0.14,
  /** Gentle upward head lift at the satisfied finish (-X lifts nose slightly). */
  drinkFinishLiftRad: -0.06,
  /** `MouthOpen` shape-key range pulsed smoothly while lapping (`0.32 <-> 0.82`). */
  drinkMouthMin: 0.32,
  drinkMouthMax: 0.82,
  drinkMouthDampSpeed: 28,
  drinkTailWagSpeed: 13,
  drinkTailWagAmp: 0.48,
  /** Optional gentle follow-up slurp SFX offset during lapping (ms). */
  drinkSlurpSecondAtMs: 720,

  /** Excited anticipation motion while food hovers near Freya's mouth. */
  hoverLeanBodyPitchRad: 0.09,
  hoverHeadPitchRad: 0.14,
  hoverEarPerkZ: -0.22,
  hoverEarPerkX: 0.12,
  hoverTailWagSpeed: 18,
  hoverTailWagAmp: 0.65,
  hoverTongueBobSpeed: 12,
  hoverMouthBobAmp: 0.014,
  hoverBlendSpeed: 10,

  /** Pooled 3D crumb & liquid droplet physics falling near Freya's live mouth. */
  particles: {
    crumbPoolSize: 18,
    dropletPoolSize: 18,
    gravity: 6.2,
    mouthSpawnJitterXZ: 0.055,
    mouthSpawnJitterY: 0.026,
    fallbackMouthWorldPos: [0, 0.86, 0.52] as readonly [number, number, number],
    /** Built-in layered rug ellipse dimensions matching `Room3D.tsx` so particles rest on top of the rug. */
    rugCenterZ: 0.12,
    rugScaleX: 1.18,
    rugScaleZ: 0.78,

    eatSpawnStartSec: 0.14,
    eatSpawnEndSec: 1.18,
    eatSpawnCount: 12,
    crumbFloorY: 0.012,
    crumbBounceRestitution: 0.32,
    crumbBounceFriction: 0.56,
    crumbRestSec: 0.95,
    crumbFadeSec: 0.55,
    crumbScaleMin: 0.016,
    crumbScaleMax: 0.028,
    crumbOutSpeedMin: 0.24,
    crumbOutSpeedMax: 0.68,
    crumbUpSpeedMin: 0.28,
    crumbUpSpeedMax: 0.72,
    crumbSpinMax: 9.0,

    drinkSpawnStartSec: 0.26,
    drinkSpawnEndSec: 1.62,
    drinkSpawnCount: 14,
    dropletFloorY: 0.01,
    dropletRestSec: 0.42,
    dropletFadeSec: 0.48,
    dropletScaleMin: 0.011,
    dropletScaleMax: 0.019,
    dropletOutSpeedMin: 0.18,
    dropletOutSpeedMax: 0.54,
    dropletUpSpeedMin: -0.08,
    dropletUpSpeedMax: 0.32
  },

  /** Blender-measured mouth/muzzle center in `Head` bone local space for `public/models/freya.glb`. */
  mouthLocalGlb: [-0.2758, 0.2899, 0] as readonly [number, number, number],

  /** Tight elliptical mouth-only drop zone (relative to game frame width/height). */
  mouthDropZone: {
    radiusXRatio: 0.145,
    radiusYRatio: 0.105
  },

  /** Overhead "ready to jump & catch" drop zone strictly above Freya's mouth. */
  aboveDropZone: {
    halfWidthRatio: 0.25,
    minAboveMouthRatio: 0.08,
    maxAboveMouthRatio: 0.42
  },

  /** Excited crouch anticipation & mid-air treat catch synced to Blender `JumpReady` / `JumpCatch` clips. */
  jumpCatch: {
    crouchBlendSpeed: 10,
    crouchBodyDropY: -0.055,
    crouchSpinePitchRad: -0.075,
    crouchNeckPitchRad: -0.22,
    crouchHeadPitchRad: -0.32,
    crouchEarPerkZ: -0.26,
    crouchEarPerkX: 0.14,
    crouchMouthOpen: 0.44,
    crouchTailWagSpeed: 22,
    crouchTailWagAmp: 0.78,
    crouchLookUpYOffset: 0.55,
    crouchLookUpClipYOffset: 0.24,
    /** Synced to exported parabolic `JumpCatch` apex (`peak t = 0.500s`, `MouthOpen = 1.000`, `dur = 1.208s`). */
    foodFallSec: 0.50,
    jumpDurationSec: 1.208,
    syntheticJumpDurationSec: 0.60,
    catchApexAtU: 0.414,
    jumpPeakY: 0.72,
    /** Food aims right into Freya's live rising `mouthWorldPosRef` / `mouthScreenPosRef`. */
    catchInterceptAboveMouthRatio: 0.02,
    landCushionSec: 0.24,
    catchSoundAtMs: 480,
    chewStartAfterCatchMs: 1120
  },

  /** Fallback drop zone used only before the 3D mouth coordinate finishes projecting. */
  dropZone: {
    centerXRatio: 0.5,
    centerYRatio: 0.44,
    radiusXRatio: 0.16,
    radiusYRatio: 0.12
  },

  /** Subtle 2D heart particles spawned on successful feed while 3D crumbs/droplets fall onto the floor. */
  crumbIcons: ['/assets/icons/heart.svg'],
  crumbColor: '#F6C278',
  crumbCount: 2,

  /** Kitchen ceramic-plate carousel, smooth grab, curved return arc & refill physics. */
  tray: {
    visiblePlates: 3,
    plateWidthPx: 92,
    plateHeightPx: 94,
    plateGapPx: 8,
    sideOffsetPx: 100,
    offscreenOffsetPx: 256,
    edgeScale: 0.55,
    edgeOpacity: 0.35,
    foodIconSizePx: 64,
    swipeThresholdPx: 28,
    grabScale: 1.35,
    hoverScale: 1.48,
    grabPullSpeed: 24,
    velocityTiltFactor: 0.018,
    maxTiltDeg: 14,
    returnMinDurationMs: 175,
    returnMaxDurationMs: 480,
    returnMsPerPx: 0.65,
    returnArcLiftMinPx: 34,
    returnArcLiftMaxPx: 96,
    feedShrinkSec: 0.24,
    refillBeatSec: 0.16,
    emptyCartDelayMs: 260
  },

  /** Foreground always-on 3D ceramic plates & bite-sized 3D clay foods in the Kitchen. */
  food3D: {
    plateGlbPath: '/models/dishes/plate_ceramic.glb',
    basketGlbPath: '/models/dishes/basket_shop.glb',
    plateGlbWidthM: 0.42,
    plateCenterBottomRatio: 0.24,
    plateTiltXRad: 0.32,
    plateSurfaceYFactor: 0.94,
    plateVisualWidthMult: 1.0,
    centerScaleMult: 1.18,
    sideScaleMult: 0.92,
    heroScaleRadiusPx: 112,
    trayDepthM: 2.95,
    dragStartDepthM: 2.40,
    restingFoodTiltXRad: -0.26,
    restingFoodScaleRatio: 0.72,
    dragBaseScale: 0.68,
    dragMouthScaleBoost: 1.12,
    mouthDepthClearanceM: 0.14,
    depthStartRadiusNdc: 0.80,
    dragBaseTiltXRad: 0.14,
    dragMouthTiltXRad: 0.24
  }
} as const;
