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

  lighting: {
    toneMappingExposureDay: 1.05,
    toneMappingExposureNight: 0.96,
    fogNear: 8.4,
    fogFar: 21.0,
    day: {
      ambientIntensity: 0.36,
      ambientColor: '#FFF3E0',
      hemisphereSky: '#FFF5E2',
      hemisphereGround: '#C88D5E',
      hemisphereIntensity: 0.56,
      keyPosition: [-2.5, 3.6, 2.7] as [number, number, number], // Golden-hour from window side
      keyIntensity: 1.85,
      keyColor: '#FFE1AD',
      fillPosition: [3.1, 1.9, 2.1] as [number, number, number], // Soft cool-lavender shadow fill
      fillIntensity: 0.62,
      fillColor: '#CFC8FA',
      rimPosition: [0.35, 2.7, -2.6] as [number, number, number], // Warm backlit fur & ear glow
      rimIntensity: 1.05,
      rimColor: '#FFD699',
      windowGlowPosition: [-0.7, 1.95, -1.45] as [number, number, number],
      windowGlowColor: '#FFE2A8',
      windowGlowIntensity: 1.35,
      windowGlowDistance: 5.8
    },
    night: {
      ambientIntensity: 0.28,
      ambientColor: '#C2CDFF',
      hemisphereSky: '#525E96',
      hemisphereGround: '#33242B',
      hemisphereIntensity: 0.48,
      keyPosition: [-2.4, 3.5, 2.5] as [number, number, number],
      keyIntensity: 0.86,
      keyColor: '#A8BFFF',
      fillPosition: [3.0, 1.8, 2.0] as [number, number, number],
      fillIntensity: 0.34,
      fillColor: '#B5A8E8',
      rimPosition: [0.3, 2.5, -2.6] as [number, number, number],
      rimIntensity: 0.78,
      rimColor: '#B4BEFF'
    }
  },

  roomTransition: { glideZ: 0.42, glideY: 0.08, damping: 7.5 },
  propHover: { lerpSpeed: 10, maxScale: 1.018, maxEmissive: 0.04, emissiveColor: '#FFE6B8', emissiveIntensity: 0.02 },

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
    pickupZoomDamping: 5.2
  },

  /** Interactive Kitchen 3D prop positions & dimensions (portrait-mobile safe). */
  kitchenProps: {
    fridge: {
      position: [-1.02, 0, -1.58] as [number, number, number],
      width: 0.74,
      height: 1.72,
      depth: 0.54
    },
    herbPlanter: {
      position: [-0.36, 0, -1.62] as [number, number, number]
    },
    counter: {
      position: [1.1, 0, -1.36] as [number, number, number]
    }
  },

  /** Interactive Bedroom 3D prop positions & bounds (portrait-mobile safe). */
  bedroomProps: {
    windowX: 0.56,
    artX: 1.32,
    cabinet: { position: [-0.86, 0, -1.56] as [number, number, number], width: 0.88, height: 1.94, depth: 0.48 },
    bed: {
      position: [0.46, 0, -1.18] as [number, number, number],
      restY: 0.19,
      dropRadiusX: 0.4,
      dropRadiusZ: 0.48,
      facingYaw: -0.22,
      sleepYOffset: -0.075
    },
    lamp: { position: [1.12, 0, -1.36] as [number, number, number] },
    bedCamera: {
      position: [0.68, 1.24, 3.68] as [number, number, number],
      lookAt: [0.68, 0.72, -1.2] as [number, number, number],
      damping: 5.8
    },
    moveLerp: 6.5
  },

  headTracking: {
    maxYaw: 0.42,
    maxPitch: 0.25,
    lerpSpeed: 7
  },

  root: {
    position: [0, 0, 0] as [number, number, number],
    scale: 1.05
  },

  shadow: {
    position: [0, 0.005, 0] as [number, number, number],
    radiusX: 0.82,
    radiusZ: 0.64,
    opacity: 0.28
  },

  // Blender-friendly named node transforms (local to parent group).
  parts: {
    body: { position: [0, 0.44, 0] as [number, number, number], scale: [0.42, 0.46, 0.36] as [number, number, number], chestOffset: [0, -0.02, 0.24] as [number, number, number], chestScale: [0.27, 0.31, 0.18] as [number, number, number] },
    collar: { position: [0, 0.8, 0.115] as [number, number, number], rotation: [0.24, 0, 0] as [number, number, number], torusRadius: 0.258, torusTube: 0.042, tagLoopOffset: [0, -0.025, 0.296] as [number, number, number], tagOffset: [0, -0.078, 0.305] as [number, number, number], tagRadius: 0.072 },
    headPivot: [0, 0.86, 0.1] as [number, number, number],
    headMesh: { position: [0, 0.27, 0.04] as [number, number, number], scale: [0.41, 0.36, 0.37] as [number, number, number] },
    snout: { position: [0, 0.17, 0.32] as [number, number, number], scale: [0.2, 0.135, 0.16] as [number, number, number] },
    nose: { position: [0, 0.215, 0.465] as [number, number, number], scale: [0.088, 0.064, 0.062] as [number, number, number] },
    eyeL: { position: [-0.145, 0.315, 0.352] as [number, number, number], scale: [0.058, 0.066, 0.048] as [number, number, number] },
    eyeR: { position: [0.145, 0.315, 0.352] as [number, number, number], scale: [0.058, 0.066, 0.048] as [number, number, number] },
    cheekL: [-0.235, 0.205, 0.285] as [number, number, number],
    cheekR: [0.235, 0.205, 0.285] as [number, number, number],
    earL: { pivot: [-0.28, 0.48, 0.0] as [number, number, number], baseRotation: [0.1, 0.08, 0.48] as [number, number, number], meshOffset: [-0.05, -0.18, 0.02] as [number, number, number], meshScale: [0.135, 0.24, 0.085] as [number, number, number] },
    earR: { pivot: [0.28, 0.48, 0.0] as [number, number, number], baseRotation: [0.1, -0.08, -0.48] as [number, number, number], meshOffset: [0.05, -0.18, 0.02] as [number, number, number], meshScale: [0.135, 0.24, 0.085] as [number, number, number] },
    anchorHat: [0, 0.62, 0.02] as [number, number, number],
    anchorGlasses: [0, 0.315, 0.36] as [number, number, number],
    tail: { pivot: [0, 0.42, -0.31] as [number, number, number], baseRotation: [-0.55, 0, 0] as [number, number, number], meshOffset: [0, 0.17, -0.02] as [number, number, number], meshScale: [0.095, 0.23, 0.095] as [number, number, number] },
    paws: { FL: [-0.19, 0.1, 0.24] as [number, number, number], FR: [0.19, 0.1, 0.24] as [number, number, number], BL: [-0.26, 0.1, -0.14] as [number, number, number], BR: [0.26, 0.1, -0.14] as [number, number, number], scale: [0.115, 0.095, 0.15] as [number, number, number] }
  },

  animations: {
    breathSpeed: 2.1, breathAmount: 0.032, headBobAmount: 0.014,
    tailWagSpeed: 4.8, tailWagAmp: 0.36, tailFastWagSpeed: 18, tailFastWagAmp: 0.68,
    blinkIntervalSec: 3.4, blinkJitterSec: 1.8, blinkDurationSec: 0.14,
    earTwitchIntervalSec: 4.6, earTwitchDurationSec: 0.35, earTwitchAmp: 0.22,
    reactionDurations: { nose: 0.48, head: 0.68, body: 0.72, paw: 0.52 }
  }
} as const;
