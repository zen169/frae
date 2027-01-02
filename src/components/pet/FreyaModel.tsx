import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Vector3, type AnimationClip, type Mesh, type Object3D } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { FREYA_POSES_CONFIG, isSleepPose } from '../../config/freyaPosesConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';
import { useFreyaDrag } from '../../hooks/useFreyaDrag';
import type { ActiveRoom, ConsumeStyle, EquippedWardrobe, FeedingEvent, FreyaNodeName, FreyaPose, PetNeeds, ToiletPhase, TouchPart } from '../../types/game';
import { stepBedBounce, type BedBounceState } from '../../utils/bedBounce';
import { captureRestPoses, computeFeedingAnim, type PoseSnapshot } from '../../utils/freyaFeedingAnim';
import { createEyelidAnimState, createMouthAnimState, findMouthMorphTarget, type MouthMorphRef } from '../../utils/freyaFaceAnim';
import { createInitialMoodState, stepMoodState } from '../../utils/freyaMood';
import { collectNamedNodes, loadCustomGlbIfPresent, type FreyaNodeMap } from '../../utils/loadCustomGlb';
import type { PetPoseState } from './CameraRig';
import type { MouthWorldPos } from './FeedingParticles3D';
import { FreyaAccessories } from './FreyaAccessories';
import { FreyaDirtSpots } from './FreyaDirtSpots';
import { FreyaPoseSolver, resolveTargetPose } from './freyaPoseSolver';
import { createPawFloorGuard } from './freyaPoseTransitions';
import { applyFreyaRig, createSleepTwitchState } from './freyaRigApplier';
import { FreyaTemplate, type PawKey } from './FreyaTemplate';

const LOOK_SRC = { x: 0, y: 0 };
const WET_SHAKE_OUT = { active: false, env: 0, phase: 0 };
const MOUTH_W = new Vector3();
const HEAD_W = new Vector3();
const MOUTH_LOCAL_GLB = new Vector3(
  FEEDING_CONFIG.mouthLocalGlb[0],
  FEEDING_CONFIG.mouthLocalGlb[1],
  FEEDING_CONFIG.mouthLocalGlb[2]
);

export interface MouthScreenPos { x: number; y: number; valid: boolean }

interface ActiveReaction { kind: TouchPart | 'joy'; pawName: FreyaNodeName | null; startedAt: number; duration: number }
interface FreyaModelProps {
  activeRoom: ActiveRoom; isOnBed: boolean; isWardrobe: boolean; isBath: boolean; toiletPhase: ToiletPhase; visible?: boolean;
  commandedPose?: FreyaPose | null; spinTrigger?: number;
  soapDragRef?: React.MutableRefObject<ActiveSoapDragRef | null>; isBeingSoapedRef?: React.MutableRefObject<boolean>;
  isSprayingRef?: React.MutableRefObject<boolean>; wetShakeTrigger?: number;
  scrubWiggleRef?: React.MutableRefObject<number>; dirtFadeRef?: React.MutableRefObject<number[]>;
  dirtMeshRefs?: React.MutableRefObject<(Mesh | null)[]>; onNodesReady?: (nodes: FreyaNodeMap) => void;
  isDraggingPetRef: React.MutableRefObject<boolean>; isPickedUpRef: React.MutableRefObject<boolean>;
  bedBounceRef?: React.MutableRefObject<BedBounceState>;
  petPoseRef: React.MutableRefObject<PetPoseState>; isHiddenRef: React.MutableRefObject<boolean>;
  rootRefOut: React.MutableRefObject<Object3D | null>; isFoodHoveringRef?: React.MutableRefObject<boolean>;
  isFoodAboveRef?: React.MutableRefObject<boolean>;
  foodPointerRef?: React.MutableRefObject<{ x: number; y: number }>;
  mouthScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  headScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  mouthWorldPosRef?: React.MutableRefObject<MouthWorldPos>;
  feedingEvent?: FeedingEvent | null;
  needs: PetNeeds; isSleeping: boolean; soundMuted: boolean; equippedWardrobe: EquippedWardrobe; happyPulseId: number;
  onSetOnBed: (onBed: boolean) => void; onDropBathroomTub: () => void; onDropBathroomBooth: () => void; onDropBedroomCabinet: () => void;
  onClearPoseCommand?: () => void;
  onCustomModelStatus: (usingCustom: boolean) => void; onTouchPart: (part: TouchPart, clientX: number, clientY: number) => void;
}

