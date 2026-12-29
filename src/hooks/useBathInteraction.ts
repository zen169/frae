import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Raycaster, Vector2, Vector3, type Group, type Mesh } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import { generateCloudLobes, resolveAttachNode, resolveMaxDirtTier, type FoamBubble } from '../utils/bathFoamHelpers';
import type { FreyaNodeMap } from '../utils/loadCustomGlb';
import { playSound } from '../utils/sound';
import type { ActiveSoapDragRef } from './useBathSession';

export type { FoamAttachNode, FoamBubble } from '../utils/bathFoamHelpers';

const RAY = new Raycaster(), NDC = new Vector2();
const TMP_W = new Vector3(), TMP_DOWN = new Vector3(), TMP_N = new Vector3(), TMP_LOCAL = new Vector3(), TMP_SCALE = new Vector3();
const EYE_L_W = new Vector3(), EYE_R_W = new Vector3();

interface UseBathInteractionParams {
  visible: boolean; sessionEpoch: number; cleanliness: number; soundMuted: boolean; nodes: FreyaNodeMap;
  colliderMapRef: React.MutableRefObject<Map<string, Mesh>>; soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  showerXLocalRef: React.MutableRefObject<number>; isSprayingRef: React.MutableRefObject<boolean>;
  isBeingSoapedRef: React.MutableRefObject<boolean>; scrubWiggleRef: React.MutableRefObject<number>;
  dirtFadeRef: React.MutableRefObject<number[]>; dirtMeshRefs: React.MutableRefObject<(Mesh | null)[]>;
  onHasToRinseChange: (has: boolean) => void; onCompleteRinse: (soapName: string) => void;
}

/**
 * Raycasts soap drag against bone-parented invisible proxy colliders (never bind-pose-only SkinnedMesh),
 * spawns opaque multi-sphere cloud-foam clusters with locked spawn colors & 0->1 pop-in (zero idle pulse),
 * and rinses ONLY clouds under the falling shower stream (shrink smoothly + drop downward in world -Y).
 */
