import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, type Mesh, type Object3D } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { useFreyaDrag } from '../../hooks/useFreyaDrag';
import type { ActiveRoom, EquippedWardrobe, FreyaNodeName, PetNeeds, ToiletPhase, TouchPart } from '../../types/game';
import { applyMouthNodes, captureRestPoses, computeFeedingAnim, type PoseSnapshot } from '../../utils/freyaFeedingAnim';
import { createInitialMoodState, stepMoodState } from '../../utils/freyaMood';
import { collectNamedNodes, loadCustomGlbIfPresent, type FreyaNodeMap } from '../../utils/loadCustomGlb';
import type { PetPoseState } from './CameraRig';
import { FreyaAccessories } from './FreyaAccessories';
import { FreyaDirtSpots } from './FreyaDirtSpots';
import { FreyaTemplate } from './FreyaTemplate';

interface ActiveReaction { kind: TouchPart | 'joy'; pawName: FreyaNodeName | null; startedAt: number; duration: number }
interface FreyaModelProps {
  activeRoom: ActiveRoom; isOnBed: boolean; isWardrobe: boolean; isBath: boolean; toiletPhase: ToiletPhase; visible?: boolean;
  scrubWiggleRef?: React.MutableRefObject<number>; dirtFadeRef?: React.MutableRefObject<number[]>;
  dirtMeshRefs?: React.MutableRefObject<(Mesh | null)[]>; onNodesReady?: (nodes: FreyaNodeMap) => void;
  isDraggingPetRef: React.MutableRefObject<boolean>; isPickedUpRef: React.MutableRefObject<boolean>;
  petPoseRef: React.MutableRefObject<PetPoseState>; isHiddenRef: React.MutableRefObject<boolean>;
  rootRefOut: React.MutableRefObject<Object3D | null>; isFoodHoveringRef?: React.MutableRefObject<boolean>;
  foodPointerRef?: React.MutableRefObject<{ x: number; y: number }>; eatingTrigger?: number;
  needs: PetNeeds; isSleeping: boolean; soundMuted: boolean; equippedWardrobe: EquippedWardrobe; happyPulseId: number;
  onSetOnBed: (onBed: boolean) => void; onDropBathroomTub: () => void; onDropBathroomBooth: () => void; onDropBedroomCabinet: () => void;
  onCustomModelStatus: (usingCustom: boolean) => void; onTouchPart: (part: TouchPart, clientX: number, clientY: number) => void;
}

