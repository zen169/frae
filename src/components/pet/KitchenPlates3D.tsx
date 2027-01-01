import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CircleGeometry,
  MathUtils,
  MeshBasicMaterial,
  type Group,
  type Mesh,
  type Object3D,
  type PerspectiveCamera
} from 'three';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { getCachedGlbClone, loadOptionalGlb } from '../../utils/customAssetLoader';
import {
  getCachedModelMinY,
  parseCssTransform2D,
  type KitchenPlateSlotRef,
  type LoadedTray3DState,
  type ParsedCssTransform2D
} from '../../utils/kitchenTray3D';

interface KitchenPlates3DProps {
  visible: boolean;
  traySlotsRef: React.MutableRefObject<Map<string, KitchenPlateSlotRef>>;
  trayVersion: number;
  onLoadedTray3DChange?: (state: LoadedTray3DState) => void;
}

interface MountedSlotHandle {
  key: string;
  slotGroup: Group | null;
  platePivot: Group | null;
  foodPivot: Group | null;
  shadowMesh: Mesh | null;
  foodMinY: number;
  hasFoodGlb: boolean;
}

const SHARED_SHADOW_GEO = new CircleGeometry(0.135, 16);
const SHARED_SHADOW_MAT = new MeshBasicMaterial({
  color: '#5A3A24',
  transparent: true,
  opacity: 0.2,
  depthWrite: false
});

const PLATE_XFORM: ParsedCssTransform2D = { rotRad: 0, scaleX: 1, scaleY: 1, tx: 0, ty: 0 };
const FOOD_XFORM: ParsedCssTransform2D = { rotRad: 0, scaleX: 1, scaleY: 1, tx: 0, ty: 0 };

/**
 * Renders always-visible 3D `plate_ceramic.glb` plates and resting 3D clay food `.glb`s
 * in camera-locked foreground space inside the existing `PetCanvas` WebGL context.
 * Mirrors every carousel slide, edge scale, step wobble, catch bounce, and refill pop
 * from DOM transforms via a single zero-GC `useFrame` pass (zero React `setState` per frame).
 */