export function FreyaModel({
  activeRoom, isOnBed, isWardrobe, isBath, toiletPhase, visible = true, commandedPose = null, spinTrigger = 0,
  soapDragRef, isBeingSoapedRef, isSprayingRef, wetShakeTrigger = 0,
  scrubWiggleRef, dirtFadeRef, dirtMeshRefs, onNodesReady, isDraggingPetRef, isPickedUpRef, bedBounceRef, petPoseRef, isHiddenRef, rootRefOut,
  isFoodHoveringRef, isFoodAboveRef, foodPointerRef, mouthScreenPosRef, headScreenPosRef, mouthWorldPosRef, feedingEvent = null, needs, isSleeping, soundMuted, equippedWardrobe, happyPulseId,
  onSetOnBed, onDropBathroomTub, onDropBathroomBooth, onDropBedroomCabinet, onClearPoseCommand, onCustomModelStatus, onTouchPart
}: FreyaModelProps) {
  const wrapperRef = useRef<Group>(null), templateRef = useRef<Group>(null), jawRef = useRef<Group>(null), smileRef = useRef<Mesh>(null);
  const footRefs = useRef<Partial<Record<PawKey, Group | null>>>({});
  const [customAsset, setCustomAsset] = useState<{ scene: Object3D; animations: AnimationClip[] } | null>(null);
  const [activeNodes, setActiveNodes] = useState<FreyaNodeMap>({});
  const nodesRef = useRef<FreyaNodeMap>({}), restRef = useRef<Partial<Record<FreyaNodeName, PoseSnapshot>>>({});
  const solverRef = useRef<FreyaPoseSolver>(new FreyaPoseSolver()), pawGuardRef = useRef(createPawFloorGuard());
  const needsRef = useRef(needs); needsRef.current = needs;
  const poseFlagsRef = useRef({ isSleeping, isOnBed, commandedPose, isBath, toiletPhase, isWardrobe });
  poseFlagsRef.current = { isSleeping, isOnBed, commandedPose, isBath, toiletPhase, isWardrobe };

  const animTimeRef = useRef(0), tailPhaseRef = useRef(0), moodRef = useRef(createInitialMoodState());
  const reactionRef = useRef<ActiveReaction | null>(null), headLookRef = useRef({ yaw: 0, pitch: 0 }), eyeLookRef = useRef({ yaw: 0, pitch: 0 }), eyebrowRef = useRef({ y: 0, tilt: 0 });
  const eatingStartRef = useRef<number | null>(null), eatingStyleRef = useRef<ConsumeStyle>('eat'), lastFeedIdRef = useRef(0);
  const catchStartRef = useRef<number | null>(null), crouchWeightRef = useRef(0), usingRealCatchRef = useRef(false);
  const spinStartRef = useRef<number | null>(null), wetShakeStartRef = useRef<number | null>(null), cmdWagUntilRef = useRef(0);
  const hoverWeightRef = useRef(0), nextTwitchRef = useRef(3.8), sleepTwitchRef = useRef(createSleepTwitchState()), prevCmdRef = useRef<FreyaPose | null>(commandedPose);
  const mouthMorphRef = useRef<MouthMorphRef | null>(null), eyelidStateRef = useRef(createEyelidAnimState()), mouthStateRef = useRef(createMouthAnimState());

  useEffect(() => {
    let alive = true;
    void loadCustomGlbIfPresent(PET_LAYOUT_CONFIG.modelUrl).then((loaded) => {
      if (!alive) return;
      if (loaded) { loaded.scene.name = loaded.scene.name || 'FreyaRoot'; setCustomAsset(loaded); onCustomModelStatus(true); } else onCustomModelStatus(false);
    });
    return () => { alive = false; };
  }, [onCustomModelStatus]);
  useEffect(() => {
    const activeRoot = customAsset?.scene ?? templateRef.current; if (!activeRoot) return;
    rootRefOut.current = activeRoot;
    const nodes = collectNamedNodes(activeRoot);
    nodesRef.current = nodes; setActiveNodes(nodes); restRef.current = captureRestPoses(nodes);
    mouthMorphRef.current = findMouthMorphTarget(activeRoot);
    solverRef.current.attach(activeRoot, customAsset?.animations ?? [], resolveTargetPose({ ...poseFlagsRef.current, isHeld: false }, 'stand'));
    onNodesReady?.(nodes);
    return () => { solverRef.current.dispose(); pawGuardRef.current.reset(activeRoot); };
  }, [customAsset, onNodesReady, rootRefOut]);
  useEffect(() => { if (commandedPose && commandedPose !== prevCmdRef.current) cmdWagUntilRef.current = animTimeRef.current + FREYA_POSES_CONFIG.commandTailWagSec; prevCmdRef.current = commandedPose; }, [commandedPose]);
  const canPlayHappyClip = useCallback(() => { const cur = solverRef.current.getCurrentPose(); return cur === 'stand' && resolveTargetPose({ ...poseFlagsRef.current, isHeld: false }, cur) === 'stand'; }, []);
  useEffect(() => { if (happyPulseId > 0) { reactionRef.current = { kind: 'joy', pawName: null, startedAt: animTimeRef.current, duration: 0.92 }; if (canPlayHappyClip()) solverRef.current.triggerOneShot('happy'); } }, [canPlayHappyClip, happyPulseId]);
  useEffect(() => { if (spinTrigger > 0) { spinStartRef.current = animTimeRef.current; reactionRef.current = { kind: 'joy', pawName: null, startedAt: animTimeRef.current, duration: FREYA_POSES_CONFIG.spinDurationSec }; if (canPlayHappyClip()) solverRef.current.triggerOneShot('happy'); } }, [canPlayHappyClip, spinTrigger]);
  useEffect(() => {
    if (!feedingEvent || feedingEvent.id === lastFeedIdRef.current) return;
    lastFeedIdRef.current = feedingEvent.id;
    eatingStyleRef.current = feedingEvent.consumeStyle;
    if (feedingEvent.mode === 'catch') {
      catchStartRef.current = animTimeRef.current;
      eatingStartRef.current = animTimeRef.current + FEEDING_CONFIG.jumpCatch.chewStartAfterCatchMs / 1000;
      const flags = poseFlagsRef.current;
      const canLeap = !flags.isSleeping && !flags.isOnBed && !flags.isBath && !flags.isWardrobe && (flags.toiletPhase === 'idle' || flags.toiletPhase === 'exiting');
      const startedClip = canLeap && solverRef.current.triggerJumpCatch();
      usingRealCatchRef.current = startedClip;
      if (startedClip) onClearPoseCommand?.();
      return;
    }
    catchStartRef.current = null;
    usingRealCatchRef.current = false;
    eatingStartRef.current = animTimeRef.current;
    // Never force standing `Eat` clip when Freya is sitting or laying!
    if (feedingEvent.consumeStyle === 'eat' && canPlayHappyClip()) {
      solverRef.current.triggerOneShot('eat');
    }
  }, [canPlayHappyClip, feedingEvent, onClearPoseCommand]);
  useEffect(() => { if (wetShakeTrigger > 0) wetShakeStartRef.current = animTimeRef.current; }, [wetShakeTrigger]);
  const handleTap = useCallback((part: TouchPart, pawName: FreyaNodeName | null, clientX: number, clientY: number) => {
    reactionRef.current = { kind: part, pawName, startedAt: animTimeRef.current, duration: PET_LAYOUT_CONFIG.animations.reactionDurations[part] };
    if (solverRef.current.usesMixer() && canPlayHappyClip()) solverRef.current.triggerOneShot('happy');
    onTouchPart(part, clientX, clientY);
  }, [canPlayHappyClip, onTouchPart]);
  const handlePickupStart = useCallback(() => { reactionRef.current = null; spinStartRef.current = null; cmdWagUntilRef.current = 0; onClearPoseCommand?.(); solverRef.current.interruptOnDrop('stand'); }, [onClearPoseCommand]);
  const handleDropLanding = useCallback((onBedDrop: boolean) => { reactionRef.current = null; spinStartRef.current = null; cmdWagUntilRef.current = 0; onClearPoseCommand?.(); solverRef.current.interruptOnDrop(onBedDrop ? 'lay' : 'stand'); }, [onClearPoseCommand]);
  const { handlePointerDown, stepPhysics } = useFreyaDrag({
    activeRoom, isOnBed, isSleeping, isWardrobe, isBath, toiletPhase, isDraggingPetRef, isPickedUpRef, bedBounceRef, rootRef: rootRefOut, soundMuted,
    onSetOnBed, onDropBathroomTub, onDropBathroomBooth, onDropBedroomCabinet, onPickupStart: handlePickupStart, onDropLanding: handleDropLanding, onTap: handleTap
  });

  useFrame((state, rawDelta) => {
    if (isHiddenRef.current || !visible || !wrapperRef.current) return;
    const dt = Math.min(rawDelta, 0.05), t = (animTimeRef.current += dt);
    const nodes = nodesRef.current, solver = solverRef.current, phys = stepPhysics(dt), usingMixer = solver.usesMixer();
    const jc = FEEDING_CONFIG.jumpCatch;
    const poseSleeping = isSleeping || isSleepPose(solver.getCurrentPose());
    const m = moodRef.current, mo = stepMoodState(m, needsRef.current, t, dt, poseSleeping);
    const hovering = Boolean(!poseSleeping && !isWardrobe && isFoodHoveringRef?.current);
    const hoveringAbove = Boolean(!poseSleeping && !isWardrobe && isFoodAboveRef?.current);
    const hasJumpReadyClip = usingMixer && solver.hasClip('jumpReady');
    const isCatchPlaying = usingRealCatchRef.current && solver.isAirborneOrCatching();

    if (usingMixer) solver.restorePreMixer();
    if (mouthMorphRef.current?.mesh.morphTargetInfluences) mouthMorphRef.current.mesh.morphTargetInfluences[mouthMorphRef.current.index] = 0;
    solver.update({
      dt, isSleeping, isOnBed, commandedPose, isBath, toiletPhase, isWardrobe,
      isHeld: phys.held, isReacting: Boolean(reactionRef.current),
      isJumpReady: hoveringAbove && !isCatchPlaying
    });
    if (usingMixer) solver.capturePostMixer(nodes);
    const curPose = solver.getCurrentPose();

    hoverWeightRef.current += ((hovering && !isCatchPlaying ? 1 : 0) - hoverWeightRef.current) * Math.min(1, dt * FEEDING_CONFIG.hoverBlendSpeed);
    const wantSynthCrouch = hoveringAbove && catchStartRef.current === null && !hasJumpReadyClip;
    crouchWeightRef.current += ((wantSynthCrouch ? 1 : 0) - crouchWeightRef.current) * Math.min(1, dt * jc.crouchBlendSpeed);

    let leapY = 0, catchMouthOpen = 0, catchLandFlex = 0;
    if (catchStartRef.current !== null) {
      if (phys.held) {
        catchStartRef.current = null;
        usingRealCatchRef.current = false;
        eatingStartRef.current = null;
      } else if (usingRealCatchRef.current) {
        // Real Blender `JumpCatch` clip drives the entire leap arc, apex `MouthOpen`, and front-first landing!
        if (!solver.isAirborneOrCatching()) {
          catchStartRef.current = null;
          usingRealCatchRef.current = false;
        }
      } else {
        const elapsed = t - catchStartRef.current;
        const synthDur = jc.syntheticJumpDurationSec;
        if (elapsed < synthDur) {
          const u = elapsed / synthDur;
          leapY = 4 * jc.jumpPeakY * u * (1 - u);
          const snapU = (u - 0.14) / 0.56;
          if (snapU > 0 && snapU < 1) catchMouthOpen = Math.sin(snapU * Math.PI);
        } else if (elapsed < synthDur + jc.landCushionSec) {
          const lu = (elapsed - synthDur) / jc.landCushionSec;
          catchLandFlex = Math.sin(lu * Math.PI) * 0.65;
        } else {
          catchStartRef.current = null;
        }
      }
    }

    const feed = computeFeedingAnim(t, hoverWeightRef.current, eatingStartRef.current, eatingStyleRef.current, crouchWeightRef.current, catchMouthOpen);
    const feedDur = eatingStyleRef.current === 'drink' ? FEEDING_CONFIG.drinkingDurationSec : FEEDING_CONFIG.eatingDurationSec;
    if (!feed.isEating && eatingStartRef.current !== null && t - eatingStartRef.current >= feedDur) eatingStartRef.current = null;
    let rxKind: TouchPart | 'joy' | null = null, rxPaw: FreyaNodeName | null = null, rxK = 0;
    if (reactionRef.current) {
      const u = (t - reactionRef.current.startedAt) / reactionRef.current.duration;
      if (u >= 1) reactionRef.current = null; else { rxKind = reactionRef.current.kind; rxPaw = reactionRef.current.pawName; rxK = Math.sin(u * Math.PI); }
    }

    let spinYawAdd = 0, spinHopY = 0;
    if (spinStartRef.current !== null) {
      const su = (t - spinStartRef.current) / FREYA_POSES_CONFIG.spinDurationSec;
      if (su >= 1 || phys.held) spinStartRef.current = null;
      else { const eased = su * su * (3 - 2 * su); spinYawAdd = eased * Math.PI * 2; spinHopY = curPose === 'stand' ? Math.abs(Math.sin(su * Math.PI * 2)) * FREYA_POSES_CONFIG.spinHopHeight * (1 - su * 0.2) : 0; }
    }

    const baseS = PET_LAYOUT_CONFIG.root.scale, bm = BATHROOM_CONFIG.bathMode;
    let scrubWig = 0;
    if (scrubWiggleRef && scrubWiggleRef.current > 0.002) { scrubWiggleRef.current *= Math.exp(-bm.scrubWiggleDecay * dt); scrubWig = Math.sin(t * bm.scrubSwayFreqRad) * bm.scrubWiggleAmpRad * scrubWiggleRef.current; }
    const bounceY = phys.held || phys.dropping ? 0 : usingMixer ? leapY : Math.max(leapY, curPose === 'stand' ? Math.max(spinHopY, rxKind === 'paw' ? 0.16 * rxK : rxKind === 'joy' ? Math.abs(Math.sin(t * 14)) * 0.16 * rxK : 0, feed.bounceY) : 0);
    const bedOffsetY = phys.onBed && !phys.held && !phys.dropping && bedBounceRef ? stepBedBounce(bedBounceRef.current, state.clock.elapsedTime).offsetY : 0;
    wrapperRef.current.position.set(phys.x, phys.y + bounceY + bedOffsetY, phys.z);
    wrapperRef.current.rotation.set(0, phys.yaw + spinYawAdd, phys.tiltZ + scrubWig * bm.scrubWrapperRollScale);
    wrapperRef.current.scale.setScalar(baseS);
    petPoseRef.current.x = phys.x; petPoseRef.current.y = phys.y + bounceY + bedOffsetY; petPoseRef.current.z = phys.z; petPoseRef.current.baseY = phys.baseY + bedOffsetY;

    let wsActive = false, wsEnv = 0, wsPhase = 0;
    if (wetShakeStartRef.current !== null) {
      const ws = BATHROOM_CONFIG.wetShake, wu = (t - wetShakeStartRef.current) / ws.durationSec;
      if (wu >= 1 || phys.held) wetShakeStartRef.current = null;
      else { wsActive = true; wsPhase = wu * ws.waveFreqHz * Math.PI * 2; wsEnv = Math.sin(Math.min(1, wu / 0.14) * Math.PI * 0.5) * Math.pow(Math.cos(Math.max(0, (wu - 0.65) / 0.35) * Math.PI * 0.5), 2); }
    }
    WET_SHAKE_OUT.active = wsActive; WET_SHAKE_OUT.env = wsEnv; WET_SHAKE_OUT.phase = wsPhase;
    const dragSoap = isBath && soapDragRef?.current?.active ? soapDragRef.current : null;
    if (dragSoap) { const r = state.gl.domElement.getBoundingClientRect(); LOOK_SRC.x = ((dragSoap.clientX - r.left) / r.width) * 2 - 1; LOOK_SRC.y = -((dragSoap.clientY - r.top) / r.height) * 2 + 1; }
    else if ((hovering || hoveringAbove) && !isCatchPlaying && foodPointerRef) { LOOK_SRC.x = foodPointerRef.current.x; LOOK_SRC.y = Math.min(1, foodPointerRef.current.y + (hoveringAbove ? (hasJumpReadyClip ? jc.crouchLookUpClipYOffset : jc.crouchLookUpYOffset) : 0)); }
    else if (isCatchPlaying) { LOOK_SRC.x = 0; LOOK_SRC.y = 0; }
    else { LOOK_SRC.x = state.pointer.x; LOOK_SRC.y = state.pointer.y; }
    const activeModel = customAsset?.scene ?? templateRef.current;
    if (usingMixer && customAsset && activeModel) pawGuardRef.current.update(activeModel, nodes, solver.isTransitioningOrBlending() && !solver.isSleepBellyOrRolling(), !phys.held && !phys.dropping && !solver.isAirborneOrCatching() && !solver.isSleepBellyOrRolling() && leapY <= 0.005 && phys.baseY === 0 && phys.y <= 0.002, baseS, phys.baseY, dt);
    if (headScreenPosRef) {
      if (nodes.Head) {
        nodes.Head.getWorldPosition(HEAD_W);
        HEAD_W.y += poseSleeping ? 0.24 : 0.2;
        HEAD_W.project(state.camera);
        const hOut = headScreenPosRef.current;
        hOut.x = (HEAD_W.x + 1) * 0.5; hOut.y = (1 - HEAD_W.y) * 0.5;
        hOut.valid = HEAD_W.z >= -1 && HEAD_W.z <= 1;
      } else headScreenPosRef.current.valid = false;
    }
    if (mouthScreenPosRef || mouthWorldPosRef) {
      if (nodes.Jaw) {
        nodes.Jaw.getWorldPosition(MOUTH_W);
        if (mouthWorldPosRef) { mouthWorldPosRef.current.pos.copy(MOUTH_W); mouthWorldPosRef.current.valid = true; }
        if (mouthScreenPosRef) { MOUTH_W.project(state.camera); const mOut = mouthScreenPosRef.current; mOut.x = (MOUTH_W.x + 1) * 0.5; mOut.y = (1 - MOUTH_W.y) * 0.5; mOut.valid = MOUTH_W.z >= -1 && MOUTH_W.z <= 1; }
      } else if (nodes.Head) {
        nodes.Head.updateWorldMatrix(true, false);
        MOUTH_W.copy(MOUTH_LOCAL_GLB).applyMatrix4(nodes.Head.matrixWorld);
        if (mouthWorldPosRef) { mouthWorldPosRef.current.pos.copy(MOUTH_W); mouthWorldPosRef.current.valid = true; }
        if (mouthScreenPosRef) { MOUTH_W.project(state.camera); const mOut = mouthScreenPosRef.current; mOut.x = (MOUTH_W.x + 1) * 0.5; mOut.y = (1 - MOUTH_W.y) * 0.5; mOut.valid = MOUTH_W.z >= -1 && MOUTH_W.z <= 1; }
      } else {
        if (mouthWorldPosRef) mouthWorldPosRef.current.valid = false;
        if (mouthScreenPosRef) mouthScreenPosRef.current.valid = false;
      }
    }
    if (catchLandFlex > 0.002) {
      phys.landFlex.neck += catchLandFlex * 0.65;
      phys.landFlex.head += catchLandFlex * 0.8;
      phys.landFlex.tail += catchLandFlex * 0.5;
    }
    applyFreyaRig({
      camera: state.camera, freyaRoot: activeModel,
      nodes, rest: restRef.current, usingMixer, po: solver.getPosture(), m, mo, feed, t, dt, isSleeping: poseSleeping, isSleepBelly: curPose === 'sleepBelly',
      held: phys.held, dangleWeight: phys.dangleWeight, squirming: !poseSleeping && toiletPhase === 'idle' && needsRef.current.bladder < BATHROOM_CONFIG.pottySquirm.bladderThreshold,
      hovering: (hovering || hoveringAbove) && !isCatchPlaying,
      calmJumpReady: Boolean(hasJumpReadyClip && !isCatchPlaying && (solver.isJumpReadyActive() || hoveringAbove)),
      energy: needsRef.current.energy, happiness: needsRef.current.happiness, landFlex: phys.landFlex,
      scrubWig, scrubActive: (scrubWiggleRef?.current ?? 0) > 0.1,
      isBeingSoaped: Boolean(isBath && isBeingSoapedRef?.current), isShowering: Boolean(isBath && isSprayingRef?.current),
      wetShake: WET_SHAKE_OUT, cmdWagActive: t < cmdWagUntilRef.current,
      rxKind, rxPaw, rxK, pointerX: LOOK_SRC.x, pointerY: LOOK_SRC.y, smileMesh: customAsset ? null : smileRef.current,
      mouthMorphRef, eyelidStateRef, mouthStateRef, footRefs, tailPhaseRef, headLookRef, eyeLookRef, eyebrowRef, nextTwitchRef, sleepTwitchRef
    });
  });

  return (
    <group ref={wrapperRef} visible={visible} position={PET_LAYOUT_CONFIG.root.position} scale={PET_LAYOUT_CONFIG.root.scale} onPointerDown={(e) => { if (visible) handlePointerDown(e); }}>
      {customAsset ? <primitive object={customAsset.scene} /> : <FreyaTemplate ref={templateRef} jawRef={jawRef} smileRef={smileRef} footRefs={footRefs} />}
      <FreyaAccessories nodes={activeNodes} equipped={equippedWardrobe} isCustomGlb={Boolean(customAsset)} freyaRoot={customAsset?.scene ?? null} hideAccessories={isBath} />
      <FreyaDirtSpots nodes={activeNodes} cleanliness={needs.cleanliness} dirtFadeRef={dirtFadeRef} dirtMeshRefs={dirtMeshRefs} isCustomGlb={Boolean(customAsset)} />
    </group>
  );
}
