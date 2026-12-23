import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Raycaster, Vector2, Vector3, type Mesh } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import { collectScrubMeshes, resolveAttachNode, resolveMaxDirtTier, type FoamBubble } from '../utils/bathFoamHelpers';
import type { FreyaNodeMap } from '../utils/loadCustomGlb';
import { playSound } from '../utils/sound';
import type { ActiveSoapDragRef } from './useBathSession';

export type { FoamAttachNode, FoamBubble } from '../utils/bathFoamHelpers';

const RAY = new Raycaster(), NDC = new Vector2();
const TMP_W = new Vector3(), TMP_N = new Vector3(), TMP_LOCAL = new Vector3(), TMP_SCALE = new Vector3();
const EYE_L_W = new Vector3(), EYE_R_W = new Vector3(), JITTER = new Vector3();

interface UseBathInteractionParams {
  visible: boolean;
  sessionEpoch: number;
  cleanliness: number;
  soundMuted: boolean;
  nodes: FreyaNodeMap;
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  scrubWiggleRef: React.MutableRefObject<number>;
  dirtFadeRef: React.MutableRefObject<number[]>;
  dirtMeshRefs: React.MutableRefObject<(Mesh | null)[]>;
  onHasToRinseChange: (has: boolean) => void;
  onCompleteRinse: (soapName: string) => void;
}

/**
 * Localized soap scrubbing raycaster (face/cheeks/muzzle/ears/body/paws, excluding Eye_L/Eye_R),
 * persistent per-bubble spawn colors, and X-band water-stream rinsing for foam + dirt spots.
 */
