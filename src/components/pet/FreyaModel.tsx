import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, type AnimationClip, type Mesh, type Object3D } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { FREYA_POSES_CONFIG } from '../../config/freyaPosesConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { useFreyaDrag } from '../../hooks/useFreyaDrag';
import type { ActiveRoom, EquippedWardrobe, FreyaNodeName, FreyaPose, PetNeeds, ToiletPhase, TouchPart } from '../../types/game';
import { captureRestPoses, computeFeedingAnim, type PoseSnapshot } from '../../utils/freyaFeedingAnim';
import { createEyelidAnimState, createMouthAnimState, findMouthMorphTarget, type MouthMorphRef } from '../../utils/freyaFaceAnim';
import { createInitialMoodState, stepMoodState } from '../../utils/freyaMood';
import { collectNamedNodes, loadCustomGlbIfPresent, type FreyaNodeMap } from '../../utils/loadCustomGlb';
import type { PetPoseState } from './CameraRig';
import { FreyaAccessories } from './FreyaAccessories';
import { FreyaDirtSpots } from './FreyaDirtSpots';
import { FreyaPoseSolver, resolveTargetPose } from './freyaPoseSolver';
import { applyFreyaRig } from './freyaRigApplier';
import { FreyaTemplate, type PawKey } from './FreyaTemplate';

interface ActiveReaction { kind: TouchPart | 'joy'; pawName: FreyaNodeName | null; startedAt: number; duration: number }
interface FreyaModelProps {
  activeRoom: ActiveRoom; isOnBed: boolean; isWardrobe: boolean; isBath: boolean; toiletPhase: ToiletPhase; visible?: boolean;
  commandedPose?: FreyaPose | null; spinTrigger?: number;
  scrubWiggleRef?: React.MutableRefObject<number>; dirtFadeRef?: React.MutableRefObject<number[]>;
  dirtMeshRefs?: React.MutableRefObject<(Mesh | null)[]>; onNodesReady?: (nodes: FreyaNodeMap) => void;
  isDraggingPetRef: React.MutableRefObject<boolean>; isPickedUpRef: React.MutableRefObject<boolean>;
  petPoseRef: React.MutableRefObject<PetPoseState>; isHiddenRef: React.MutableRefObject<boolean>;
  rootRefOut: React.MutableRefObject<Object3D | null>; isFoodHoveringRef?: React.MutableRefObject<boolean>;
  foodPointerRef?: React.MutableRefObject<{ x: number; y: number }>; eatingTrigger?: number;
  needs: PetNeeds; isSleeping: boolean; soundMuted: boolean; equippedWardrobe: EquippedWardrobe; happyPulseId: number;
  onSetOnBed: (onBed: boolean) => void; onDropBathroomTub: () => void; onDropBathroomBooth: () => void; onDropBedroomCabinet: () => void;
  onClearPoseCommand?: () => void;
  onCustomModelStatus: (usingCustom: boolean) => void; onTouchPart: (part: TouchPart, clientX: number, clientY: number) => void;
}

