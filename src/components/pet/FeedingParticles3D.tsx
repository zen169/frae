import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, DodecahedronGeometry, MeshStandardMaterial, SphereGeometry, Vector3, type Mesh } from 'three';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import type { ConsumeStyle, FeedingEvent } from '../../types/game';

export interface MouthWorldPos {
  pos: Vector3;
  valid: boolean;
}

interface FeedingParticles3DProps {
  visible: boolean;
  feedingEvent: FeedingEvent | null;
  mouthWorldPosRef: React.MutableRefObject<MouthWorldPos>;
}

interface ParticleSlot {
  active: boolean;
  bounced: boolean;
  landed: boolean;
  age: number;
  landedAt: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  sx: number;
  sy: number;
  sz: number;
  floorY: number;
}

interface ActiveEmitter {
  consumeStyle: ConsumeStyle;
  colorHex: string;
  elapsed: number;
  spawned: number;
  total: number;
  startSec: number;
  endSec: number;
}

const P_CFG = FEEDING_CONFIG.particles;
const CRUMB_GEO = new DodecahedronGeometry(1, 0);
const DROPLET_GEO = new SphereGeometry(1, 8, 6);
const SCRATCH_COLOR = new Color();
const CRUMB_INDICES = Array.from({ length: P_CFG.crumbPoolSize }, (_, i) => i);
const DROPLET_INDICES = Array.from({ length: P_CFG.dropletPoolSize }, (_, i) => i);

const rand = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

function createPool(size: number): ParticleSlot[] {
  return Array.from({ length: size }, () => ({
    active: false, bounced: false, landed: false, age: 0, landedAt: 0,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0,
    sx: 1, sy: 1, sz: 1, floorY: P_CFG.crumbFloorY
  }));
}

/** Matches layered built-in rug height in `Room3D.tsx` so crumbs/droplets rest visibly on top of the rug or bare floor. */
function getFloorSurfaceY(x: number, z: number): number {
  const nx = x / P_CFG.rugScaleX;
  const nz = (z - P_CFG.rugCenterZ) / P_CFG.rugScaleZ;
  const r = Math.sqrt(nx * nx + nz * nz);
  if (r <= 0.36) return 0.030;
  if (r <= 0.56) return 0.026;
  if (r <= 0.84) return 0.022;
  if (r <= 1.08) return 0.018;
  return 0;
}

function stepPool(
  pool: ParticleSlot[],
  meshes: (Mesh | null)[],
  mats: MeshStandardMaterial[],
  dt: number,
  isDrink: boolean
): void {
  const restSec = isDrink ? P_CFG.dropletRestSec : P_CFG.crumbRestSec;
  const fadeSec = isDrink ? P_CFG.dropletFadeSec : P_CFG.crumbFadeSec;

  for (let i = 0; i < pool.length; i += 1) {
    const p = pool[i];
    const mesh = meshes[i];
    if (!p.active) {
      if (mesh && mesh.visible) mesh.visible = false;
      continue;
    }

    p.age += dt;
    if (!p.landed) {
      p.vy -= P_CFG.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (!isDrink) {
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;
      }

      const targetFloor = getFloorSurfaceY(p.x, p.z) + p.floorY;
      if (p.y <= targetFloor) {
        p.y = targetFloor;
        if (!isDrink && !p.bounced && Math.abs(p.vy) > 0.35) {
          p.bounced = true;
          p.vy = -p.vy * P_CFG.crumbBounceRestitution;
          p.vx *= P_CFG.crumbBounceFriction;
          p.vz *= P_CFG.crumbBounceFriction;
          p.vrx *= 0.45; p.vry *= 0.45; p.vrz *= 0.45;
        } else {
          p.landed = true;
          p.landedAt = p.age;
          p.vx = 0; p.vy = 0; p.vz = 0;
        }
      }
    }

    let scaleMult = 1;
    let opacity = isDrink ? 0.94 : 1;
    if (p.landed) {
      const restElapsed = p.age - p.landedAt;
      if (restElapsed >= restSec + fadeSec) {
        p.active = false;
        if (mesh) mesh.visible = false;
        continue;
      }
      if (restElapsed > restSec) {
        const fu = (restElapsed - restSec) / fadeSec;
        const k = 1 - fu * fu;
        scaleMult = isDrink ? Math.max(0.05, 1 - fu * 0.45) : Math.max(0.01, k);
        opacity = (isDrink ? 0.94 : 1) * Math.max(0, 1 - fu);
      }
    }

    if (!mesh) continue;
    mesh.visible = true;
    mesh.position.set(p.x, p.y, p.z);
    if (!isDrink) {
      mesh.rotation.set(p.rx, p.ry, p.rz);
      mesh.scale.set(p.sx * scaleMult, p.sy * scaleMult, p.sz * scaleMult);
    } else {
      const sxz = p.landed ? 1.32 : 1;
      const sy = p.landed ? 0.42 : 1.15;
      mesh.rotation.set(0, 0, 0);
      mesh.scale.set(p.sx * sxz * scaleMult, p.sy * sy * scaleMult, p.sz * sxz * scaleMult);
    }
    mats[i].opacity = opacity;
  }
}

