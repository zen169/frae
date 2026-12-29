import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, type AnimationClip, type Mesh, type Object3D } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { useFreyaDrag } from '../../hooks/useFreyaDrag';
import type { ActiveRoom, EquippedWardrobe, FreyaNodeName, PetNeeds, ToiletPhase, TouchPart } from '../../types/game';
import { captureRestPoses, computeFeedingAnim, type PoseSnapshot } from '../../utils/freyaFeedingAnim';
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

export function FreyaModel({
  activeRoom, isOnBed, isWardrobe, isBath, toiletPhase, visible = true, scrubWiggleRef, dirtFadeRef, dirtMeshRefs, onNodesReady, isDraggingPetRef, isPickedUpRef, petPoseRef, isHiddenRef, rootRefOut,
  isFoodHoveringRef, foodPointerRef, eatingTrigger = 0, needs, isSleeping, soundMuted, equippedWardrobe, happyPulseId, onSetOnBed, onDropBathroomTub, onDropBathroomBooth, onDropBedroomCabinet, onCustomModelStatus, onTouchPart
}: FreyaModelProps) {
  const wrapperRef = useRef<Group>(null), templateRef = useRef<Group>(null), jawRef = useRef<Group>(null), smileRef = useRef<Mesh>(null);
  const footRefs = useRef<Partial<Record<PawKey, Group | null>>>({});
  const [customAsset, setCustomAsset] = useState<{ scene: Object3D; animations: AnimationClip[] } | null>(null);
  const [activeNodes, setActiveNodes] = useState<FreyaNodeMap>({});
  const nodesRef = useRef<FreyaNodeMap>({}), restRef = useRef<Partial<Record<FreyaNodeName, PoseSnapshot>>>({});
  const solverRef = useRef<FreyaPoseSolver>(new FreyaPoseSolver());
  const needsRef = useRef(needs); needsRef.current = needs;
  const poseFlagsRef = useRef({ isSleeping, isBath, toiletPhase, isWardrobe });
  poseFlagsRef.current = { isSleeping, isBath, toiletPhase, isWardrobe };

  const animTimeRef = useRef(0), tailPhaseRef = useRef(0), moodRef = useRef(createInitialMoodState());
  const reactionRef = useRef<ActiveReaction | null>(null), headLookRef = useRef({ yaw: 0, pitch: 0 });
  const eatingStartRef = useRef<number | null>(null), hoverWeightRef = useRef(0), nextBlinkRef = useRef(2.2), nextTwitchRef = useRef(3.8);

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
    solverRef.current.attach(activeRoot, customAsset?.animations ?? [], resolveTargetPose({ ...poseFlagsRef.current, isHeld: false }, 'stand'));
    onNodesReady?.(nodes);
    return () => { solverRef.current.dispose(); };
  }, [customAsset, onNodesReady, rootRefOut]);

  useEffect(() => {
    if (happyPulseId <= 0) return;
    reactionRef.current = { kind: 'joy', pawName: null, startedAt: animTimeRef.current, duration: 0.92 };
    solverRef.current.triggerOneShot('happy');
  }, [happyPulseId]);
  useEffect(() => {
    if (eatingTrigger <= 0) return;
    eatingStartRef.current = animTimeRef.current;
    solverRef.current.triggerOneShot('eat');
  }, [eatingTrigger]);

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
    const nodes = nodesRef.current, solver = solverRef.current, phys = stepPhysics(dt), usingMixer = solver.usesMixer();
    const m = moodRef.current, mo = stepMoodState(m, needsRef.current, t, dt, isSleeping);

    // CRITICAL: restore prior additive deltas & run mixer.update(dt) BEFORE applying look-at/blink/care overlays.
    if (usingMixer) solver.restorePreMixer();
    solver.update({ dt, isSleeping, isBath, toiletPhase, isWardrobe, isHeld: phys.held });
    if (usingMixer) solver.capturePostMixer(nodes);

    const hovering = Boolean(!isSleeping && !isWardrobe && isFoodHoveringRef?.current);
    hoverWeightRef.current += ((hovering ? 1 : 0) - hoverWeightRef.current) * Math.min(1, dt * FEEDING_CONFIG.hoverBlendSpeed);
    const feed = computeFeedingAnim(t, hoverWeightRef.current, eatingStartRef.current);
    if (!feed.isEating && eatingStartRef.current !== null && t - eatingStartRef.current >= FEEDING_CONFIG.eatingDurationSec) eatingStartRef.current = null;
    let rxKind: TouchPart | 'joy' | null = null, rxPaw: FreyaNodeName | null = null, rxK = 0;
    if (reactionRef.current) {
      const u = (t - reactionRef.current.startedAt) / reactionRef.current.duration;
      if (u >= 1) reactionRef.current = null; else { rxKind = reactionRef.current.kind; rxPaw = reactionRef.current.pawName; rxK = Math.sin(u * Math.PI); }
    }

    const baseS = PET_LAYOUT_CONFIG.root.scale, bm = BATHROOM_CONFIG.bathMode;
    let scrubWig = 0;
    if (scrubWiggleRef && scrubWiggleRef.current > 0.01) { scrubWiggleRef.current = Math.max(0, scrubWiggleRef.current - dt * bm.scrubWiggleDecay); scrubWig = Math.sin(t * 24) * bm.scrubWiggleAmpRad * scrubWiggleRef.current; }
    const bounceY = phys.held || phys.dropping ? 0 : Math.max(rxKind === 'paw' ? 0.16 * rxK : rxKind === 'joy' ? Math.abs(Math.sin(t * 14)) * 0.19 * rxK : 0, feed.bounceY);
    wrapperRef.current.position.set(phys.x, phys.y + bounceY, phys.z);
    wrapperRef.current.rotation.set(0, phys.yaw, phys.tiltZ + scrubWig * 0.45);
    wrapperRef.current.scale.set(baseS * (1 + phys.squash * 0.65), baseS * (1 - phys.squash), baseS * (1 + phys.squash * 0.65));
    petPoseRef.current.x = phys.x; petPoseRef.current.y = phys.y + bounceY; petPoseRef.current.z = phys.z; petPoseRef.current.baseY = phys.baseY;

    const lookSrc = hovering && foodPointerRef ? foodPointerRef.current : state.pointer;
    applyFreyaRig({
      nodes, rest: restRef.current, usingMixer, po: solver.getPosture(), m, mo, feed, t, dt, isSleeping,
      held: phys.held, squirming: !isSleeping && toiletPhase === 'idle' && needsRef.current.bladder < BATHROOM_CONFIG.pottySquirm.bladderThreshold,
      hovering, scrubWig, scrubActive: (scrubWiggleRef?.current ?? 0) > 0.1, rxKind, rxPaw, rxK,
      pointerX: lookSrc.x, pointerY: lookSrc.y, smileMesh: customAsset ? null : smileRef.current, footRefs,
      tailPhaseRef, headLookRef, nextBlinkRef, nextTwitchRef
    });
  });

  return (
    <group ref={wrapperRef} visible={visible} position={PET_LAYOUT_CONFIG.root.position} scale={PET_LAYOUT_CONFIG.root.scale} onPointerDown={(e) => { if (visible) handlePointerDown(e); }}>
      {customAsset ? <primitive object={customAsset.scene} /> : <FreyaTemplate ref={templateRef} jawRef={jawRef} smileRef={smileRef} footRefs={footRefs} />}
      <FreyaAccessories nodes={activeNodes} equipped={equippedWardrobe} />
      <FreyaDirtSpots nodes={activeNodes} cleanliness={needs.cleanliness} dirtFadeRef={dirtFadeRef} dirtMeshRefs={dirtMeshRefs} />
    </group>
  );
}