export function KitchenPlates3D({
  visible,
  traySlotsRef,
  trayVersion,
  onLoadedTray3DChange
}: KitchenPlates3DProps) {
  const hudRootRef = useRef<Group>(null);
  const handlesRef = useRef<Map<string, MountedSlotHandle>>(new Map());
  const loadedFoodIdsRef = useRef<Set<string>>(new Set());
  const [plateTemplateReady, setPlateTemplateReady] = useState(() =>
    Boolean(getCachedGlbClone(FEEDING_CONFIG.food3D.plateGlbPath))
  );

  // Build lightweight list of active slot descriptors ONLY when `trayVersion` changes.
  const [slotList, setSlotList] = useState<Array<{ key: string; foodId: string; glbPath: string | null; glbScale: number | [number, number, number] }>>([]);

  useEffect(() => {
    if (!visible) return undefined;
    let alive = true;
    const platePath = FEEDING_CONFIG.food3D.plateGlbPath;
    if (getCachedGlbClone(platePath)) {
      setPlateTemplateReady(true);
      return undefined;
    }
    void loadOptionalGlb(platePath, 'Dish_plate_ceramic').then((obj) => {
      if (!alive || !obj) return;
      setPlateTemplateReady(true);
    });
    return () => { alive = false; };
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      setSlotList([]);
      return;
    }
    const next: Array<{ key: string; foodId: string; glbPath: string | null; glbScale: number | [number, number, number] }> = [];
    traySlotsRef.current.forEach((slot) => {
      next.push({ key: slot.key, foodId: slot.foodId, glbPath: slot.glbPath, glbScale: slot.glbScale });
    });
    setSlotList(next);
  }, [traySlotsRef, trayVersion, visible]);

  // Notify parent whenever the dish GLB or any food GLB becomes available so 2D SVGs hide cleanly.
  const reportLoaded = () => {
    onLoadedTray3DChange?.({
      plateReady: plateTemplateReady,
      foodIds: new Set(loadedFoodIdsRef.current)
    });
  };
  const reportLoadedRef = useRef(reportLoaded);
  reportLoadedRef.current = reportLoaded;

  useEffect(() => {
    reportLoadedRef.current();
  }, [plateTemplateReady]);

  useFrame(({ camera, gl }) => {
    const hudRoot = hudRootRef.current;
    if (!hudRoot) return;
    hudRoot.visible = visible;
    if (!visible) return;

    const pCam = camera as PerspectiveCamera;
    const f3 = FEEDING_CONFIG.food3D;
    const rect = gl.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Lock foreground group directly to live camera so orbiting ±45° keeps plates pinned to the tray.
    hudRoot.position.copy(pCam.position);
    hudRoot.quaternion.copy(pCam.quaternion);

    const fovRad = MathUtils.degToRad(pCam.fov || 40);
    const halfH = Math.tan(fovRad * 0.5) * f3.trayDepthM;
    const halfW = halfH * (rect.width / rect.height);
    const pxToWorld = (halfH * 2) / rect.height;

    const slots = traySlotsRef.current;
    handlesRef.current.forEach((h) => {
      const slot = slots.get(h.key);
      const sg = h.slotGroup;
      if (!slot || !sg || !slot.plateAnchorEl || !plateTemplateReady) {
        if (sg) sg.visible = false;
        return;
      }

      const pr = slot.plateAnchorEl.getBoundingClientRect();
      if (pr.width <= 1 || pr.height <= 1) {
        sg.visible = false;
        return;
      }
      const cx = pr.left + pr.width * 0.5;
      const cy = pr.bottom - pr.height * 0.24;
      if (cx < rect.left - 130 || cx > rect.right + 130) {
        sg.visible = false;
        return;
      }
      sg.visible = true;

      const ndcX = ((cx - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((cy - rect.top) / rect.height) * 2 - 1);
      sg.position.set(ndcX * halfW, ndcY * halfH, -f3.trayDepthM);

      parseCssTransform2D(slot.plateBounceEl, PLATE_XFORM);
      const baseSlotPxW = pr.width / Math.max(0.1, PLATE_XFORM.scaleX);
      const plateWorldW = baseSlotPxW * pxToWorld * f3.plateVisualWidthMult;
      const plateScale = Math.max(0.001, plateWorldW / f3.plateGlbWidthM);

      if (h.platePivot) {
        h.platePivot.rotation.set(f3.plateTiltXRad, 0, -PLATE_XFORM.rotRad * 0.9);
        h.platePivot.scale.set(
          plateScale * PLATE_XFORM.scaleX,
          plateScale * PLATE_XFORM.scaleY,
          plateScale * PLATE_XFORM.scaleX
        );
      }

      const showFood = h.hasFoodGlb && !slot.isFoodHidden;
      if (h.shadowMesh) {
        h.shadowMesh.visible = showFood;
        if (showFood) {
          h.shadowMesh.scale.setScalar(0.95);
        }
      }

      if (h.foodPivot) {
        if (!showFood) {
          h.foodPivot.visible = false;
          return;
        }
        parseCssTransform2D(slot.foodAnimEl, FOOD_XFORM);
        const fsx = Math.max(0, FOOD_XFORM.scaleX);
        const fsy = Math.max(0, FOOD_XFORM.scaleY);
        h.foodPivot.visible = fsx > 0.04 && fsy > 0.04;
        if (!h.foodPivot.visible) return;

        // Mirror DOM vertical bounce / refill drop offset relative to plate center.
        const rawScale = slot.glbScale;
        const gsX = Array.isArray(rawScale) ? rawScale[0] : rawScale;
        const gsY = Array.isArray(rawScale) ? rawScale[1] : rawScale;
        const gsZ = Array.isArray(rawScale) ? rawScale[2] : rawScale;
        // Convert resting food size into plate-local coordinates (plateScale already applied on parent!).
        const localFoodBase = (f3.plateGlbWidthM * f3.restingFoodScaleRatio) / 0.30;
        const liftY = Math.max(-0.04, -FOOD_XFORM.ty * 0.004);
        const finalSy = gsY * localFoodBase * fsy;

        h.foodPivot.position.set(
          FOOD_XFORM.tx * 0.003,
          f3.plateWellYM - h.foodMinY * finalSy - 0.008 + liftY,
          0.008
        );
        h.foodPivot.rotation.set(f3.restingFoodTiltXRad, 0, -FOOD_XFORM.rotRad * 0.9);
        h.foodPivot.scale.set(
          gsX * localFoodBase * fsx,
          finalSy,
          gsZ * localFoodBase * fsx
        );
      }
    });
  });

  if (!visible) return null;

  return (
    <group ref={hudRootRef} name="KitchenPlates3D">
      {plateTemplateReady &&
        slotList.map((item) => (
          <PlateSlot3D
            key={item.key}
            slotKey={item.key}
            foodId={item.foodId}
            glbPath={item.glbPath}
            handlesRef={handlesRef}
            loadedFoodIdsRef={loadedFoodIdsRef}
            onFoodLoaded={() => reportLoadedRef.current()}
          />
        ))}
    </group>
  );
}

