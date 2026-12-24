import type { Mesh } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import type { PosePostureOffsets } from '../../config/freyaPosesConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { FreyaNodeName, TouchPart } from '../../types/game';
import { applyMouthNodes, type FeedingAnimOutput, type PoseSnapshot } from '../../utils/freyaFeedingAnim';
import type { SmoothMoodState, stepMoodState } from '../../utils/freyaMood';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';

const PAW_KEYS = ['Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'] as const;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface RigApplyParams {
  nodes: FreyaNodeMap;
  rest: Partial<Record<FreyaNodeName, PoseSnapshot>>;
  usingMixer: boolean;
  po: PosePostureOffsets;
  m: SmoothMoodState;
  mo: ReturnType<typeof stepMoodState>;
  feed: FeedingAnimOutput;
  t: number;
  dt: number;
  isSleeping: boolean;
  held: boolean;
  squirming: boolean;
  hovering: boolean;
  scrubWig: number;
  scrubActive: boolean;
  rxKind: TouchPart | 'joy' | null;
  rxPaw: FreyaNodeName | null;
  rxK: number;
  pointerX: number;
  pointerY: number;
  smileMesh: Mesh | null;
  tailPhaseRef: React.MutableRefObject<number>;
  headLookRef: React.MutableRefObject<{ yaw: number; pitch: number }>;
  nextBlinkRef: React.MutableRefObject<number>;
  nextTwitchRef: React.MutableRefObject<number>;
}

/**
 * Applies either additive overlays on top of an active Blender AnimationMixer frame
 * (`usingMixer === true`) or smooth damped procedural posture offsets (`usingMixer === false`).
 */
