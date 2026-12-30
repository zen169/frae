import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, Vector2, Vector3, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import { BATHROOM_CONFIG } from '../config/bathroomConfig';
import {
  colorDistSq, createInitialFoamSlotStates, resetFoamSlotGroup, resolveMaxDirtTier,
  SOAP_COLORS, stepDirtRinse, type FoamSlotRuntime
} from '../utils/bathFoamHelpers';
import type { FreyaNodeMap } from '../utils/loadCustomGlb';
import { playSound } from '../utils/sound';
import type { ActiveSoapDragRef } from './useBathSession';

// Module-level scratch objects for zero GC allocations inside useFrame.
const PTR_NDC = new Vector2();
const SLOT_W = new Vector3();
const SLOT_NDC = new Vector3();
const CUR_W = new Vector3();
const DOWN_W = new Vector3();
const COLOR_EPS_SQ = 0.0001;

interface UseBathInteractionParams {
  visible: boolean; sessionEpoch: number; cleanliness: number; soundMuted: boolean; nodes: FreyaNodeMap;
  slotMaterials: MeshStandardMaterial[];
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  showerXLocalRef: React.MutableRefObject<number>; isSprayingRef: React.MutableRefObject<boolean>;
  isBeingSoapedRef: React.MutableRefObject<boolean>; scrubWiggleRef: React.MutableRefObject<number>;
  dirtFadeRef: React.MutableRefObject<number[]>; dirtMeshRefs: React.MutableRefObject<(Mesh | null)[]>;
  onHasToRinseChange: (has: boolean) => void; onCompleteRinse: (soapName: string) => void;
}

/**
 * Drives the 35 pre-placed full-coverage foam slots via zero-GC 2D aspect-corrected NDC hover reveal,
 * smoothly blends active bubble colors when brushed with another soap (no pop-in reset/flicker),
 * reports live active foam count + tint color for floating bubbles, and handles smooth rinse outro.
 */
