/**
 * 3D camera, drag-rotate physics, Freya template part transforms, and animation timings.
 * Positions/scales use Three.js meters (Y-up, Freya faces +Z toward camera).
 */
export const PET_LAYOUT_CONFIG = {
  modelUrl: '/models/freya.glb',
  exportFilename: 'freya-template.glb',

  camera: {
    position: [0, 1.12, 4.34] as [number, number, number],
    lookAt: [0, 0.78, 0] as [number, number, number],
    fov: 38
  },

  lighting: {
    ambientIntensity: 0.78,
    keyPosition: [2.6, 4.2, 3.4] as [number, number, number],
    keyIntensity: 1.35,
    keyColor: '#FFF7EC',
    fillPosition: [-2.8, 2.0, 2.2] as [number, number, number],
    fillIntensity: 0.52,
    fillColor: '#DFF0FF',
    rimPosition: [0, 2.4, -2.8] as [number, number, number],
    rimIntensity: 0.48,
    rimColor: '#FFE4C2',
    hemisphereSky: '#FFF9F0',
    hemisphereGround: '#D6A478',
    hemisphereIntensity: 0.55
  },

  cameraOrbit: {
    maxYawRad: Math.PI / 4, // ±45° = 90° total horizontal look-around
    maxPitchRad: 0.14,
    damping: 8,
    yawSensitivity: 0.0068,
    pitchSensitivity: 0.0046,
    minCamY: 0.32
  },

  pickup: {
    minX: -1.15,
    maxX: 1.15,
    minY: 0.18,
    maxY: 1.15,
    dragThresholdPx: 8,
    grabOffsetY: 0.52,
    dropGravity: 18,
    followLerp: 14,
    maxTiltRad: 0.24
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
    body: {
      position: [0, 0.44, 0] as [number, number, number],
      scale: [0.42, 0.46, 0.36] as [number, number, number],
      chestOffset: [0, -0.02, 0.24] as [number, number, number],
      chestScale: [0.27, 0.31, 0.18] as [number, number, number]
    },
    collar: {
      position: [0, 0.8, 0.115] as [number, number, number],
      rotation: [0.24, 0, 0] as [number, number, number],
      torusRadius: 0.258,
      torusTube: 0.042,
      tagLoopOffset: [0, -0.025, 0.296] as [number, number, number],
      tagOffset: [0, -0.078, 0.305] as [number, number, number],
      tagRadius: 0.072
    },
    // Neck pivot so head nods/tilts naturally.
    headPivot: [0, 0.86, 0.1] as [number, number, number],
    headMesh: {
      position: [0, 0.27, 0.04] as [number, number, number],
      scale: [0.41, 0.36, 0.37] as [number, number, number]
    },
    snout: {
      position: [0, 0.17, 0.32] as [number, number, number],
      scale: [0.2, 0.135, 0.16] as [number, number, number]
    },
    nose: {
      position: [0, 0.215, 0.465] as [number, number, number],
      scale: [0.088, 0.064, 0.062] as [number, number, number]
    },
    eyeL: {
      position: [-0.145, 0.315, 0.352] as [number, number, number],
      scale: [0.058, 0.066, 0.048] as [number, number, number]
    },
    eyeR: {
      position: [0.145, 0.315, 0.352] as [number, number, number],
      scale: [0.058, 0.066, 0.048] as [number, number, number]
    },
    cheekL: [-0.235, 0.205, 0.285] as [number, number, number],
    cheekR: [0.235, 0.205, 0.285] as [number, number, number],
    // Ear bases sit atop head so wiggle/twitch rotates cleanly from attachment.
    earL: {
      pivot: [-0.28, 0.48, 0.0] as [number, number, number],
      baseRotation: [0.1, 0.08, 0.48] as [number, number, number],
      meshOffset: [-0.05, -0.18, 0.02] as [number, number, number],
      meshScale: [0.135, 0.24, 0.085] as [number, number, number]
    },
    earR: {
      pivot: [0.28, 0.48, 0.0] as [number, number, number],
      baseRotation: [0.1, -0.08, -0.48] as [number, number, number],
      meshOffset: [0.05, -0.18, 0.02] as [number, number, number],
      meshScale: [0.135, 0.24, 0.085] as [number, number, number]
    },
    // Empty attachment points preserved in .glb export for future shop accessories.
    anchorHat: [0, 0.62, 0.02] as [number, number, number],
    anchorGlasses: [0, 0.315, 0.36] as [number, number, number],
    // Tail pivot sits on the rump so wagging swings around its base.
    tail: {
      pivot: [0, 0.42, -0.31] as [number, number, number],
      baseRotation: [-0.55, 0, 0] as [number, number, number],
      meshOffset: [0, 0.17, -0.02] as [number, number, number],
      meshScale: [0.095, 0.23, 0.095] as [number, number, number]
    },
    paws: {
      FL: [-0.19, 0.1, 0.24] as [number, number, number],
      FR: [0.19, 0.1, 0.24] as [number, number, number],
      BL: [-0.26, 0.1, -0.14] as [number, number, number],
      BR: [0.26, 0.1, -0.14] as [number, number, number],
      scale: [0.115, 0.095, 0.15] as [number, number, number]
    }
  },

  animations: {
    breathSpeed: 2.1,
    breathAmount: 0.032,
    headBobAmount: 0.014,
    tailWagSpeed: 4.8,
    tailWagAmp: 0.36,
    tailFastWagSpeed: 18,
    tailFastWagAmp: 0.68,
    blinkIntervalSec: 3.4,
    blinkJitterSec: 1.8,
    blinkDurationSec: 0.14,
    earTwitchIntervalSec: 4.6,
    earTwitchDurationSec: 0.35,
    earTwitchAmp: 0.22,
    reactionDurations: {
      nose: 0.48,
      head: 0.68,
      body: 0.72,
      paw: 0.52
    }
  }
} as const;