export function FreyaModel({
  activeRoom, isOnBed, isWardrobe, isBath, toiletPhase, visible = true, commandedPose = null, spinTrigger = 0,
  scrubWiggleRef, dirtFadeRef, dirtMeshRefs, onNodesReady, isDraggingPetRef, isPickedUpRef, petPoseRef, isHiddenRef, rootRefOut,
  isFoodHoveringRef, foodPointerRef, eatingTrigger = 0, needs, isSleeping, soundMuted, equippedWardrobe, happyPulseId,
  onSetOnBed, onDropBathroomTub, onDropBathroomBooth, onDropBedroomCabinet, onClearPoseCommand, onCustomModelStatus, onTouchPart
}: FreyaModelProps) {
  const wrapperRef = useRef<Group>(null), templateRef = useRef<Group>(null), jawRef = useRef<Group>(null), smileRef = useRef<Mesh>(null);
  const footRefs = useRef<Partial<Record<PawKey, Group | null>>>({});
  const [customAsset, setCustomAsset] = useState<{ scene: Object3D; animations: AnimationClip[] } | null>(null);
  const [activeNodes, setActiveNodes] = useState<FreyaNodeMap>({});
  const nodesRef = useRef<FreyaNodeMap>({}), restRef = useRef<Partial<Record<FreyaNodeName, PoseSnapshot>>>({});
  const solverRef = useRef<FreyaPoseSolver>(new FreyaPoseSolver());
  const needsRef = useRef(needs); needsRef.current = needs;
  const poseFlagsRef = useRef({ isSleeping, isOnBed, commandedPose, isBath, toiletPhase, isWardrobe });
  poseFlagsRef.current = { isSleeping, isOnBed, commandedPose, isBath, toiletPhase, isWardrobe };

  const animTimeRef = useRef(0), tailPhaseRef = useRef(0), moodRef = useRef(createInitialMoodState());
  const reactionRef = useRef<ActiveReaction | null>(null), headLookRef = useRef({ yaw: 0, pitch: 0 }), eyeLookRef = useRef({ yaw: 0, pitch: 0 }), eyebrowRef = useRef({ y: 0, tilt: 0 });
  const eatingStartRef = useRef<number | null>(null), spinStartRef = useRef<number | null>(null), cmdWagUntilRef = useRef(0);
  const hoverWeightRef = useRef(0), nextTwitchRef = useRef(3.8), prevCmdRef = useRef<FreyaPose | null>(commandedPose);
  const mouthMorphRef = useRef<MouthMorphRef | null>(null), eyelidStateRef = useRef(createEyelidAnimState()), mouthStateRef = useRef(createMouthAnimState());

  useEffect(() => {
    let alive = true;
    void loadCustomGlbIfPresent(PET_LAYOUT_CONFIG.modelUrl).then((loaded) => {
      if (!alive) return;
      if (loaded) { loaded.scene.name = loaded.scene.name || 'FreyaRoot'; setCustomAsset(loaded); onCustomModelStatus(true); }
      else onCustomModelStatus(false);
    });
    return () => { alive = false; };
  }, [onCustomModelStatus]);

  useEffect(() => {
    const activeRoot = customAsset?.scene ?? templateRef.current;
    if (!activeRoot) return;
    rootRefOut.current = activeRoot;
    const nodes = collectNamedNodes(activeRoot);
    nodesRef.current = nodes; setActiveNodes(nodes); restRef.current = captureRestPoses(nodes);
    mouthMorphRef.current = findMouthMorphTarget(activeRoot);
    solverRef.current.attach(activeRoot, customAsset?.animations ?? [], resolveTargetPose({ ...poseFlagsRef.current, isHeld: false }, 'stand'));
    onNodesReady?.(nodes);
    return () => { solverRef.current.dispose(); };
  }, [customAsset, onNodesReady, rootRefOut]);

  useEffect(() => {
    if (commandedPose && commandedPose !== prevCmdRef.current) cmdWagUntilRef.current = animTimeRef.current + FREYA_POSES_CONFIG.commandTailWagSec;
    prevCmdRef.current = commandedPose;
  }, [commandedPose]);
  useEffect(() => {
    if (happyPulseId <= 0) return;
    reactionRef.current = { kind: 'joy', pawName: null, startedAt: animTimeRef.current, duration: 0.92 };
    solverRef.current.triggerOneShot('happy');
  }, [happyPulseId]);
  useEffect(() => {
    if (spinTrigger <= 0) return;
    spinStartRef.current = animTimeRef.current;
    reactionRef.current = { kind: 'joy', pawName: null, startedAt: animTimeRef.current, duration: FREYA_POSES_CONFIG.spinDurationSec };
    solverRef.current.triggerOneShot('happy');
  }, [spinTrigger]);
  useEffect(() => {
    if (eatingTrigger <= 0) return;
    eatingStartRef.current = animTimeRef.current;
    solverRef.current.triggerOneShot('eat');
  }, [eatingTrigger]);
  const handleTap = useCallback((part: TouchPart, pawName: FreyaNodeName | null, clientX: number, clientY: number) => {
    reactionRef.current = { kind: part, pawName, startedAt: animTimeRef.current, duration: PET_LAYOUT_CONFIG.animations.reactionDurations[part] };
    if (!poseFlagsRef.current.isSleeping && solverRef.current.usesMixer()) solverRef.current.triggerOneShot('happy');
    onTouchPart(part, clientX, clientY);
  }, [onTouchPart]);
  const handlePickupStart = useCallback(() => {
    reactionRef.current = null; spinStartRef.current = null; cmdWagUntilRef.current = 0;
    onClearPoseCommand?.(); solverRef.current.interruptOnDrop('stand');
  }, [onClearPoseCommand]);
  const handleDropLanding = useCallback((onBedDrop: boolean) => {
    reactionRef.current = null; spinStartRef.current = null; cmdWagUntilRef.current = 0;
    onClearPoseCommand?.(); solverRef.current.interruptOnDrop(onBedDrop ? 'lay' : 'stand');
  }, [onClearPoseCommand]);
  const { handlePointerDown, stepPhysics } = useFreyaDrag({
    activeRoom, isOnBed, isSleeping, isWardrobe, isBath, toiletPhase, isDraggingPetRef, isPickedUpRef, rootRef: rootRefOut, soundMuted,
    onSetOnBed, onDropBathroomTub, onDropBathroomBooth, onDropBedroomCabinet, onPickupStart: handlePickupStart, onDropLanding: handleDropLanding, onTap: handleTap
  });

  useFrame((state, rawDelta) => {
    if (isHiddenRef.current || !visible || !wrapperRef.current) return;
    const dt = Math.min(rawDelta, 0.05), t = (animTimeRef.current += dt);
    const nodes = nodesRef.current, solver = solverRef.current, phys = stepPhysics(dt), usingMixer = solver.usesMixer();
    const poseSleeping = isSleeping || solver.getCurrentPose() === 'sleep';
    const m = moodRef.current, mo = stepMoodState(m, needsRef.current, t, dt, poseSleeping);

    if (usingMixer) solver.restorePreMixer();
    if (mouthMorphRef.current?.mesh.morphTargetInfluences) mouthMorphRef.current.mesh.morphTargetInfluences[mouthMorphRef.current.index] = 0;
    solver.update({ dt, isSleeping, isOnBed, commandedPose, isBath, toiletPhase, isWardrobe, isHeld: phys.held });
    if (usingMixer) solver.capturePostMixer(nodes);

    const hovering = Boolean(!poseSleeping && !isWardrobe && isFoodHoveringRef?.current);
    hoverWeightRef.current += ((hovering ? 1 : 0) - hoverWeightRef.current) * Math.min(1, dt * FEEDING_CONFIG.hoverBlendSpeed);
    const feed = computeFeedingAnim(t, hoverWeightRef.current, eatingStartRef.current);
    if (!feed.isEating && eatingStartRef.current !== null && t - eatingStartRef.current >= FEEDING_CONFIG.eatingDurationSec) eatingStartRef.current = null;
    let rxKind: TouchPart | 'joy' | null = null, rxPaw: FreyaNodeName | null = null, rxK = 0;
    if (reactionRef.current) {
      const u = (t - reactionRef.current.startedAt) / reactionRef.current.duration;
      if (u >= 1) reactionRef.current = null; else { rxKind = reactionRef.current.kind; rxPaw = reactionRef.current.pawName; rxK = Math.sin(u * Math.PI); }
    }

    let spinYawAdd = 0, spinHopY = 0;
    if (spinStartRef.current !== null) {
      const su = (t - spinStartRef.current) / FREYA_POSES_CONFIG.spinDurationSec;
      if (su >= 1 || phys.held) spinStartRef.current = null;
      else { const eased = su * su * (3 - 2 * su); spinYawAdd = eased * Math.PI * 2; spinHopY = Math.abs(Math.sin(su * Math.PI * 2)) * FREYA_POSES_CONFIG.spinHopHeight * (1 - su * 0.2); }
    }

    const baseS = PET_LAYOUT_CONFIG.root.scale, bm = BATHROOM_CONFIG.bathMode;
    let scrubWig = 0;
    if (scrubWiggleRef && scrubWiggleRef.current > 0.01) { scrubWiggleRef.current = Math.max(0, scrubWiggleRef.current - dt * bm.scrubWiggleDecay); scrubWig = Math.sin(t * 24) * bm.scrubWiggleAmpRad * scrubWiggleRef.current; }
    const bounceY = phys.held || phys.dropping || usingMixer ? 0 : Math.max(spinHopY, rxKind === 'paw' ? 0.16 * rxK : rxKind === 'joy' ? Math.abs(Math.sin(t * 14)) * 0.16 * rxK : 0, feed.bounceY);
    wrapperRef.current.position.set(phys.x, phys.y + bounceY, phys.z);
    wrapperRef.current.rotation.set(0, phys.yaw + spinYawAdd, phys.tiltZ + scrubWig * 0.45);
    wrapperRef.current.scale.setScalar(baseS);
    petPoseRef.current.x = phys.x; petPoseRef.current.y = phys.y + bounceY; petPoseRef.current.z = phys.z; petPoseRef.current.baseY = phys.baseY;

    const lookSrc = hovering && foodPointerRef ? foodPointerRef.current : state.pointer;
    applyFreyaRig({
      camera: state.camera, freyaRoot: customAsset?.scene ?? templateRef.current,
      nodes, rest: restRef.current, usingMixer, po: solver.getPosture(), m, mo, feed, t, dt, isSleeping: poseSleeping,
      held: phys.held, squirming: !poseSleeping && toiletPhase === 'idle' && needsRef.current.bladder < BATHROOM_CONFIG.pottySquirm.bladderThreshold,
      hovering, energy: needsRef.current.energy, happiness: needsRef.current.happiness, landFlex: phys.landFlex,
      scrubWig, scrubActive: (scrubWiggleRef?.current ?? 0) > 0.1, cmdWagActive: t < cmdWagUntilRef.current,
      rxKind, rxPaw, rxK, pointerX: lookSrc.x, pointerY: lookSrc.y, smileMesh: customAsset ? null : smileRef.current,
      mouthMorphRef, eyelidStateRef, mouthStateRef, footRefs, tailPhaseRef, headLookRef, eyeLookRef, eyebrowRef, nextTwitchRef
    });
  });

  return (
    <group ref={wrapperRef} visible={visible} position={PET_LAYOUT_CONFIG.root.position} scale={PET_LAYOUT_CONFIG.root.scale} onPointerDown={(e) => { if (visible) handlePointerDown(e); }}>
      {customAsset ? <primitive object={customAsset.scene} /> : <FreyaTemplate ref={templateRef} jawRef={jawRef} smileRef={smileRef} footRefs={footRefs} />}
      <FreyaAccessories nodes={activeNodes} equipped={equippedWardrobe} isCustomGlb={Boolean(customAsset)} />
      <FreyaDirtSpots nodes={activeNodes} cleanliness={needs.cleanliness} dirtFadeRef={dirtFadeRef} dirtMeshRefs={dirtMeshRefs} isCustomGlb={Boolean(customAsset)} />
    </group>
  );
}