interface PlateSlot3DProps {
  slotKey: string;
  foodId: string;
  glbPath: string | null;
  handlesRef: React.MutableRefObject<Map<string, MountedSlotHandle>>;
  loadedFoodIdsRef: React.MutableRefObject<Set<string>>;
  onFoodLoaded: () => void;
}

function PlateSlot3D({
  slotKey, foodId, glbPath, handlesRef, loadedFoodIdsRef, onFoodLoaded
}: PlateSlot3DProps) {
  const slotGroupRef = useRef<Group>(null);
  const platePivotRef = useRef<Group>(null);
  const foodPivotRef = useRef<Group>(null);
  const shadowMeshRef = useRef<Mesh>(null);
  const [plateObj] = useState<Object3D | null>(() => getCachedGlbClone(FEEDING_CONFIG.food3D.plateGlbPath));
  const [foodObj, setFoodObj] = useState<Object3D | null>(() => getCachedGlbClone(glbPath));

  useEffect(() => {
    let alive = true;
    if (!glbPath) {
      setFoodObj(null);
      return undefined;
    }
    if (foodObj) {
      if (!loadedFoodIdsRef.current.has(foodId)) {
        loadedFoodIdsRef.current.add(foodId);
        onFoodLoaded();
      }
      return undefined;
    }
    const cached = getCachedGlbClone(glbPath);
    if (cached) {
      setFoodObj(cached);
      if (!loadedFoodIdsRef.current.has(foodId)) {
        loadedFoodIdsRef.current.add(foodId);
        onFoodLoaded();
      }
      return undefined;
    }
    void loadOptionalGlb(glbPath, `PlateFood_${foodId}`).then((obj) => {
      if (!alive || !obj) return;
      setFoodObj(obj);
      if (!loadedFoodIdsRef.current.has(foodId)) {
        loadedFoodIdsRef.current.add(foodId);
        onFoodLoaded();
      }
    });
    return () => { alive = false; };
  }, [foodId, foodObj, glbPath, loadedFoodIdsRef, onFoodLoaded]);

  useEffect(() => {
    const foodMinY = glbPath && foodObj ? getCachedModelMinY(glbPath, foodObj) : -0.15;
    handlesRef.current.set(slotKey, {
      key: slotKey,
      slotGroup: slotGroupRef.current,
      platePivot: platePivotRef.current,
      foodPivot: foodPivotRef.current,
      shadowMesh: shadowMeshRef.current,
      foodMinY,
      hasFoodGlb: Boolean(foodObj)
    });
    return () => {
      handlesRef.current.delete(slotKey);
    };
  }, [foodObj, glbPath, handlesRef, slotKey]);

  return (
    <group ref={slotGroupRef} name={`KitchenPlateSlot_${slotKey}`} visible={false}>
      <group ref={platePivotRef}>
        {plateObj && <primitive object={plateObj} />}
        <mesh
          ref={shadowMeshRef}
          geometry={SHARED_SHADOW_GEO}
          material={SHARED_SHADOW_MAT}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, FEEDING_CONFIG.food3D.plateWellYM + 0.002, 0]}
          visible={false}
        />
        <group ref={foodPivotRef} visible={false}>
          {foodObj && <primitive object={foodObj} />}
        </group>
      </group>
    </group>
  );
}