export function useBathInteraction({
  visible, sessionEpoch, cleanliness, soundMuted, nodes, soapDragRef, showerXLocalRef,
  isSprayingRef, scrubWiggleRef, dirtFadeRef, dirtMeshRefs, onHasToRinseChange, onCompleteRinse
}: UseBathInteractionParams) {
  const { camera, gl } = useThree();
  const [bubbles, setBubbles] = useState<FoamBubble[]>([]);
  const bubblesRef = useRef<FoamBubble[]>([]); bubblesRef.current = bubbles;
  const bubbleMeshRefs = useRef<Map<number, Mesh>>(new Map());
  const washMapRef = useRef<Map<number, number>>(new Map());
  const nextIdRef = useRef(1), clockRef = useRef(0);
  const lastSpawnAtRef = useRef(0), lastSfxAtRef = useRef(0), lastPtrRef = useRef<{ x: number; y: number } | null>(null);
  const rinsedAnyRef = useRef(false), finishedRef = useRef(false), lastSoapNameRef = useRef('Warm Shower');
  const hasRinseRef = useRef(false), startCleanRef = useRef(cleanliness);
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;
  const scrubMeshes = useMemo(() => collectScrubMeshes(nodes), [nodes]);

  useEffect(() => {
    setBubbles([]); washMapRef.current.clear(); bubbleMeshRefs.current.clear();
    rinsedAnyRef.current = false; finishedRef.current = false; lastSoapNameRef.current = 'Warm Shower';
    lastPtrRef.current = null; startCleanRef.current = cleanliness;
  }, [sessionEpoch, visible]);

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05), t = (clockRef.current += dt);
    const fm = BATHROOM_CONFIG.foam, rail = BATHROOM_CONFIG.showerRail, tubX = BATHROOM_CONFIG.props.bathtub.position[0];
    const now = performance.now(), drag = soapDragRef.current;

    if (drag?.active && scrubMeshes.length > 0 && !isSprayingRef.current) {
      const moved = !lastPtrRef.current || Math.hypot(drag.clientX - lastPtrRef.current.x, drag.clientY - lastPtrRef.current.y) >= fm.minMovePx;
      if (moved && now - lastSpawnAtRef.current >= fm.spawnCooldownMs) {
        const rect = gl.domElement.getBoundingClientRect();
        NDC.set(((drag.clientX - rect.left) / rect.width) * 2 - 1, -((drag.clientY - rect.top) / rect.height) * 2 + 1);
        RAY.setFromCamera(NDC, camera);
        const hits = RAY.intersectObjects(scrubMeshes, false);
        if (hits.length > 0) {
          const hit = hits[0], nodeName = resolveAttachNode(hit.object), attachObj = nodeName ? nodes[nodeName] : undefined;
          if (nodeName && attachObj) {
            lastSpawnAtRef.current = now; lastPtrRef.current = { x: drag.clientX, y: drag.clientY };
            lastSoapNameRef.current = drag.soap.name; scrubWiggleRef.current = 1;
            if (now - lastSfxAtRef.current >= BATHROOM_CONFIG.bathMode.scrubSfxCooldownMs) {
              lastSfxAtRef.current = now; playSound('scrub', soundMutedRef.current);
            }
            const hasEyes = Boolean(nodes.Eye_L && nodes.Eye_R);
            if (hasEyes) { nodes.Eye_L!.getWorldPosition(EYE_L_W); nodes.Eye_R!.getWorldPosition(EYE_R_W); }
            if (hit.face) TMP_N.copy(hit.face.normal).transformDirection(hit.object.matrixWorld); else TMP_N.set(0, 0, 1);
            attachObj.getWorldScale(TMP_SCALE);
            const added: FoamBubble[] = [];
            for (let k = 0; k < fm.clusterCount && bubblesRef.current.length + added.length < fm.maxBubbles; k++) {
              const radius = fm.minRadius + Math.random() * (fm.maxRadius - fm.minRadius);
              JITTER.set(k === 0 ? 0 : (Math.random() - 0.5) * 0.08, k === 0 ? 0 : (Math.random() - 0.5) * 0.08, k === 0 ? 0 : (Math.random() - 0.5) * 0.04);
              TMP_W.copy(hit.point).addScaledVector(TMP_N, radius * 0.42).add(JITTER);
              const worldR = radius * Math.max(0.5, TMP_SCALE.x);
              if (hasEyes && (TMP_W.distanceTo(EYE_L_W) < fm.eyeExclusionRadius + worldR * 0.55 || TMP_W.distanceTo(EYE_R_W) < fm.eyeExclusionRadius + worldR * 0.55)) continue;
              TMP_LOCAL.copy(TMP_W); attachObj.worldToLocal(TMP_LOCAL);
              const dup = [...bubblesRef.current, ...added].some((b) => b.nodeName === nodeName && Math.hypot(b.localPos[0] - TMP_LOCAL.x, b.localPos[1] - TMP_LOCAL.y, b.localPos[2] - TMP_LOCAL.z) < fm.duplicateCheckDist);
              if (dup) continue;
              added.push({ id: nextIdRef.current++, nodeName, localPos: [TMP_LOCAL.x, TMP_LOCAL.y, TMP_LOCAL.z], radius, color: drag.soap.color, highlight: drag.soap.highlight, phase: Math.random() * Math.PI * 2 });
            }
            if (added.length > 0) setBubbles((prev) => [...prev, ...added].slice(-fm.maxBubbles));
          }
        }
      }
    } else if (!drag?.active) lastPtrRef.current = null;

    const showerWorldX = tubX + showerXLocalRef.current, spraying = isSprayingRef.current;
    const removedIds = new Set<number>();
    for (const b of bubblesRef.current) {
      const m = bubbleMeshRefs.current.get(b.id);
      let wash = washMapRef.current.get(b.id) ?? 0;
      if (spraying && m) {
        m.getWorldPosition(TMP_W);
        if (Math.abs(TMP_W.x - showerWorldX) < rail.rinseRadius) {
          wash = Math.min(1, wash + dt * rail.foamWashRate);
          washMapRef.current.set(b.id, wash); rinsedAnyRef.current = true;
          if (wash >= 1) removedIds.add(b.id);
        }
      }
      if (m) m.scale.setScalar(Math.max(0.001, b.radius * (1 - wash * 0.9) * (1 + Math.sin(t * 4.2 + b.phase) * 0.06)));
    }
    if (removedIds.size > 0) {
      removedIds.forEach((id) => { washMapRef.current.delete(id); bubbleMeshRefs.current.delete(id); });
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

  return { bubbles, bubbleMeshRefs };
}