export function applyFreyaRig(p: RigApplyParams): void {
  const { nodes, rest, usingMixer, po, m, mo, feed, t, dt, isSleeping, held, squirming, hovering, scrubWig, scrubActive, rxKind, rxPaw, rxK } = p;
  const a = PET_LAYOUT_CONFIG.animations, ht = PET_LAYOUT_CONFIG.headTracking, pq = BATHROOM_CONFIG.pottySquirm;
  const squirmHip = squirming ? Math.sin(t * pq.hipSpeed) * pq.hipAmpRad : 0;
  const breathRate = (isSleeping ? a.breathSpeed * 0.6 : a.breathSpeed) * m.breathSpeedMult;
  const breath = Math.sin(t * breathRate) * (isSleeping ? a.breathAmount * 1.25 : a.breathAmount);
  const bodyZAdd = (rxKind === 'body' ? Math.sin(t * 28) * 0.14 * rxK : 0) + mo.hungerSway + mo.dirtyShake + mo.grumbleWiggle + squirmHip + scrubWig;

  if (nodes.Body && (usingMixer || rest.Body)) {
    const b = nodes.Body, rb = rest.Body;
    if (usingMixer) {
      b.scale.set(b.scale.x * (1 + breath * 0.5), b.scale.y * (1 - breath * 0.42), b.scale.z * (1 + breath * 0.4));
      b.rotation.x += feed.bodyPitchX; b.rotation.z += bodyZAdd;
    } else if (rb) {
      b.position.y = rb.pos.y + po.yOffset;
      b.scale.set(rb.scale.x * po.bodyScaleXZ * (1 + breath * 0.65), rb.scale.y * po.bodyScaleY * (1 - breath * 0.55), rb.scale.z * po.bodyScaleXZ * (1 + breath * 0.5));
      b.rotation.x = rb.rot.x + po.bodyTiltX + feed.bodyPitchX; b.rotation.z = rb.rot.z + bodyZAdd;
    }
  }
  if (!usingMixer && nodes.Collar && rest.Collar) {
    nodes.Collar.position.y = rest.Collar.pos.y + po.collarOffsetY;
    nodes.Collar.position.z = rest.Collar.pos.z + po.collarOffsetZ;
    nodes.Collar.rotation.x = rest.Collar.rot.x + po.collarTiltX;
  }
  if (nodes.Tail && (usingMixer || rest.Tail)) {
    const excited = !isSleeping && (held || rxKind === 'body' || rxKind === 'head' || rxKind === 'joy' || feed.excitedTail || scrubActive);
    p.tailPhaseRef.current += dt * (isSleeping ? a.tailWagSpeed * 0.35 : feed.excitedTail ? feed.tailWagSpeed : excited ? a.tailFastWagSpeed : a.tailWagSpeed * m.tailSpeedMult);
    const wag = Math.sin(p.tailPhaseRef.current) * (isSleeping ? a.tailWagAmp * 0.25 : feed.excitedTail ? feed.tailWagAmp : excited ? a.tailFastWagAmp : a.tailWagAmp * m.tailAmpMult);
    if (usingMixer) nodes.Tail.rotation.z += wag;
    else { nodes.Tail.position.y = rest.Tail!.pos.y + po.tailHeight; nodes.Tail.rotation.x = rest.Tail!.rot.x + po.tailPitchX; nodes.Tail.rotation.z = rest.Tail!.rot.z + wag; }
  }

  const blinkDur = a.blinkDurationSec * m.blinkDurationMult;
  const inBlink = t >= p.nextBlinkRef.current && t <= p.nextBlinkRef.current + blinkDur;
  if (t > p.nextBlinkRef.current + blinkDur) p.nextBlinkRef.current = t + (a.blinkIntervalSec + Math.random() * a.blinkJitterSec) * m.blinkIntervalMult;
  const eyeY = isSleeping || inBlink || rxKind === 'nose' || feed.eyeSquint ? 0.1 : hovering ? Math.min(1.08, m.eyeScaleY * 1.15) : m.eyeScaleY;
  (['Eye_L', 'Eye_R'] as const).forEach((k) => { const n = nodes[k]; if (n && (usingMixer || rest[k])) n.scale.y = (usingMixer ? n.scale.y : rest[k]!.scale.y) * eyeY; });
  if (usingMixer) {
    if (nodes.Tongue) {
      const ts = feed.forceTongueVisible ? feed.tongueScaleMult : m.tongueScale;
      nodes.Tongue.visible = ts > 0.04; nodes.Tongue.position.y += feed.tongueBobY; nodes.Tongue.rotation.z += feed.tongueRotZ; nodes.Tongue.scale.multiplyScalar(ts);
    }
    if (nodes.Snout) {
      nodes.Snout.position.y += feed.snoutBobY;
      nodes.Snout.scale.set(nodes.Snout.scale.x * feed.snoutScaleXZ, nodes.Snout.scale.y * feed.snoutScaleY, nodes.Snout.scale.z * feed.snoutScaleXZ);
    }
  } else applyMouthNodes(nodes, rest, feed, m.tongueScale);

  if (p.smileMesh) {
    const sc = feed.smileOverride ?? m.smileCurve;
    p.smileMesh.rotation.z = sc >= 0 ? Math.PI : 0; p.smileMesh.scale.y = Math.max(0.1, Math.abs(sc)); p.smileMesh.position.y = 0.118 + (sc >= 0 ? 0.022 : 0.028) * sc;
  }

  const lookK = 1 - Math.exp(-ht.lerpSpeed * (hovering ? 1.5 : 1) * dt);
  p.headLookRef.current.yaw += ((isSleeping ? 0 : clamp(p.pointerX * ht.maxYaw, -ht.maxYaw, ht.maxYaw)) - p.headLookRef.current.yaw) * lookK;
  p.headLookRef.current.pitch += ((isSleeping ? 0 : clamp(-p.pointerY * ht.maxPitch, -ht.maxPitch, ht.maxPitch)) - p.headLookRef.current.pitch) * lookK;
  if (nodes.Head && (usingMixer || rest.Head)) {
    const h = nodes.Head, rh = rest.Head;
    const hBob = Math.sin(t * breathRate - 0.5) * a.headBobAmount + (rxKind === 'head' || rxKind === 'joy' ? 0.08 * rxK : 0) + feed.headBobY;
    const hPitchAdd = p.headLookRef.current.pitch + (isSleeping ? 0 : m.headNodPitch + mo.sleepyNod) + feed.headPitchX + (rxKind === 'nose' ? -0.32 * rxK : 0);
    const hRollAdd = (isSleeping ? 0 : mo.hungerTilt + mo.dirtyShake * 1.15 + mo.grumbleWiggle * 0.8) + feed.headRollZ + (rxKind === 'head' || rxKind === 'joy' ? Math.sin(t * 18) * 0.18 * rxK : 0) - scrubWig * 0.9;
    if (usingMixer) { h.position.y += hBob; h.rotation.y += p.headLookRef.current.yaw; h.rotation.x += hPitchAdd; h.rotation.z += hRollAdd; }
    else if (rh) {
      h.position.y = rh.pos.y + po.headOffsetY + hBob; h.position.z = rh.pos.z + po.headOffsetZ;
      h.rotation.y = rh.rot.y + p.headLookRef.current.yaw; h.rotation.x = rh.rot.x + po.headTiltX + hPitchAdd; h.rotation.z = rh.rot.z + po.headRollZ + hRollAdd;
    }
  }
  if (nodes.Nose && (usingMixer || rest.Nose)) {
    const sq = rxKind === 'nose' ? 1 + 0.35 * rxK : 1, rn = usingMixer ? nodes.Nose.scale : rest.Nose!.scale;
    nodes.Nose.scale.set(rn.x * sq, rn.y / sq, rn.z * sq);
  }
  const inTwitch = !isSleeping && t >= p.nextTwitchRef.current && t <= p.nextTwitchRef.current + a.earTwitchDurationSec;
  if (t > p.nextTwitchRef.current + a.earTwitchDurationSec) p.nextTwitchRef.current = t + a.earTwitchIntervalSec + Math.random() * 2.2;
  const tw = inTwitch ? Math.sin(((t - p.nextTwitchRef.current) / a.earTwitchDurationSec) * Math.PI * 2) * a.earTwitchAmp : 0;
  const wig = (rxKind === 'head' || rxKind === 'nose' || rxKind === 'joy' ? Math.sin(t * 24) * 0.28 * rxK : 0) + mo.dirtyShake * 0.9 + feed.earWiggleZ;
  const earDroop = usingMixer ? (isSleeping ? 0 : m.earDroopZ) : po.earDroop + (isSleeping ? 0 : m.earDroopZ);
  if (nodes.Ear_L && (usingMixer || rest.Ear_L)) {
    nodes.Ear_L.rotation.z = (usingMixer ? nodes.Ear_L.rotation.z : rest.Ear_L!.rot.z) + earDroop + feed.earPerkZ + tw + wig;
    nodes.Ear_L.rotation.x = (usingMixer ? nodes.Ear_L.rotation.x : rest.Ear_L!.rot.x) + m.earDroopBackX + feed.earPerkX;
  }
  if (nodes.Ear_R && (usingMixer || rest.Ear_R)) {
    nodes.Ear_R.rotation.z = (usingMixer ? nodes.Ear_R.rotation.z : rest.Ear_R!.rot.z) - earDroop - feed.earPerkZ - tw * 0.5 - wig;
    nodes.Ear_R.rotation.x = (usingMixer ? nodes.Ear_R.rotation.x : rest.Ear_R!.rot.x) + m.earDroopBackX + feed.earPerkX;
  }
  PAW_KEYS.forEach((pKey, idx) => {
    const node = nodes[pKey], r = rest[pKey]; if (!node || (!usingMixer && !r)) return;
    const squirmPaw = squirming ? Math.max(0, Math.sin(t * pq.pawSpeed + (idx % 2 === 0 ? 0 : Math.PI))) * pq.pawLiftAmp : 0;
    const extraY = held ? -0.055 + Math.sin(t * 14 + idx * 1.4) * 0.035 : rxKind === 'paw' && rxPaw === pKey ? 0.11 * rxK : squirmPaw;
    const holdRot = held ? Math.sin(t * 13 + idx * 1.5) * 0.36 : 0, isFront = idx < 2;
    if (usingMixer) { node.position.y += extraY; node.rotation.x += holdRot; }
    else {
      node.position.y = r!.pos.y + (isFront ? po.pawFrontY : po.pawBackY) + extraY;
      node.position.z = r!.pos.z + (isFront ? po.pawFrontZ : po.pawBackZ);
      node.rotation.x += ((r!.rot.x + (isFront ? 0 : po.pawBackRotX) + holdRot) - node.rotation.x) * Math.min(1, dt * 14);
    }
  });
}
