import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, Vector2, Vector3, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import type { BubbleBurstFn } from '../components/bath/BathFloatingBubbles3D';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import {
  colorDistSq, createInitialFoamSlotStates, resetFoamSlotGroup, resolveMaxDirtTier,
  SOAP_COLORS, type FoamSlotRuntime
} from '../utils/bathFoamHelpers';
import { getSlotMaxRinseDrop, stepDirtRinse, stepFoamSlotRinseAndTransform } from '../utils/bathRinseHelpers';
import type { FreyaNodeMap } from '../utils/loadCustomGlb';
import { playSound } from '../utils/sound';
import type { ActiveSoapDragRef } from './useBathSession';

// Module-level scratch objects for zero GC allocations inside useFrame.
const PTR_NDC = new Vector2();
const SLOT_W = new Vector3();
const SLOT_NDC = new Vector3();
const CUR_W = new Vector3();
const COLOR_EPS_SQ = 0.0001;

interface UseBathInteractionParams {
  visible: boolean; sessionEpoch: number; cleanliness: number; soundMuted: boolean; nodes: FreyaNodeMap;
  slotMaterials: MeshStandardMaterial[];
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  bubbleBurstRef: React.MutableRefObject<BubbleBurstFn | null>;
  showerXLocalRef: React.MutableRefObject<number>; isSprayingRef: React.MutableRefObject<boolean>;
  isBeingSoapedRef: React.MutableRefObject<boolean>; scrubWiggleRef: React.MutableRefObject<number>;
  dirtFadeRef: React.MutableRefObject<number[]>; dirtMeshRefs: React.MutableRefObject<(Mesh | null)[]>;
  scrubbedCountRef: React.MutableRefObject<number>; rinsedFoamRef: React.MutableRefObject<boolean>;
  onHasToRinseChange: (has: boolean) => void; onCompleteRinse: (soapName: string) => void;
}

/**
 * Drives the 35 pre-placed foam slots with zero-GC NDC hover reveal, smooth color blending
 * + bouncy re-soap puff & bubble burst on soap switch, and ear-aware progressive rinsing
 * (fast tight-drop ear rinse + gravity finish for half-detached bubbles so none freeze mid-air).
 */