/**
 * Lightweight zero-GC pooled 3D crumbs (`eat`) and glossy liquid droplets (`drink`)
 * spawning near Freya's live mouth world position during active chewing/lapping.
 */
export function FeedingParticles3D({ visible, feedingEvent, mouthWorldPosRef }: FeedingParticles3DProps) {
  const crumbMeshesRef = useRef<(Mesh | null)[]>([]);
  const dropletMeshesRef = useRef<(Mesh | null)[]>([]);
  const crumbPoolRef = useRef<ParticleSlot[]>(createPool(P_CFG.crumbPoolSize));
  const dropletPoolRef = useRef<ParticleSlot[]>(createPool(P_CFG.dropletPoolSize));
  const crumbCursorRef = useRef(0);
  const dropletCursorRef = useRef(0);
  const emittersRef = useRef<ActiveEmitter[]>([]);
  const lastEventIdRef = useRef(0);

  const crumbMats = useMemo(
    () => CRUMB_INDICES.map(() => new MeshStandardMaterial({ color: '#C2854B', roughness: 0.82, metalness: 0.02, transparent: true, opacity: 1 })),
    []
  );
  const dropletMats = useMemo(
    () => DROPLET_INDICES.map(() => new MeshStandardMaterial({ color: '#FFFDF7', emissive: '#FFFDF7', emissiveIntensity: 0.16, roughness: 0.12, metalness: 0.08, transparent: true, opacity: 0.94 })),
    []
  );

  useEffect(() => () => {
    for (let i = 0; i < crumbMats.length; i += 1) crumbMats[i].dispose();
    for (let i = 0; i < dropletMats.length; i += 1) dropletMats[i].dispose();
  }, [crumbMats, dropletMats]);

  useEffect(() => {
    if (!feedingEvent || feedingEvent.id === lastEventIdRef.current) return;
    lastEventIdRef.current = feedingEvent.id;
    const isDrink = feedingEvent.consumeStyle === 'drink';
    emittersRef.current.push({
      consumeStyle: feedingEvent.consumeStyle,
      colorHex: feedingEvent.color,
      elapsed: 0,
      spawned: 0,
      total: isDrink ? P_CFG.drinkSpawnCount : P_CFG.eatSpawnCount,
      startSec: isDrink ? P_CFG.drinkSpawnStartSec : P_CFG.eatSpawnStartSec,
      endSec: isDrink ? P_CFG.drinkSpawnEndSec : P_CFG.eatSpawnEndSec
    });
  }, [feedingEvent]);

  useEffect(() => {
    if (visible) return;
    emittersRef.current.length = 0;
    const clear = (pool: ParticleSlot[], meshes: (Mesh | null)[]) => {
      for (let i = 0; i < pool.length; i += 1) {
        pool[i].active = false;
        if (meshes[i]) meshes[i]!.visible = false;
      }
    };
    clear(crumbPoolRef.current, crumbMeshesRef.current);
    clear(dropletPoolRef.current, dropletMeshesRef.current);
  }, [visible]);

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(rawDelta, 0.05);
    const emitters = emittersRef.current;

    for (let eIdx = emitters.length - 1; eIdx >= 0; eIdx -= 1) {
      const em = emitters[eIdx];
      em.elapsed += dt;
      const isDrink = em.consumeStyle === 'drink';
      const span = Math.max(0.05, em.endSec - em.startSec);
      const targetSpawn = em.elapsed < em.startSec
        ? 0
        : em.elapsed >= em.endSec
          ? em.total
          : Math.min(em.total, Math.floor(((em.elapsed - em.startSec) / span) * em.total) + 1);

      while (em.spawned < targetSpawn) {
        em.spawned += 1;
        const mPos = mouthWorldPosRef.current;
        const mx = mPos.valid ? mPos.pos.x : P_CFG.fallbackMouthWorldPos[0];
        const my = mPos.valid ? mPos.pos.y : P_CFG.fallbackMouthWorldPos[1];
        const mz = mPos.valid ? mPos.pos.z : P_CFG.fallbackMouthWorldPos[2];
        const pool = isDrink ? dropletPoolRef.current : crumbPoolRef.current;
        const mats = isDrink ? dropletMats : crumbMats;
        const idx = isDrink
          ? (dropletCursorRef.current++ % pool.length)
          : (crumbCursorRef.current++ % pool.length);
        const slot = pool[idx];
        const mat = mats[idx];

        const angle = rand(-Math.PI * 0.65, Math.PI * 0.65);
        const outSpd = isDrink
          ? rand(P_CFG.dropletOutSpeedMin, P_CFG.dropletOutSpeedMax)
          : rand(P_CFG.crumbOutSpeedMin, P_CFG.crumbOutSpeedMax);
        slot.active = true; slot.bounced = false; slot.landed = false; slot.age = 0; slot.landedAt = 0;
        slot.x = mx + rand(-P_CFG.mouthSpawnJitterXZ, P_CFG.mouthSpawnJitterXZ);
        slot.y = my + rand(-P_CFG.mouthSpawnJitterY, P_CFG.mouthSpawnJitterY);
        slot.z = mz + 0.04 + rand(-0.02, 0.05);
        slot.vx = Math.sin(angle) * outSpd;
        slot.vz = Math.abs(Math.cos(angle)) * outSpd * 0.85 + 0.08;
        slot.vy = isDrink
          ? rand(P_CFG.dropletUpSpeedMin, P_CFG.dropletUpSpeedMax)
          : rand(P_CFG.crumbUpSpeedMin, P_CFG.crumbUpSpeedMax);
        slot.rx = rand(0, Math.PI * 2); slot.ry = rand(0, Math.PI * 2); slot.rz = rand(0, Math.PI * 2);
        slot.vrx = rand(-P_CFG.crumbSpinMax, P_CFG.crumbSpinMax);
        slot.vry = rand(-P_CFG.crumbSpinMax, P_CFG.crumbSpinMax);
        slot.vrz = rand(-P_CFG.crumbSpinMax, P_CFG.crumbSpinMax);
        const base = isDrink
          ? rand(P_CFG.dropletScaleMin, P_CFG.dropletScaleMax)
          : rand(P_CFG.crumbScaleMin, P_CFG.crumbScaleMax);
        slot.sx = base * (isDrink ? 1 : rand(0.75, 1.32));
        slot.sy = base * (isDrink ? 1 : rand(0.65, 1.15));
        slot.sz = base * (isDrink ? 1 : rand(0.78, 1.28));
        slot.floorY = isDrink ? P_CFG.dropletFloorY : P_CFG.crumbFloorY;

        SCRATCH_COLOR.set(em.colorHex);
        mat.color.copy(SCRATCH_COLOR);
        if (isDrink) {
          mat.emissive.copy(SCRATCH_COLOR);
          mat.opacity = 0.94;
        } else {
          mat.opacity = 1;
        }
      }

      if (em.elapsed >= em.endSec && em.spawned >= em.total) emitters.splice(eIdx, 1);
    }

    stepPool(crumbPoolRef.current, crumbMeshesRef.current, crumbMats, dt, false);
    stepPool(dropletPoolRef.current, dropletMeshesRef.current, dropletMats, dt, true);
  });

  return (
    <group name="FeedingParticles3D">
      {CRUMB_INDICES.map((i) => (
        <mesh
          key={`c_${i}`}
          ref={(el) => { crumbMeshesRef.current[i] = el; }}
          geometry={CRUMB_GEO}
          material={crumbMats[i]}
          visible={false}
          frustumCulled={false}
        />
      ))}
      {DROPLET_INDICES.map((i) => (
        <mesh
          key={`d_${i}`}
          ref={(el) => { dropletMeshesRef.current[i] = el; }}
          geometry={DROPLET_GEO}
          material={dropletMats[i]}
          visible={false}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