export function useBathInteraction({
  visible, sessionEpoch, cleanliness, soundMuted, nodes, colliderMapRef, soapDragRef, showerXLocalRef,
  isSprayingRef, isBeingSoapedRef, scrubWiggleRef, dirtFadeRef, dirtMeshRefs, onHasToRinseChange, onCompleteRinse
}: UseBathInteractionParams) {
  const { camera, gl } = useThree();
  const [bubbles, setBubbles] = useState<FoamBubble[]>([]);
  const bubblesRef = useRef<FoamBubble[]>([]); bubblesRef.current = bubbles;
  const bubbleGroupRefs = useRef<Map<number, Group>>(new Map());
  const washMapRef = useRef<Map<number, number>>(new Map());
  const nextIdRef = useRef(1), clockRef = useRef(0), soapHoldUntilRef = useRef(0);
  const lastSpawnAtRef = useRef(0), lastSfxAtRef = useRef(0), lastPtrRef = useRef<{ x: number; y: number } | null>(null);
  const rinsedAnyRef = useRef(false), finishedRef = useRef(false), lastSoapNameRef = useRef('Warm Shower');
  const hasRinseRef = useRef(false), startCleanRef = useRef(cleanliness);
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;

  useEffect(() => {
    setBubbles([]); washMapRef.current.clear(); bubbleGroupRefs.current.clear();
    rinsedAnyRef.current = false; finishedRef.current = false; lastSoapNameRef.current = 'Warm Shower';
    lastPtrRef.current = null; startCleanRef.current = cleanliness;
    soapHoldUntilRef.current = 0; isBeingSoapedRef.current = false;
  }, [sessionEpoch, visible, isBeingSoapedRef]);

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05), t = (clockRef.current += dt);
    const fm = BATHROOM_CONFIG.foam, rail = BATHROOM_CONFIG.showerRail, tubX = BATHROOM_CONFIG.props.bathtub.position[0];
    const now = performance.now(), drag = soapDragRef.current;

    if (drag?.active && !isSprayingRef.current) {
      const colliders = Array.from(colliderMapRef.current.values());
      const moved = !lastPtrRef.current || Math.hypot(drag.clientX - lastPtrRef.current.x, drag.clientY - lastPtrRef.current.y) >= fm.minMovePx;
      if (colliders.length > 0 && moved && now - lastSpawnAtRef.current >= fm.spawnCooldownMs) {
        const rect = gl.domElement.getBoundingClientRect();
        NDC.set(((drag.clientX - rect.left) / rect.width) * 2 - 1, -((drag.clientY - rect.top) / rect.height) * 2 + 1);
        RAY.setFromCamera(NDC, camera);
        const hits = RAY.intersectObjects(colliders, false);
        if (hits.length > 0) {
          const hit = hits[0], nodeName = resolveAttachNode(hit.object), attachObj = nodeName ? nodes[nodeName] : undefined;
          if (nodeName && attachObj) {
            lastSpawnAtRef.current = now; lastPtrRef.current = { x: drag.clientX, y: drag.clientY };
            lastSoapNameRef.current = drag.soap.name; scrubWiggleRef.current = 1;
            soapHoldUntilRef.current = t + BATHROOM_CONFIG.bathMode.soapCloseHoldSec;
            if (now - lastSfxAtRef.current >= BATHROOM_CONFIG.bathMode.scrubSfxCooldownMs) { lastSfxAtRef.current = now; playSound('scrub', soundMutedRef.current); }
            const hasEyes = Boolean(nodes.Eye_L && nodes.Eye_R);
            if (hasEyes) { nodes.Eye_L!.getWorldPosition(EYE_L_W); nodes.Eye_R!.getWorldPosition(EYE_R_W); }
            if (hit.face) TMP_N.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).normalize(); else TMP_N.set(0, 0, 1);
            attachObj.getWorldScale(TMP_SCALE);
            if (bubblesRef.current.length < fm.maxBubbles) {
              const radius = fm.minRadius + Math.random() * (fm.maxRadius - fm.minRadius);
              TMP_W.copy(hit.point).addScaledVector(TMP_N, radius * 0.34);
              const worldR = radius * Math.max(0.5, TMP_SCALE.x), ex = fm.eyeExclusionRadius + worldR * 0.35;
              const nearEye = hasEyes && (TMP_W.distanceTo(EYE_L_W) < ex || TMP_W.distanceTo(EYE_R_W) < ex);
              if (!nearEye) {
                TMP_LOCAL.copy(TMP_W); attachObj.worldToLocal(TMP_LOCAL);
                const dup = bubblesRef.current.some((b) => b.nodeName === nodeName && Math.hypot(b.localPos[0] - TMP_LOCAL.x, b.localPos[1] - TMP_LOCAL.y, b.localPos[2] - TMP_LOCAL.z) < fm.duplicateCheckDist);
                if (!dup) {
                  const cluster: FoamBubble = { id: nextIdRef.current++, nodeName, localPos: [TMP_LOCAL.x, TMP_LOCAL.y, TMP_LOCAL.z], radius, color: drag.soap.color, highlight: drag.soap.highlight, spawnedAt: t, lobes: generateCloudLobes() };
                  setBubbles((prev) => [...prev, cluster].slice(-fm.maxBubbles));
                }
              }
            }
          }
        }
      }
    } else if (!drag?.active) lastPtrRef.current = null;
    isBeingSoapedRef.current = Boolean(drag?.active && t < soapHoldUntilRef.current);

    const showerWorldX = tubX + showerXLocalRef.current, spraying = isSprayingRef.current;
    const removedIds = new Set<number>();
    for (const b of bubblesRef.current) {
      const g = bubbleGroupRefs.current.get(b.id);
      let wash = washMapRef.current.get(b.id) ?? 0;
      if (g) {
        g.getWorldPosition(TMP_W);
        if (spraying && Math.abs(TMP_W.x - showerWorldX) < rail.rinseRadius && wash === 0) {
          wash = Math.min(1, dt * fm.rinseShrinkRate);
          washMapRef.current.set(b.id, wash); rinsedAnyRef.current = true;
        } else if (wash > 0) {
          wash = Math.min(1, wash + dt * fm.rinseShrinkRate);
          washMapRef.current.set(b.id, wash);
        }
        if (wash > 0 && g.parent) {
          TMP_DOWN.copy(TMP_W); TMP_DOWN.y -= fm.fallSpeedWorldY * dt;
          g.parent.worldToLocal(TMP_W); g.parent.worldToLocal(TMP_DOWN);
          g.position.x += TMP_DOWN.x - TMP_W.x;
          g.position.y += TMP_DOWN.y - TMP_W.y;
          g.position.z += TMP_DOWN.z - TMP_W.z;
          if (wash >= 1) removedIds.add(b.id);
        }
        const popU = Math.min(1, Math.max(0, (t - b.spawnedAt) / fm.popInDurationSec));
        const popScale = 1 - Math.pow(1 - popU, 3);
        g.scale.setScalar(Math.max(0.001, b.radius * popScale * (1 - wash)));
      }
    }
    if (removedIds.size > 0) {
      removedIds.forEach((id) => { washMapRef.current.delete(id); bubbleGroupRefs.current.delete(id); });
      setBubbles((prev) => prev.filter((b) => !removedIds.has(b.id)));
    }

    const maxTier = resolveMaxDirtTier(startCleanRef.current);
    let remainingDirt = 0;
    BATHROOM_CONFIG.dirtSpots.forEach((spot, idx) => {
      if (spot.tier > maxTier) return;
      const curFade = dirtFadeRef.current[idx] ?? 0;
      if (curFade >= 0.99) return;
      if (spraying) {
        const dm = dirtMeshRefs.current[idx];
        if (dm) {
          dm.getWorldPosition(TMP_W);
          if (Math.abs(TMP_W.x - showerWorldX) < rail.rinseRadius) {
            const nextFade = Math.min(1, curFade + dt * rail.dirtWashRate);
            dirtFadeRef.current[idx] = nextFade; rinsedAnyRef.current = true;
            if (nextFade < 0.99) remainingDirt++;
            return;
          }
        }
      }
      remainingDirt++;
    });

    const remainingFoam = bubblesRef.current.length - removedIds.size;
    const nextHasRinse = remainingFoam > 0 || remainingDirt > 0;
    if (nextHasRinse !== hasRinseRef.current) { hasRinseRef.current = nextHasRinse; onHasToRinseChange(nextHasRinse); }
    if (rinsedAnyRef.current && remainingFoam === 0 && remainingDirt === 0 && !finishedRef.current) {
      finishedRef.current = true; onCompleteRinse(lastSoapNameRef.current);
    }
  });

  return { bubbles, bubbleGroupRefs };
}
