import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Euler, Group, Vector3, type Object3D } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { EquippedWardrobe, FreyaNodeName, TouchPart } from '../../types/game';
import { collectNamedNodes, loadCustomGlbIfPresent, type FreyaNodeMap } from '../../utils/loadCustomGlb';
import { FreyaAccessories } from './FreyaAccessories';
import { FreyaTemplate } from './FreyaTemplate';

interface PoseSnapshot { pos: Vector3; rot: Euler; scale: Vector3 }
interface ActiveReaction { kind: TouchPart | 'joy'; pawName: FreyaNodeName | null; startedAt: number; duration: number }

interface FreyaModelProps {
  targetYawRef: React.MutableRefObject<number>;
  isDraggingRef: React.MutableRefObject<boolean>;
  wasDragRef: React.MutableRefObject<boolean>;
  isHiddenRef: React.MutableRefObject<boolean>;
  rootRefOut: React.MutableRefObject<Object3D | null>;
  isSleeping: boolean;
  equippedWardrobe: EquippedWardrobe;
  happyPulseId: number;
  onCustomModelStatus: (usingCustom: boolean) => void;
  onTouchPart: (part: TouchPart, clientX: number, clientY: number) => void;
}

const HEAD_NAMES = new Set(['Head', 'HeadMesh', 'Snout', 'Tongue', 'Ear_L', 'Ear_R', 'Eye_L', 'Eye_R']);
const PAW_NAMES = new Set(['Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR']);

function resolveHitPart(obj: Object3D): { part: TouchPart; pawName: FreyaNodeName | null } {
  let cur: Object3D | null = obj;
  while (cur) {
    if (cur.name === 'Nose') return { part: 'nose', pawName: null };
    if (PAW_NAMES.has(cur.name)) return { part: 'paw', pawName: cur.name as FreyaNodeName };
    if (HEAD_NAMES.has(cur.name)) return { part: 'head', pawName: null };
    if (cur.name === 'Body' || cur.name === 'Collar' || cur.name === 'Tail') return { part: 'body', pawName: null };
    cur = cur.parent;
  }
  return { part: 'body', pawName: null };
}