export function useBathInteraction({
  visible, sessionEpoch, cleanliness, soundMuted, nodes, slotMaterials, soapDragRef, bubbleBurstRef,
  showerXLocalRef, isSprayingRef, isBeingSoapedRef, scrubWiggleRef, dirtFadeRef, dirtMeshRefs,
  scrubbedCountRef, rinsedFoamRef, onHasToRinseChange, onCompleteRinse
}: UseBathInteractionParams) {
  const { camera, gl } = useThree();
  const slotStatesRef = useRef<FoamSlotRuntime[]>(createInitialFoamSlotStates());
  const slotGroupsRef = useRef<(Group | null)[]>(BATHROOM_CONFIG.foamSlots.map(() => null));
  const activeFoamCountRef = useRef(0);
  const ambientColorRef = useRef<Color>(SOAP_COLORS[BATHROOM_CONFIG.soaps[0].id].foam.clone());
  const clockRef = useRef(0), soapHoldUntilRef = useRef(0), lastSfxAtRef = useRef(0);
  const lastPtrRef = useRef({ x: 0, y: 0, valid: false });
  const scrubbedSlotIdsRef = useRef<Set<number>>(new Set());
  const finishedRef = useRef(false), hasRinseRef = useRef(false);
  const lastSoapNameRef = useRef('Warm Shower'), startCleanRef = useRef(cleanliness);
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;

  useEffect(() => {
    const slots = BATHROOM_CONFIG.foamSlots;
    for (let i = 0; i < slots.length; i++) {
      resetFoamSlotGroup(slots[i], slotStatesRef.current[i], slotGroupsRef.current[i]);
    }
    activeFoamCountRef.current = 0; scrubbedSlotIdsRef.current.clear();
    scrubbedCountRef.current = 0; rinsedFoamRef.current = false; finishedRef.current = false;
    hasRinseRef.current = false; lastSoapNameRef.current = 'Warm Shower'; lastPtrRef.current.valid = false;
    startCleanRef.current = cleanliness; soapHoldUntilRef.current = 0; isBeingSoapedRef.current = false;
  }, [sessionEpoch, visible, isBeingSoapedRef, scrubbedCountRef, rinsedFoamRef]);

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05), t = (clockRef.current += dt);
    const fm = BATHROOM_CONFIG.foam, fb = BATHROOM_CONFIG.floatingBubbles, rail = BATHROOM_CONFIG.showerRail;
    const slots = BATHROOM_CONFIG.foamSlots, states = slotStatesRef.current, groups = slotGroupsRef.current;
    const showerWorldX = BATHROOM_CONFIG.props.bathtub.position[0] + showerXLocalRef.current;
    const blendK = 1 - Math.exp(-fm.colorBlendSpeed * dt);
    const drag = soapDragRef.current, spraying = isSprayingRef.current, now = performance.now();

    let canProject = false, aspect = 1, moved = false;
    if (drag?.active && !spraying) {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        aspect = rect.width / rect.height;
        PTR_NDC.set(((drag.clientX - rect.left) / rect.width) * 2 - 1, -((drag.clientY - rect.top) / rect.height) * 2 + 1);
        const lp = lastPtrRef.current;
        moved = !lp.valid || Math.hypot(drag.clientX - lp.x, drag.clientY - lp.y) >= 3;
        lp.x = drag.clientX; lp.y = drag.clientY; lp.valid = true; canProject = true;
      }
    } else lastPtrRef.current.valid = false;

    let hoveringFace = false, revealedAny = false, reSoapedAny = false, remainingFoam = 0, ambientCount = 0;
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i], st = states[i], g = groups[i], attachObj = nodes[slot.node], mat = slotMaterials[i];

      if (canProject && attachObj && drag) {
        SLOT_W.set(slot.localPos[0], slot.localPos[1], slot.localPos[2]).applyMatrix4(attachObj.matrixWorld);
        SLOT_NDC.copy(SLOT_W).project(camera);
        if (SLOT_NDC.z >= -1 && SLOT_NDC.z <= 1) {
          const dist = Math.hypot((SLOT_NDC.x - PTR_NDC.x) * aspect, SLOT_NDC.y - PTR_NDC.y);
          if (dist <= fm.faceHoverRadiusNdc) hoveringFace = true;
          if (dist <= fm.revealRadiusNdc && g) {
            const target = SOAP_COLORS[drag.soap.id];
            if (st.status === 'hidden') {
              st.status = 'active'; st.targetColorKey = drag.soap.id; st.revealedAt = t; st.reSoapRemaining = 0; st.wetProgress = 0;
              st.currentColor.copy(target.color); st.targetColor.copy(target.color);
              st.currentEmissive.copy(target.emissive); st.targetEmissive.copy(target.emissive);
              st.colorDirty = false; mat.color.copy(target.color); mat.emissive.copy(target.emissive);
              g.position.set(slot.localPos[0], slot.localPos[1], slot.localPos[2]);
              g.visible = true; revealedAny = true;
              scrubbedSlotIdsRef.current.add(i);
              scrubbedCountRef.current = scrubbedSlotIdsRef.current.size;
            } else if (st.status === 'active' && st.targetColorKey !== drag.soap.id) {
              st.targetColorKey = drag.soap.id; st.reSoapRemaining = fm.reSoapPulseDurationSec;
              st.targetColor.copy(target.color); st.targetEmissive.copy(target.emissive); st.colorDirty = true;
              const dropOffset = st.wetProgress > 0 ? st.wetProgress * st.wetProgress * getSlotMaxRinseDrop(slot.node) : 0;
              CUR_W.set(SLOT_W.x, SLOT_W.y - dropOffset, SLOT_W.z);
              bubbleBurstRef.current?.(CUR_W, drag.soap.id, fb.reSoapBurstCount);
              reSoapedAny = true;
            }
          }
        }
      }
      if (st.status === 'hidden' || !g) continue;

      if (st.colorDirty) {
        st.currentColor.lerp(st.targetColor, blendK); st.currentEmissive.lerp(st.targetEmissive, blendK);
        if (colorDistSq(st.currentColor, st.targetColor) < COLOR_EPS_SQ) {
          st.currentColor.copy(st.targetColor); st.currentEmissive.copy(st.targetEmissive); st.colorDirty = false;
        }
        mat.color.copy(st.currentColor); mat.emissive.copy(st.currentEmissive);
      }

      const res = stepFoamSlotRinseAndTransform(slot, st, g, spraying, showerWorldX, t, dt);
      if (res.rinsedNow) rinsedFoamRef.current = true;
      if (res.removed) continue;
      remainingFoam++;
      if (st.wetProgress < 0.8) ambientCount++;
    }

    activeFoamCountRef.current = ambientCount;
    if (hoveringFace && drag) {
      const bm = BATHROOM_CONFIG.bathMode;
      lastSoapNameRef.current = drag.soap.name;
      ambientColorRef.current.copy(SOAP_COLORS[drag.soap.id].foam);
      scrubWiggleRef.current = Math.min(1, scrubWiggleRef.current + dt * bm.scrubWiggleRamp);
      soapHoldUntilRef.current = t + bm.soapCloseHoldSec;
      if ((revealedAny || reSoapedAny || moved) && now - lastSfxAtRef.current >= bm.scrubSfxCooldownMs) {
        lastSfxAtRef.current = now; playSound('bubble_scrub', soundMutedRef.current);
      }
    }
    isBeingSoapedRef.current = Boolean(drag?.active && t < soapHoldUntilRef.current);

    // Showering without enough soap sprays visually & plays audio, but will not clear dirt or finish the bath.
    const hasEnoughSoap = scrubbedCountRef.current >= fm.minFoamSlotsForCleanBath;
    const dirt = stepDirtRinse(
      resolveMaxDirtTier(startCleanRef.current), spraying && hasEnoughSoap, showerWorldX,
      rail.rinseRadius, fm.rinseDurationSec, dt, t, dirtFadeRef.current, dirtMeshRefs.current, CUR_W
    );
    const nextHasRinse = hasEnoughSoap && (remainingFoam > 0 || dirt.remaining > 0);
    if (nextHasRinse !== hasRinseRef.current) { hasRinseRef.current = nextHasRinse; onHasToRinseChange(nextHasRinse); }
    if (hasEnoughSoap && rinsedFoamRef.current && remainingFoam === 0 && dirt.remaining === 0 && !finishedRef.current) {
      finishedRef.current = true; onCompleteRinse(lastSoapNameRef.current);
    }
  });

  return { slotGroupsRef, activeFoamCountRef, ambientColorRef };
}
