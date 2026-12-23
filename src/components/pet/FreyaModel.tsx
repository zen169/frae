import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Euler, Group, Vector3, type Mesh, type Object3D } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { useFreyaDrag } from '../../hooks/useFreyaDrag';
import type { EquippedWardrobe, FreyaNodeName, PetNeeds, TouchPart } from '../../types/game';
import { createInitialMoodState, stepMoodState } from '../../utils/freyaMood';
import { collectNamedNodes, loadCustomGlbIfPresent, type FreyaNodeMap } from '../../utils/loadCustomGlb';
import type { PetPoseState } from './CameraRig';
import { FreyaAccessories } from './FreyaAccessories';
import { FreyaTemplate } from './FreyaTemplate';

interface PoseSnapshot { pos: Vector3; rot: Euler; scale: Vector3 }
interface ActiveReaction { kind: TouchPart | 'joy'; pawName: FreyaNodeName | null; startedAt: number; duration: number }

interface FreyaModelProps {
  isDraggingPetRef: React.MutableRefObject<boolean>;
  petPoseRef: React.MutableRefObject<PetPoseState>;
  isHiddenRef: React.MutableRefObject<boolean>;
  rootRefOut: React.MutableRefObject<Object3D | null>;
  needs: PetNeeds;
  isSleeping: boolean;
  soundMuted: boolean;
  equippedWardrobe: EquippedWardrobe;
  happyPulseId: number;
  onCustomModelStatus: (usingCustom: boolean) => void;
  onTouchPart: (part: TouchPart, clientX: number, clientY: number) => void;
}