export function FreyaModel({
  targetYawRef, isDraggingRef, wasDragRef, isHiddenRef, rootRefOut,
  isSleeping, equippedWardrobe, happyPulseId, onCustomModelStatus, onTouchPart
}: FreyaModelProps) {
  const wrapperRef = useRef<Group>(null);
  const templateRef = useRef<Group>(null);
  const [customScene, setCustomScene] = useState<Object3D | null>(null);
  const [activeNodes, setActiveNodes] = useState<FreyaNodeMap>({});
  const nodesRef = useRef<FreyaNodeMap>({});
  const restRef = useRef<Partial<Record<FreyaNodeName, PoseSnapshot>>>({});
  const animTimeRef = useRef(0);
  const reactionRef = useRef<ActiveReaction | null>(null);
  const nextBlinkRef = useRef(2.2);
  const nextTwitchRef = useRef(3.8);
  const yawRef = useRef(0);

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
    const snapshots: Partial<Record<FreyaNodeName, PoseSnapshot>> = {};
    (Object.keys(nodes) as FreyaNodeName[]).forEach((name) => {
      const n = nodes[name];
      if (n) snapshots[name] = { pos: n.position.clone(), rot: n.rotation.clone(), scale: n.scale.clone() };
    });
    restRef.current = snapshots;
  }, [customScene, rootRefOut]);

  useEffect(() => {
    if (happyPulseId > 0) {
      reactionRef.current = { kind: 'joy', pawName: null, startedAt: animTimeRef.current, duration: 0.92 };
    }
  }, [happyPulseId]);

  const triggerReaction = useCallback((part: TouchPart, pawName: FreyaNodeName | null, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (wasDragRef.current) return;
    reactionRef.current = { kind: part, pawName, startedAt: animTimeRef.current, duration: PET_LAYOUT_CONFIG.animations.reactionDurations[part] };
    onTouchPart(part, e.clientX, e.clientY);
  }, [onTouchPart, wasDragRef]);

  const handleGroupClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    const { part, pawName } = resolveHitPart(e.object);
    triggerReaction(part, pawName, e);
  }, [triggerReaction]);

  useFrame((_, rawDelta) => {
    if (isHiddenRef.current || !wrapperRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    animTimeRef.current += dt;
    const t = animTimeRef.current;
    const a = PET_LAYOUT_CONFIG.animations;
    const nodes = nodesRef.current;
    const rest = restRef.current;

    if (!isDraggingRef.current) targetYawRef.current *= Math.exp(-PET_LAYOUT_CONFIG.drag.springStiffness * dt);
    yawRef.current += (targetYawRef.current - yawRef.current) * Math.min(1, dt * 14);
    wrapperRef.current.rotation.y = yawRef.current;

    let rxKind: TouchPart | 'joy' | null = null;
    let rxPaw: FreyaNodeName | null = null;
    let rxK = 0;
    const rx = reactionRef.current;
    if (rx) {
      const u = (t - rx.startedAt) / rx.duration;
      if (u >= 1) reactionRef.current = null;
      else { rxKind = rx.kind; rxPaw = rx.pawName; rxK = Math.sin(u * Math.PI); }
    }

    const bounceY = rxKind === 'paw' ? 0.16 * rxK : rxKind === 'joy' ? Math.abs(Math.sin(t * 14)) * 0.19 * rxK : 0;
    wrapperRef.current.position.y = PET_LAYOUT_CONFIG.root.position[1] + bounceY;

    const breathRate = isSleeping ? a.breathSpeed * 0.6 : a.breathSpeed;
    const breath = Math.sin(t * breathRate) * (isSleeping ? a.breathAmount * 1.25 : a.breathAmount);
    if (nodes.Body && rest.Body) {
      nodes.Body.scale.set(rest.Body.scale.x * (1 + breath * 0.65), rest.Body.scale.y * (1 - breath * 0.55), rest.Body.scale.z * (1 + breath * 0.5));
      nodes.Body.rotation.z = rest.Body.rot.z + (rxKind === 'body' ? Math.sin(t * 28) * 0.14 * rxK : 0);
    }

    if (nodes.Tail && rest.Tail) {
      const excited = !isSleeping && (rxKind === 'body' || rxKind === 'head' || rxKind === 'joy');
      const wagSpeed = isSleeping ? a.tailWagSpeed * 0.35 : excited ? a.tailFastWagSpeed : a.tailWagSpeed;
      const wagAmp = isSleeping ? a.tailWagAmp * 0.25 : excited ? a.tailFastWagAmp : a.tailWagAmp;
      nodes.Tail.rotation.z = rest.Tail.rot.z + Math.sin(t * wagSpeed) * wagAmp;
    }

    const inBlink = t >= nextBlinkRef.current && t <= nextBlinkRef.current + a.blinkDurationSec;
    if (t > nextBlinkRef.current + a.blinkDurationSec) nextBlinkRef.current = t + a.blinkIntervalSec + Math.random() * a.blinkJitterSec;
    const blinkY = isSleeping || inBlink || rxKind === 'nose' ? 0.1 : 1;
    (['Eye_L', 'Eye_R'] as const).forEach((k) => {
      if (nodes[k] && rest[k]) nodes[k]!.scale.set(rest[k]!.scale.x, rest[k]!.scale.y * blinkY, rest[k]!.scale.z);
    });

    if (nodes.Head && rest.Head) {
      nodes.Head.position.y = rest.Head.pos.y + Math.sin(t * breathRate - 0.5) * a.headBobAmount + (rxKind === 'head' || rxKind === 'joy' ? 0.08 * rxK : 0);
      nodes.Head.rotation.x = rest.Head.rot.x + (isSleeping ? 0.18 : 0) + (rxKind === 'nose' ? -0.32 * rxK : 0);
      nodes.Head.rotation.z = rest.Head.rot.z + (isSleeping ? 0.12 : 0) + (rxKind === 'head' || rxKind === 'joy' ? Math.sin(t * 18) * 0.18 * rxK : 0);
    }
    if (nodes.Nose && rest.Nose) {
      const sq = rxKind === 'nose' ? 1 + 0.35 * rxK : 1;
      nodes.Nose.scale.set(rest.Nose.scale.x * sq, rest.Nose.scale.y / sq, rest.Nose.scale.z * sq);
    }

    const inTwitch = !isSleeping && t >= nextTwitchRef.current && t <= nextTwitchRef.current + a.earTwitchDurationSec;
    if (t > nextTwitchRef.current + a.earTwitchDurationSec) nextTwitchRef.current = t + a.earTwitchIntervalSec + Math.random() * 2.2;
    const tw = inTwitch ? Math.sin(((t - nextTwitchRef.current) / a.earTwitchDurationSec) * Math.PI * 2) * a.earTwitchAmp : 0;
    const wig = rxKind === 'head' || rxKind === 'nose' || rxKind === 'joy' ? Math.sin(t * 24) * 0.28 * rxK : 0;
    if (nodes.Ear_L && rest.Ear_L) nodes.Ear_L.rotation.z = rest.Ear_L.rot.z + tw + wig;
    if (nodes.Ear_R && rest.Ear_R) nodes.Ear_R.rotation.z = rest.Ear_R.rot.z - tw * 0.5 - wig;

    (['Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'] as const).forEach((pk) => {
      if (nodes[pk] && rest[pk]) nodes[pk]!.position.y = rest[pk]!.pos.y + (rxKind === 'paw' && rxPaw === pk ? 0.11 * rxK : 0);
    });
  });

  return (
    <group ref={wrapperRef} position={PET_LAYOUT_CONFIG.root.position} scale={PET_LAYOUT_CONFIG.root.scale} onClick={handleGroupClick}>
      {customScene ? <primitive object={customScene} /> : <FreyaTemplate ref={templateRef} onNodeTap={triggerReaction} />}
      <FreyaAccessories nodes={activeNodes} equipped={equippedWardrobe} />
    </group>
  );
}