export function useBathInteraction({
  visible, sessionEpoch, cleanliness, soundMuted, nodes, slotMaterials, soapDragRef, showerXLocalRef,
  isSprayingRef, isBeingSoapedRef, scrubWiggleRef, dirtFadeRef, dirtMeshRefs, onHasToRinseChange, onCompleteRinse
}: UseBathInteractionParams) {
  const { camera, gl } = useThree();
  const slotStatesRef = useRef<FoamSlotRuntime[]>(createInitialFoamSlotStates());
  const slotGroupsRef = useRef<(Group | null)[]>(BATHROOM_CONFIG.foamSlots.map(() => null));
  const activeFoamCountRef = useRef(0);
  const ambientColorRef = useRef<Color>(SOAP_COLORS[BATHROOM_CONFIG.soaps[0].id].foam.clone());
  const clockRef = useRef(0), soapHoldUntilRef = useRef(0), lastSfxAtRef = useRef(0);
  const lastPtrRef = useRef({ x: 0, y: 0, valid: false });
  const rinsedAnyRef = useRef(false), finishedRef = useRef(false), hasRinseRef = useRef(false);
  const lastSoapNameRef = useRef('Warm Shower'), startCleanRef = useRef(cleanliness);
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;

  useEffect(() => {
    const slots = BATHROOM_CONFIG.foamSlots;
    for (let i = 0; i < slots.length; i++) {
      resetFoamSlotGroup(slots[i], slotStatesRef.current[i], slotGroupsRef.current[i]);
    }
    activeFoamCountRef.current = 0; rinsedAnyRef.current = false; finishedRef.current = false;
    hasRinseRef.current = false; lastSoapNameRef.current = 'Warm Shower'; lastPtrRef.current.valid = false;
    startCleanRef.current = cleanliness; soapHoldUntilRef.current = 0; isBeingSoapedRef.current = false;
  }, [sessionEpoch, visible, isBeingSoapedRef]);

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05), t = (clockRef.current += dt);
    const fm = BATHROOM_CONFIG.foam, rail = BATHROOM_CONFIG.showerRail, slots = BATHROOM_CONFIG.foamSlots;
    const states = slotStatesRef.current, groups = slotGroupsRef.current;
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

    let hoveringFace = false, revealedAny = false, remainingFoam = 0, activeCount = 0;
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
              st.status = 'active'; st.soapId = drag.soap.id; st.revealedAt = t; st.wash = 0;
              st.currentColor.copy(target.color); st.targetColor.copy(target.color);
              st.currentEmissive.copy(target.emissive); st.targetEmissive.copy(target.emissive);
              st.colorDirty = false; mat.color.copy(target.color); mat.emissive.copy(target.emissive);
              g.position.set(slot.localPos[0], slot.localPos[1], slot.localPos[2]);
              g.visible = true; revealedAny = true;
            } else if (st.status === 'active' && st.soapId !== drag.soap.id) {
              st.soapId = drag.soap.id;
              st.targetColor.copy(target.color); st.targetEmissive.copy(target.emissive);
              st.colorDirty = true;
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

      if (st.status === 'active') {
        activeCount++;
        if (spraying) {
          g.getWorldPosition(CUR_W);
          if (Math.abs(CUR_W.x - showerWorldX) < rail.rinseRadius) {
            st.status = 'rinsing'; st.wash = Math.min(1, dt * fm.rinseShrinkRate); rinsedAnyRef.current = true;
          }
        }
      } else st.wash = Math.min(1, st.wash + dt * fm.rinseShrinkRate);

      if (st.status === 'rinsing') {
        if (st.wash >= 1) { resetFoamSlotGroup(slot, st, g); continue; }
        if (g.parent) {
          const slideSpeed = fm.fallSpeedWorldY * (0.45 + 0.85 * st.wash);
          g.getWorldPosition(CUR_W); DOWN_W.copy(CUR_W); DOWN_W.y -= slideSpeed * dt;
          g.parent.worldToLocal(CUR_W); g.parent.worldToLocal(DOWN_W);
          g.position.x += DOWN_W.x - CUR_W.x; g.position.y += DOWN_W.y - CUR_W.y; g.position.z += DOWN_W.z - CUR_W.z;
        }
      }

      const popU = Math.min(1, Math.max(0, (t - st.revealedAt) / fm.popInDurationSec));
      const popScale = 1 - Math.pow(1 - popU, 3);
      const remain = Math.max(0, 1 - st.wash);
      const shrinkEase = remain * remain * (3 - 2 * remain);
      g.scale.setScalar(Math.max(0.0001, slot.radius * popScale * shrinkEase));
      g.visible = shrinkEase > 0.001; remainingFoam++;
    }

    activeFoamCountRef.current = activeCount;
    if (hoveringFace && drag) {
      const bm = BATHROOM_CONFIG.bathMode;
      lastSoapNameRef.current = drag.soap.name;
      ambientColorRef.current.copy(SOAP_COLORS[drag.soap.id].foam);
      scrubWiggleRef.current = Math.min(1, scrubWiggleRef.current + dt * bm.scrubWiggleRamp);
      soapHoldUntilRef.current = t + bm.soapCloseHoldSec;
      if ((revealedAny || moved) && now - lastSfxAtRef.current >= bm.scrubSfxCooldownMs) {
        lastSfxAtRef.current = now; playSound('scrub', soundMutedRef.current);
      }
    }
    isBeingSoapedRef.current = Boolean(drag?.active && t < soapHoldUntilRef.current);

    const dirt = stepDirtRinse(
      resolveMaxDirtTier(startCleanRef.current), spraying, showerWorldX,
      rail.rinseRadius, rail.dirtWashRate, dt, t, dirtFadeRef.current, dirtMeshRefs.current, CUR_W
    );
    if (dirt.rinsedAny) rinsedAnyRef.current = true;
    const nextHasRinse = remainingFoam > 0 || dirt.remaining > 0;
    if (nextHasRinse !== hasRinseRef.current) { hasRinseRef.current = nextHasRinse; onHasToRinseChange(nextHasRinse); }
    if (rinsedAnyRef.current && remainingFoam === 0 && dirt.remaining === 0 && !finishedRef.current) {
      finishedRef.current = true; onCompleteRinse(lastSoapNameRef.current);
    }
  });

  return { slotGroupsRef, activeFoamCountRef, ambientColorRef };
}
