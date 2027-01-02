/**
 * 3D camera, drag-rotate physics, Freya template part transforms, and animation timings.
 * Positions/scales use Three.js meters (Y-up, Freya faces +Z toward camera).
 */
export const PET_LAYOUT_CONFIG = {
  modelUrl: '/models/freya.glb',
  exportFilename: 'freya-template.glb',

  camera: {
    position: [0, 1.38, 6.15] as [number, number, number],
    lookAt: [0, 0.86, -0.3] as [number, number, number],
    fov: 40
  },

  rendering: {
    maxDpr: 1.5
  },

  lighting: {
    toneMappingExposureDay: 1.05,
    toneMappingExposureNight: 0.96,
    fogNear: 8.4,
    fogFar: 21.0,
    day: {
      ambientIntensity: 0.42,
      ambientColor: '#FFF3E0',
      hemisphereSky: '#FFF5E2',
      hemisphereGround: '#C88D5E',
      hemisphereIntensity: 0.72,
      keyPosition: [-2.4, 3.6, 2.8] as [number, number, number],
      keyIntensity: 2.05,
      keyColor: '#FFE1AD',
      rimPosition: [1.6, 2.4, -2.1] as [number, number, number],
      rimIntensity: 1.08,
      rimColor: '#EADCF8'
    },
    night: {
      ambientIntensity: 0.32,
      ambientColor: '#C2CDFF',
      hemisphereSky: '#525E96',
      hemisphereGround: '#33242B',
      hemisphereIntensity: 0.56,
      keyPosition: [-2.4, 3.5, 2.5] as [number, number, number],
      keyIntensity: 0.95,
      keyColor: '#A8BFFF',
      rimPosition: [1.4, 2.3, -2.2] as [number, number, number],
      rimIntensity: 0.85,
      rimColor: '#B4BEFF'
    }
  },

  roomTransition: {
    exitWhipMs: 105,
    entryWhipMs: 145,
    whipPanX: 2.35,
    whipYawRad: 0.48,
    glideZ: 0.28,
    glideY: 0.05,
    dropHeightOffset: 0.85,
    dropGravity: 17
  },
  propHover: { lerpSpeed: 11, maxScale: 1.028, maxEmissive: 0, emissiveColor: '#FFE6B8', emissiveIntensity: 0 },

  cameraOrbit: {
    maxYawRad: Math.PI / 4, // ±45° = 90° total horizontal look-around
    maxPitchRad: 0.14,
    damping: 8,
    yawSensitivity: 0.0068,
    pitchSensitivity: 0.0046,
    minCamY: 0.32
  },

  pickup: {
    minX: -1.18,
    maxX: 1.18,
    minY: 0,
    maxY: 1.38,
    dragThresholdPx: 8,
    liftHeight: 0.14,
    liftEaseSec: 0.18,
    dropGravity: 17,
    followLerp: 13,
    maxTiltRad: 0.22,
    tiltVelScale: 0.085,
    pickupZoomOffsetZ: 1.25,
    pickupZoomDamping: 5.2,
    dangleStartY: 0.08,
    dangleSpanY: 0.28
  },

  /** Interactive Main Living Room 3D prop positions (portrait-mobile safe). */
  houseProps: {
    radio: { position: [-1.06, 0, -1.34] as [number, number, number], rotationY: 0.3 },
    window: { centerX: 0, bottomY: 1.38, width: 1.24, height: 1.3, wallZ: -2.15 }
  },

  /** Interactive Kitchen 3D prop positions & realistic full-height dimensions (Freya ~1.31m tall). */
  kitchenProps: {
    fridge: { position: [-1.08, 0, -1.72] as [number, number, number], width: 1.12, height: 2.62, depth: 0.72 },
    bowls: { position: [0.72, 0, 0.16] as [number, number, number] },
    counter: { position: [0.98, 0, -1.48] as [number, number, number], width: 1.14, height: 1.0, depth: 0.68 }
  },

  /** Interactive Bedroom 3D prop positions & bounds (grand full-height wardrobe). */
  bedroomProps: {
    cabinet: { position: [-0.92, 0, -1.68] as [number, number, number], width: 1.42, height: 2.82, depth: 0.62 },
    bed: { position: [0.46, 0, -1.18] as [number, number, number], restY: 0.19, dropRadiusX: 0.4, dropRadiusZ: 0.48, facingYaw: -0.22, sleepYOffset: -0.075 },
    bedBounce: {
      cushionHeight: 0.19,
      stiffness: 195,
      damping: 9.2,
      maxDip: 0.2,
      maxDipCap: 0.24,
      refFallHeight: 1.3,
      minFallHeight: 0.2,
      sleepFlopHeight: 0.28,
      xzPuffFactor: 0.75
    },
    lamp: { position: [1.14, 0, -1.36] as [number, number, number] },
    bedCamera: { position: [0.68, 1.24, 3.68] as [number, number, number], lookAt: [0.68, 0.72, -1.2] as [number, number, number], damping: 5.8 },
    moveLerp: 6.5
  },

  headTracking: {
    maxYaw: 0.42,
    maxPitch: 0.25,
    lerpSpeed: 7,
    eyeMaxYaw: 0.244,
    eyeMaxPitch: 0.175,
    eyeLerpSpeed: 13.5
  },
  root: { position: [0, 0, 0] as [number, number, number], scale: 1.05 },
  shadow: { position: [0, 0.005, 0] as [number, number, number], radiusX: 0.82, radiusZ: 0.64, opacity: 0.28 },

  // Articulated 4-legged Blender-friendly node transforms (local to parent group, paws rest on y=0).
  parts: {
    body: { position: [0, 0.56, 0.0] as [number, number, number], chestRuffPos: [0, -0.015, 0.215] as [number, number, number], anchorOutfit: [0, 0.0, 0.0] as [number, number, number] },
    neck: { pivot: [0, 0.095, 0.24] as [number, number, number] },
    collar: { position: [0, 0.112, 0.05] as [number, number, number], rotation: [0.64, 0, 0] as [number, number, number], torusRadius: 0.162, torusTube: 0.024, tagLoopOffset: [0, -0.02, 0.19] as [number, number, number], tagOffset: [0, -0.064, 0.198] as [number, number, number], tagRadius: 0.048 },
    headPivot: [0, 0.215, 0.108] as [number, number, number],
    headMesh: { position: [0, 0.115, 0.02] as [number, number, number], scale: [0.228, 0.206, 0.208] as [number, number, number] },
    snout: { position: [0, 0.048, 0.178] as [number, number, number], scale: [0.12, 0.074, 0.112] as [number, number, number] },
    jaw: { pivot: [0, 0.024, 0.11] as [number, number, number], baseRotationX: 0.12 },
    nose: { position: [0, 0.074, 0.278] as [number, number, number], scale: [0.052, 0.036, 0.036] as [number, number, number] },
    eyeL: { position: [-0.095, 0.132, 0.192] as [number, number, number], rotation: [0.03, -0.18, 0] as [number, number, number], scale: [0.044, 0.048, 0.03] as [number, number, number] },
    eyeR: { position: [0.095, 0.132, 0.192] as [number, number, number], rotation: [0.03, 0.18, 0] as [number, number, number], scale: [0.044, 0.048, 0.03] as [number, number, number] },
    eyebrowL: { position: [-0.095, 0.198, 0.18] as [number, number, number], baseRotation: [0.1, -0.22, 0.16] as [number, number, number] },
    eyebrowR: { position: [0.095, 0.198, 0.18] as [number, number, number], baseRotation: [0.1, 0.22, -0.16] as [number, number, number] },
    cheekL: [-0.146, 0.072, 0.148] as [number, number, number], cheekR: [0.146, 0.072, 0.148] as [number, number, number],
    earL: { pivot: [-0.15, 0.232, 0.008] as [number, number, number], baseRotation: [0.06, 0.14, 0.44] as [number, number, number] },
    earR: { pivot: [0.15, 0.232, 0.008] as [number, number, number], baseRotation: [0.06, -0.14, -0.44] as [number, number, number] },
    anchorHat: [0, 0.302, 0.02] as [number, number, number],
    anchorGlasses: [0, 0.132, 0.22] as [number, number, number],
    tail: { pivot: [0, 0.065, -0.305] as [number, number, number], baseRotation: [0, 0, 0] as [number, number, number] },
    legs: {
      FL: { pivot: [-0.116, -0.105, 0.192] as [number, number, number], pawOffset: [0, -0.225, 0] as [number, number, number], front: true },
      FR: { pivot: [0.116, -0.105, 0.192] as [number, number, number], pawOffset: [0, -0.225, 0] as [number, number, number], front: true },
      BL: { pivot: [-0.126, -0.075, -0.202] as [number, number, number], pawOffset: [0, -0.255, -0.065] as [number, number, number], front: false },
      BR: { pivot: [0.126, -0.075, -0.202] as [number, number, number], pawOffset: [0, -0.255, -0.065] as [number, number, number], front: false }
    },
    footLocalOffset: [0, -0.198, 0.028] as [number, number, number]
  },

  animations: {
    breathSpeed: 2.1, breathAmount: 0.032, headBobAmount: 0.014,
    tailWagSpeed: 4.8, tailWagAmp: 0.36, tailFastWagSpeed: 18, tailFastWagAmp: 0.68,
    blinkIntervalSec: 3.4, blinkJitterSec: 1.8, blinkDurationSec: 0.14,
    earTwitchIntervalSec: 4.6, earTwitchDurationSec: 0.35, earTwitchAmp: 0.22,
    reactionDurations: { nose: 0.48, head: 0.68, body: 0.72, paw: 0.52 }
  }
} as const;