const PAW_KEYS = ['Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'] as const;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function FreyaModel({
  activeRoom, isOnBed, isWardrobe, isBath, toiletPhase, visible = true, scrubWiggleRef, dirtFadeRef, dirtMeshRefs, onNodesReady, isDraggingPetRef, isPickedUpRef, petPoseRef, isHiddenRef, rootRefOut,
  isFoodHoveringRef, foodPointerRef, eatingTrigger = 0, needs, isSleeping, soundMuted,
  equippedWardrobe, happyPulseId, onSetOnBed, onDropBathroomTub, onDropBathroomBooth, onDropBedroomCabinet, onCustomModelStatus, onTouchPart
}: FreyaModelProps) {
  const wrapperRef = useRef<Group>(null), templateRef = useRef<Group>(null), smileRef = useRef<Mesh>(null);
  const [customScene, setCustomScene] = useState<Object3D | null>(null), [activeNodes, setActiveNodes] = useState<FreyaNodeMap>({});
  const nodesRef = useRef<FreyaNodeMap>({}), restRef = useRef<Partial<Record<FreyaNodeName, PoseSnapshot>>>({});
  const needsRef = useRef(needs); needsRef.current = needs;

  const animTimeRef = useRef(0), tailPhaseRef = useRef(0), moodRef = useRef(createInitialMoodState());
  const reactionRef = useRef<ActiveReaction | null>(null), headLookRef = useRef({ yaw: 0, pitch: 0 });
  const eatingStartRef = useRef<number | null>(null), hoverWeightRef = useRef(0);
  const nextBlinkRef = useRef(2.2), nextTwitchRef = useRef(3.8);

  useEffect(() => {
    let alive = true;
    void loadCustomGlbIfPresent(PET_LAYOUT_CONFIG.modelUrl).then((scene) => {
      if (!alive) return;
      if (scene) { scene.name = scene.name || 'FreyaRoot'; setCustomScene(scene); onCustomModelStatus(true); }
      else onCustomModelStatus(false);
    });
    return () => { alive = false; };
  }, [onCustomModelStatus]);

  useEffect(() => {
    const activeRoot = customScene ?? templateRef.current;
    if (!activeRoot) return;
    rootRefOut.current = activeRoot;
    const nodes = collectNamedNodes(activeRoot);
    nodesRef.current = nodes; setActiveNodes(nodes); restRef.current = captureRestPoses(nodes);
    onNodesReady?.(nodes);
  }, [customScene, onNodesReady, rootRefOut]);

  useEffect(() => { if (happyPulseId > 0) reactionRef.current = { kind: 'joy', pawName: null, startedAt: animTimeRef.current, duration: 0.92 }; }, [happyPulseId]);
  useEffect(() => { if (eatingTrigger > 0) eatingStartRef.current = animTimeRef.current; }, [eatingTrigger]);

  const handleTap = useCallback((part: TouchPart, pawName: FreyaNodeName | null, clientX: number, clientY: number) => {
    reactionRef.current = { kind: part, pawName, startedAt: animTimeRef.current, duration: PET_LAYOUT_CONFIG.animations.reactionDurations[part] };
    onTouchPart(part, clientX, clientY);
  }, [onTouchPart]);

  const { handlePointerDown, stepPhysics } = useFreyaDrag({
    activeRoom, isOnBed, isSleeping, isWardrobe, isBath, toiletPhase, isDraggingPetRef, isPickedUpRef, soundMuted,
    onSetOnBed, onDropBathroomTub, onDropBathroomBooth, onDropBedroomCabinet, onTap: handleTap
  });

  useFrame((state, rawDelta) => {
    if (isHiddenRef.current || !visible || !wrapperRef.current) return;
    const dt = Math.min(rawDelta, 0.05), t = (animTimeRef.current += dt);
    const a = PET_LAYOUT_CONFIG.animations, ht = PET_LAYOUT_CONFIG.headTracking;
    const nodes = nodesRef.current, rest = restRef.current, m = moodRef.current;
    const mo = stepMoodState(m, needsRef.current, t, dt, isSleeping);

    const hovering = Boolean(!isSleeping && !isWardrobe && isFoodHoveringRef?.current);
    hoverWeightRef.current += ((hovering ? 1 : 0) - hoverWeightRef.current) * Math.min(1, dt * FEEDING_CONFIG.hoverBlendSpeed);
    const feed = computeFeedingAnim(t, hoverWeightRef.current, eatingStartRef.current);
    if (!feed.isEating && eatingStartRef.current !== null && t - eatingStartRef.current >= FEEDING_CONFIG.eatingDurationSec) eatingStartRef.current = null;

    let rxKind: TouchPart | 'joy' | null = null, rxPaw: FreyaNodeName | null = null, rxK = 0;
    if (reactionRef.current) {
      const u = (t - reactionRef.current.startedAt) / reactionRef.current.duration;
      if (u >= 1) reactionRef.current = null; else { rxKind = reactionRef.current.kind; rxPaw = reactionRef.current.pawName; rxK = Math.sin(u * Math.PI); }
    }

    const phys = stepPhysics(dt), baseS = PET_LAYOUT_CONFIG.root.scale;
    const bm = BATHROOM_CONFIG.bathMode;
    let scrubWig = 0;
    if (scrubWiggleRef && scrubWiggleRef.current > 0.01) {
      scrubWiggleRef.current = Math.max(0, scrubWiggleRef.current - dt * bm.scrubWiggleDecay);
      scrubWig = Math.sin(t * 24) * bm.scrubWiggleAmpRad * scrubWiggleRef.current;
    }
    const bounceY = phys.held || phys.dropping ? 0 : Math.max(rxKind === 'paw' ? 0.16 * rxK : rxKind === 'joy' ? Math.abs(Math.sin(t * 14)) * 0.19 * rxK : 0, feed.bounceY);
    wrapperRef.current.position.set(phys.x, phys.y + bounceY, phys.z);
    wrapperRef.current.rotation.set(0, phys.yaw, phys.tiltZ + scrubWig * 0.45);
    wrapperRef.current.scale.set(baseS * (1 + phys.squash * 0.65), baseS * (1 - phys.squash), baseS * (1 + phys.squash * 0.65));
    petPoseRef.current.x = phys.x; petPoseRef.current.y = phys.y + bounceY; petPoseRef.current.z = phys.z; petPoseRef.current.baseY = phys.baseY;

    const pq = BATHROOM_CONFIG.pottySquirm;
    const isSquirming = !isSleeping && toiletPhase === 'idle' && needsRef.current.bladder < pq.bladderThreshold;
    const squirmHip = isSquirming ? Math.sin(t * pq.hipSpeed) * pq.hipAmpRad : 0;
    const breathRate = (isSleeping ? a.breathSpeed * 0.6 : a.breathSpeed) * m.breathSpeedMult;
    const breath = Math.sin(t * breathRate) * (isSleeping ? a.breathAmount * 1.25 : a.breathAmount);
    if (nodes.Body && rest.Body) {
      const sleepWide = isSleeping ? 1.05 : 1, sleepLow = isSleeping ? 0.92 : 1;
      nodes.Body.scale.set(rest.Body.scale.x * (1 + breath * 0.65) * sleepWide, rest.Body.scale.y * (1 - breath * 0.55) * sleepLow, rest.Body.scale.z * (1 + breath * 0.5) * sleepWide);
      nodes.Body.rotation.x = rest.Body.rot.x + feed.bodyPitchX + (isSleeping ? 0.12 : 0);
      nodes.Body.rotation.z = rest.Body.rot.z + (rxKind === 'body' ? Math.sin(t * 28) * 0.14 * rxK : 0) + mo.hungerSway + mo.dirtyShake + mo.grumbleWiggle + squirmHip + scrubWig;
    }

    if (nodes.Tail && rest.Tail) {
      const excited = !isSleeping && (phys.held || rxKind === 'body' || rxKind === 'head' || rxKind === 'joy' || feed.excitedTail || (scrubWiggleRef?.current ?? 0) > 0.1);
      const wagSpeed = isSleeping ? a.tailWagSpeed * 0.35 : feed.excitedTail ? feed.tailWagSpeed : excited ? a.tailFastWagSpeed : a.tailWagSpeed * m.tailSpeedMult;
      const wagAmp = isSleeping ? a.tailWagAmp * 0.25 : feed.excitedTail ? feed.tailWagAmp : excited ? a.tailFastWagAmp : a.tailWagAmp * m.tailAmpMult;
      tailPhaseRef.current += dt * wagSpeed;
      nodes.Tail.rotation.z = rest.Tail.rot.z + Math.sin(tailPhaseRef.current) * wagAmp;
    }

    const blinkDur = a.blinkDurationSec * m.blinkDurationMult;
    const inBlink = t >= nextBlinkRef.current && t <= nextBlinkRef.current + blinkDur;
    if (t > nextBlinkRef.current + blinkDur) nextBlinkRef.current = t + (a.blinkIntervalSec + Math.random() * a.blinkJitterSec) * m.blinkIntervalMult;
    const eyeY = isSleeping || inBlink || rxKind === 'nose' || feed.eyeSquint ? 0.1 : hovering ? Math.min(1.08, m.eyeScaleY * 1.15) : m.eyeScaleY;
    (['Eye_L', 'Eye_R'] as const).forEach((k) => { if (nodes[k] && rest[k]) nodes[k]!.scale.set(rest[k]!.scale.x, rest[k]!.scale.y * eyeY, rest[k]!.scale.z); });
    applyMouthNodes(nodes, rest, feed, m.tongueScale);
    if (smileRef.current && !customScene) {
      const sc = feed.smileOverride ?? m.smileCurve;
      smileRef.current.rotation.z = sc >= 0 ? Math.PI : 0; smileRef.current.scale.y = Math.max(0.1, Math.abs(sc));
      smileRef.current.position.y = 0.118 + (sc >= 0 ? 0.022 : 0.028) * sc;
    }

    const lookSrc = hovering && foodPointerRef ? foodPointerRef.current : state.pointer;
    const lookK = 1 - Math.exp(-ht.lerpSpeed * (hovering ? 1.5 : 1) * dt);
    headLookRef.current.yaw += ((isSleeping ? 0 : clamp(lookSrc.x * ht.maxYaw, -ht.maxYaw, ht.maxYaw)) - headLookRef.current.yaw) * lookK;
    headLookRef.current.pitch += ((isSleeping ? 0 : clamp(-lookSrc.y * ht.maxPitch, -ht.maxPitch, ht.maxPitch)) - headLookRef.current.pitch) * lookK;
    if (nodes.Head && rest.Head) {
      nodes.Head.position.y = rest.Head.pos.y + Math.sin(t * breathRate - 0.5) * a.headBobAmount + (rxKind === 'head' || rxKind === 'joy' ? 0.08 * rxK : 0) + feed.headBobY + (isSleeping ? -0.05 : 0);
      nodes.Head.rotation.y = rest.Head.rot.y + headLookRef.current.yaw;
      nodes.Head.rotation.x = rest.Head.rot.x + headLookRef.current.pitch + (isSleeping ? 0.24 : m.headNodPitch + mo.sleepyNod) + feed.headPitchX + (rxKind === 'nose' ? -0.32 * rxK : 0);
      nodes.Head.rotation.z = rest.Head.rot.z + (isSleeping ? 0.15 : mo.hungerTilt + mo.dirtyShake * 1.15 + mo.grumbleWiggle * 0.8) + feed.headRollZ + (rxKind === 'head' || rxKind === 'joy' ? Math.sin(t * 18) * 0.18 * rxK : 0) - scrubWig * 0.9;
    }
    if (nodes.Nose && rest.Nose) { const sq = rxKind === 'nose' ? 1 + 0.35 * rxK : 1; nodes.Nose.scale.set(rest.Nose.scale.x * sq, rest.Nose.scale.y / sq, rest.Nose.scale.z * sq); }

    const inTwitch = !isSleeping && t >= nextTwitchRef.current && t <= nextTwitchRef.current + a.earTwitchDurationSec;
    if (t > nextTwitchRef.current + a.earTwitchDurationSec) nextTwitchRef.current = t + a.earTwitchIntervalSec + Math.random() * 2.2;
    const tw = inTwitch ? Math.sin(((t - nextTwitchRef.current) / a.earTwitchDurationSec) * Math.PI * 2) * a.earTwitchAmp : 0;
    const wig = (rxKind === 'head' || rxKind === 'nose' || rxKind === 'joy' ? Math.sin(t * 24) * 0.28 * rxK : 0) + mo.dirtyShake * 0.9 + feed.earWiggleZ;
    if (nodes.Ear_L && rest.Ear_L) { nodes.Ear_L.rotation.z = rest.Ear_L.rot.z + m.earDroopZ + feed.earPerkZ + tw + wig; nodes.Ear_L.rotation.x = rest.Ear_L.rot.x + m.earDroopBackX + feed.earPerkX; }
    if (nodes.Ear_R && rest.Ear_R) { nodes.Ear_R.rotation.z = rest.Ear_R.rot.z - m.earDroopZ - feed.earPerkZ - tw * 0.5 - wig; nodes.Ear_R.rotation.x = rest.Ear_R.rot.x + m.earDroopBackX + feed.earPerkX; }

    PAW_KEYS.forEach((pKey, idx) => {
      const node = nodes[pKey], r = rest[pKey]; if (!node || !r) return;
      const squirmPaw = isSquirming ? Math.max(0, Math.sin(t * pq.pawSpeed + (idx % 2 === 0 ? 0 : Math.PI))) * pq.pawLiftAmp : 0;
      node.position.y = r.pos.y + (phys.held ? -0.055 + Math.sin(t * 14 + idx * 1.4) * 0.035 : rxKind === 'paw' && rxPaw === pKey ? 0.11 * rxK : squirmPaw);
      node.rotation.x += ((r.rot.x + (phys.held ? Math.sin(t * 13 + idx * 1.5) * 0.36 : 0)) - node.rotation.x) * Math.min(1, dt * 14);
    });
  });

  return (
    <group ref={wrapperRef} visible={visible} position={PET_LAYOUT_CONFIG.root.position} scale={PET_LAYOUT_CONFIG.root.scale} onPointerDown={(e) => { if (visible) handlePointerDown(e); }}>
      {customScene ? <primitive object={customScene} /> : <FreyaTemplate ref={templateRef} smileRef={smileRef} />}
      <FreyaAccessories nodes={activeNodes} equipped={equippedWardrobe} />
      <FreyaDirtSpots nodes={activeNodes} cleanliness={needs.cleanliness} dirtFadeRef={dirtFadeRef} dirtMeshRefs={dirtMeshRefs} />
    </group>
  );
}