const PAW_KEYS = ['Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'] as const;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function FreyaModel({
  isDraggingPetRef, petPoseRef, isHiddenRef, rootRefOut, needs, isSleeping, soundMuted,
  equippedWardrobe, happyPulseId, onCustomModelStatus, onTouchPart
}: FreyaModelProps) {
  const wrapperRef = useRef<Group>(null);
  const templateRef = useRef<Group>(null);
  const smileRef = useRef<Mesh>(null);
  const [customScene, setCustomScene] = useState<Object3D | null>(null);
  const [activeNodes, setActiveNodes] = useState<FreyaNodeMap>({});
  const nodesRef = useRef<FreyaNodeMap>({});
  const restRef = useRef<Partial<Record<FreyaNodeName, PoseSnapshot>>>({});
  const needsRef = useRef(needs);
  needsRef.current = needs;

  const animTimeRef = useRef(0), tailPhaseRef = useRef(0), moodRef = useRef(createInitialMoodState());
  const reactionRef = useRef<ActiveReaction | null>(null), headLookRef = useRef({ yaw: 0, pitch: 0 });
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
    nodesRef.current = nodes;
    setActiveNodes(nodes);
    const snaps: Partial<Record<FreyaNodeName, PoseSnapshot>> = {};
    (Object.keys(nodes) as FreyaNodeName[]).forEach((name) => {
      const n = nodes[name];
      if (n) snaps[name] = { pos: n.position.clone(), rot: n.rotation.clone(), scale: n.scale.clone() };
    });
    restRef.current = snaps;
  }, [customScene, rootRefOut]);

  useEffect(() => {
    if (happyPulseId > 0) reactionRef.current = { kind: 'joy', pawName: null, startedAt: animTimeRef.current, duration: 0.92 };
  }, [happyPulseId]);

  const handleTap = useCallback((part: TouchPart, pawName: FreyaNodeName | null, clientX: number, clientY: number) => {
    reactionRef.current = { kind: part, pawName, startedAt: animTimeRef.current, duration: PET_LAYOUT_CONFIG.animations.reactionDurations[part] };
    onTouchPart(part, clientX, clientY);
  }, [onTouchPart]);

  const { handlePointerDown, stepPhysics } = useFreyaDrag({ isDraggingPetRef, soundMuted, onTap: handleTap });

  useFrame((state, rawDelta) => {
    if (isHiddenRef.current || !wrapperRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = (animTimeRef.current += dt);
    const a = PET_LAYOUT_CONFIG.animations, ht = PET_LAYOUT_CONFIG.headTracking;
    const nodes = nodesRef.current, rest = restRef.current, m = moodRef.current;
    const mo = stepMoodState(m, needsRef.current, t, dt, isSleeping);

    let rxKind: TouchPart | 'joy' | null = null, rxPaw: FreyaNodeName | null = null, rxK = 0;
    if (reactionRef.current) {
      const u = (t - reactionRef.current.startedAt) / reactionRef.current.duration;
      if (u >= 1) reactionRef.current = null; else { rxKind = reactionRef.current.kind; rxPaw = reactionRef.current.pawName; rxK = Math.sin(u * Math.PI); }
    }

    const phys = stepPhysics(dt);
    const baseS = PET_LAYOUT_CONFIG.root.scale;
    const bounceY = phys.held || phys.dropping ? 0 : rxKind === 'paw' ? 0.16 * rxK : rxKind === 'joy' ? Math.abs(Math.sin(t * 14)) * 0.19 * rxK : 0;
    wrapperRef.current.position.set(phys.x, phys.y + bounceY, PET_LAYOUT_CONFIG.root.position[2]);
    wrapperRef.current.rotation.z = phys.tiltZ;
    wrapperRef.current.scale.set(baseS * (1 + phys.squash * 0.65), baseS * (1 - phys.squash), baseS * (1 + phys.squash * 0.65));
    petPoseRef.current.x = phys.x;
    petPoseRef.current.y = phys.y + bounceY;

    const breathRate = (isSleeping ? a.breathSpeed * 0.6 : a.breathSpeed) * m.breathSpeedMult;
    const breath = Math.sin(t * breathRate) * (isSleeping ? a.breathAmount * 1.25 : a.breathAmount);
    if (nodes.Body && rest.Body) {
      nodes.Body.scale.set(rest.Body.scale.x * (1 + breath * 0.65), rest.Body.scale.y * (1 - breath * 0.55), rest.Body.scale.z * (1 + breath * 0.5));
      nodes.Body.rotation.z = rest.Body.rot.z + (rxKind === 'body' ? Math.sin(t * 28) * 0.14 * rxK : 0) + mo.hungerSway + mo.dirtyShake + mo.grumbleWiggle;
    }

    if (nodes.Tail && rest.Tail) {
      const excited = !isSleeping && (phys.held || rxKind === 'body' || rxKind === 'head' || rxKind === 'joy');
      const wagSpeed = isSleeping ? a.tailWagSpeed * 0.35 : excited ? a.tailFastWagSpeed : a.tailWagSpeed * m.tailSpeedMult;
      const wagAmp = isSleeping ? a.tailWagAmp * 0.25 : excited ? a.tailFastWagAmp : a.tailWagAmp * m.tailAmpMult;
      tailPhaseRef.current += dt * wagSpeed;
      nodes.Tail.rotation.z = rest.Tail.rot.z + Math.sin(tailPhaseRef.current) * wagAmp;
    }

    const blinkDur = a.blinkDurationSec * m.blinkDurationMult;
    const inBlink = t >= nextBlinkRef.current && t <= nextBlinkRef.current + blinkDur;
    if (t > nextBlinkRef.current + blinkDur) nextBlinkRef.current = t + (a.blinkIntervalSec + Math.random() * a.blinkJitterSec) * m.blinkIntervalMult;
    const eyeY = isSleeping || inBlink || rxKind === 'nose' ? 0.1 : m.eyeScaleY;
    (['Eye_L', 'Eye_R'] as const).forEach((k) => { if (nodes[k] && rest[k]) nodes[k]!.scale.set(rest[k]!.scale.x, rest[k]!.scale.y * eyeY, rest[k]!.scale.z); });
    if (nodes.Tongue && rest.Tongue) {
      nodes.Tongue.visible = m.tongueScale > 0.04;
      nodes.Tongue.scale.set(rest.Tongue.scale.x * m.tongueScale, rest.Tongue.scale.y * m.tongueScale, rest.Tongue.scale.z * m.tongueScale);
    }
    if (smileRef.current && !customScene) {
      const sc = m.smileCurve;
      smileRef.current.rotation.z = sc >= 0 ? Math.PI : 0;
      smileRef.current.scale.y = Math.max(0.1, Math.abs(sc));
      smileRef.current.position.y = 0.118 + (sc >= 0 ? 0.022 : 0.028) * sc;
    }

    const lookK = 1 - Math.exp(-ht.lerpSpeed * dt);
    headLookRef.current.yaw += ((isSleeping ? 0 : clamp(state.pointer.x * ht.maxYaw, -ht.maxYaw, ht.maxYaw)) - headLookRef.current.yaw) * lookK;
    headLookRef.current.pitch += ((isSleeping ? 0 : clamp(-state.pointer.y * ht.maxPitch, -ht.maxPitch, ht.maxPitch)) - headLookRef.current.pitch) * lookK;

    if (nodes.Head && rest.Head) {
      nodes.Head.position.y = rest.Head.pos.y + Math.sin(t * breathRate - 0.5) * a.headBobAmount + (rxKind === 'head' || rxKind === 'joy' ? 0.08 * rxK : 0);
      nodes.Head.rotation.y = rest.Head.rot.y + headLookRef.current.yaw;
      nodes.Head.rotation.x = rest.Head.rot.x + headLookRef.current.pitch + (isSleeping ? 0.18 : m.headNodPitch + mo.sleepyNod) + (rxKind === 'nose' ? -0.32 * rxK : 0);
      nodes.Head.rotation.z = rest.Head.rot.z + (isSleeping ? 0.12 : mo.hungerTilt + mo.dirtyShake * 1.15 + mo.grumbleWiggle * 0.8) + (rxKind === 'head' || rxKind === 'joy' ? Math.sin(t * 18) * 0.18 * rxK : 0);
    }

    if (nodes.Nose && rest.Nose) { const sq = rxKind === 'nose' ? 1 + 0.35 * rxK : 1; nodes.Nose.scale.set(rest.Nose.scale.x * sq, rest.Nose.scale.y / sq, rest.Nose.scale.z * sq); }

    const inTwitch = !isSleeping && t >= nextTwitchRef.current && t <= nextTwitchRef.current + a.earTwitchDurationSec;
    if (t > nextTwitchRef.current + a.earTwitchDurationSec) nextTwitchRef.current = t + a.earTwitchIntervalSec + Math.random() * 2.2;
    const tw = inTwitch ? Math.sin(((t - nextTwitchRef.current) / a.earTwitchDurationSec) * Math.PI * 2) * a.earTwitchAmp : 0;
    const wig = (rxKind === 'head' || rxKind === 'nose' || rxKind === 'joy' ? Math.sin(t * 24) * 0.28 * rxK : 0) + mo.dirtyShake * 0.9;
    if (nodes.Ear_L && rest.Ear_L) { nodes.Ear_L.rotation.z = rest.Ear_L.rot.z + m.earDroopZ + tw + wig; nodes.Ear_L.rotation.x = rest.Ear_L.rot.x + m.earDroopBackX; }
    if (nodes.Ear_R && rest.Ear_R) { nodes.Ear_R.rotation.z = rest.Ear_R.rot.z - m.earDroopZ - tw * 0.5 - wig; nodes.Ear_R.rotation.x = rest.Ear_R.rot.x + m.earDroopBackX; }

    PAW_KEYS.forEach((pKey, idx) => {
      const node = nodes[pKey]; const r = rest[pKey]; if (!node || !r) return;
      node.position.y = r.pos.y + (phys.held ? -0.055 + Math.sin(t * 14 + idx * 1.4) * 0.035 : rxKind === 'paw' && rxPaw === pKey ? 0.11 * rxK : 0);
      node.rotation.x += ((r.rot.x + (phys.held ? Math.sin(t * 13 + idx * 1.5) * 0.36 : 0)) - node.rotation.x) * Math.min(1, dt * 14);
    });
  });

  return (
    <group ref={wrapperRef} position={PET_LAYOUT_CONFIG.root.position} scale={PET_LAYOUT_CONFIG.root.scale} onPointerDown={handlePointerDown}>
      {customScene ? <primitive object={customScene} /> : <FreyaTemplate ref={templateRef} smileRef={smileRef} />}
      <FreyaAccessories nodes={activeNodes} equipped={equippedWardrobe} />
    </group>
  );
}
