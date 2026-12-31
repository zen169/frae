import { Camera, MathUtils, Plane, Quaternion, Raycaster, Vector2, Vector3, type Object3D } from 'three';

const _ray = new Raycaster();
const _ndc = new Vector2();
const _plane = new Plane();
const _camDir = new Vector3();
const _planeNormal = new Vector3();
const _headWorld = new Vector3();
const _rootUp = new Vector3();
const _rootFwd = new Vector3();
const _rootRight = new Vector3();
const _targetWorld = new Vector3();
const _toTarget = new Vector3();
const _parentQuat = new Quaternion();
const _parentQuatInv = new Quaternion();
const _qYaw = new Quaternion();
const _qPitch = new Quaternion();
const _qRoll = new Quaternion();
const _qWorld = new Quaternion();
const _rightAxis = new Vector3();
const _fwdAxis = new Vector3();

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Projects a 2D normalized pointer coordinate (-1..1) from the live camera onto a camera-facing
 * plane in front of Freya's head, updating smooth damped Head and faster leading Eye gaze angles
 * (eyes naturally lead toward the cursor without overshooting once Head catches up).
 */
export function computeCameraAwareLookAngles(
  camera: Camera,
  freyaRoot: Object3D,
  headNode: Object3D,
  pointerX: number,
  pointerY: number,
  maxYaw: number,
  maxPitch: number,
  isSleeping: boolean,
  dt: number,
  dampSpeed: number,
  state: { yaw: number; pitch: number },
  eyeOpts?: { maxYaw: number; maxPitch: number; dampSpeed: number; state: { yaw: number; pitch: number } }
): void {
  let rawYaw = 0, rawPitch = 0, goalYaw = 0, goalPitch = 0;

  if (!isSleeping) {
    freyaRoot.updateWorldMatrix(true, false);
    headNode.updateWorldMatrix(true, false);
    headNode.getWorldPosition(_headWorld);
    _rootUp.set(0, 1, 0).transformDirection(freyaRoot.matrixWorld).normalize();
    _rootFwd.set(0, 0, 1).transformDirection(freyaRoot.matrixWorld).normalize();
    _rootRight.crossVectors(_rootUp, _rootFwd).normalize();

    camera.getWorldDirection(_camDir);
    _planeNormal.copy(_camDir).negate();
    _targetWorld.copy(_headWorld).addScaledVector(_rootFwd, 1.45);
    _plane.setFromNormalAndCoplanarPoint(_planeNormal, _targetWorld);

    _ndc.set(pointerX, pointerY);
    _ray.setFromCamera(_ndc, camera);
    const hit = _ray.ray.intersectPlane(_plane, _targetWorld);

    if (hit) {
      _toTarget.subVectors(_targetWorld, _headWorld);
      const dist = _toTarget.length();
      if (dist > 0.05) {
        _toTarget.divideScalar(dist);
        rawYaw = Math.atan2(_toTarget.dot(_rootRight), Math.max(0.2, _toTarget.dot(_rootFwd)));
        rawPitch = -Math.asin(clamp(_toTarget.dot(_rootUp), -0.95, 0.95));
        goalYaw = clamp(rawYaw, -maxYaw, maxYaw);
        goalPitch = clamp(rawPitch, -maxPitch, maxPitch);
      }
    }
  }

  state.yaw = MathUtils.damp(state.yaw, goalYaw, dampSpeed, dt);
  state.pitch = MathUtils.damp(state.pitch, goalPitch, dampSpeed, dt);

  if (eyeOpts) {
    const eyeGoalYaw = isSleeping ? 0 : clamp(rawYaw - state.yaw * 0.78, -eyeOpts.maxYaw, eyeOpts.maxYaw);
    const eyeGoalPitch = isSleeping ? 0 : clamp(rawPitch - state.pitch * 0.78, -eyeOpts.maxPitch, eyeOpts.maxPitch);
    eyeOpts.state.yaw = MathUtils.damp(eyeOpts.state.yaw, eyeGoalYaw, eyeOpts.dampSpeed, dt);
    eyeOpts.state.pitch = MathUtils.damp(eyeOpts.state.pitch, eyeGoalPitch, eyeOpts.dampSpeed, dt);
  }
}

/**
 * Applies an additive world-space yaw/pitch/roll rotation to any bone or node cleanly in its
 * parent's local quaternion space — completely immune to Blender bone-roll axes!
 */
export function applyAdditiveWorldRotation(
  node: Object3D,
  freyaRoot: Object3D,
  yawRad: number,
  pitchRad: number,
  rollRad: number
): void {
  if (!Number.isFinite(yawRad) || !Number.isFinite(pitchRad) || !Number.isFinite(rollRad)) return;
  if (Math.abs(yawRad) < 1e-5 && Math.abs(pitchRad) < 1e-5 && Math.abs(rollRad) < 1e-5) return;

  _rootUp.set(0, 1, 0).transformDirection(freyaRoot.matrixWorld).normalize();
  _fwdAxis.set(0, 0, 1).transformDirection(freyaRoot.matrixWorld).normalize();
  _rightAxis.crossVectors(_rootUp, _fwdAxis).normalize();

  _qYaw.setFromAxisAngle(_rootUp, yawRad);
  _qPitch.setFromAxisAngle(_rightAxis, pitchRad);
  _qRoll.setFromAxisAngle(_fwdAxis, rollRad);
  _qWorld.copy(_qYaw).multiply(_qPitch).multiply(_qRoll);

  if (node.parent) {
    node.parent.updateWorldMatrix(true, false);
    node.parent.getWorldQuaternion(_parentQuat);
    _parentQuatInv.copy(_parentQuat).invert();
    _qWorld.premultiply(_parentQuatInv).multiply(_parentQuat);
  }
  node.quaternion.premultiply(_qWorld);
}

const HEAD_HIT_NAMES = new Set(['Head', 'HeadMesh', 'Snout', 'Jaw', 'Tongue', 'Ear_L', 'Ear_R', 'Eye_L', 'Eye_R', 'Eyebrow_L', 'Eyebrow_R']);
const PAW_HIT_NAMES = new Set(['Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR']);
const _localHit = new Vector3();

/** Detects nose / head / paw / body tap zones for both multi-part templates and single-mesh sculpted .glb models. */
export function resolveFreyaHitPart(
  obj: Object3D,
  worldPoint: Vector3,
  freyaRoot?: Object3D | null
): { part: 'head' | 'nose' | 'body' | 'paw'; pawName: 'Paw_FL' | 'Paw_FR' | 'Paw_BL' | 'Paw_BR' | null } {
  let cur: Object3D | null = obj;
  while (cur) {
    if (cur.name === 'Nose') return { part: 'nose', pawName: null };
    if (PAW_HIT_NAMES.has(cur.name)) return { part: 'paw', pawName: cur.name as 'Paw_FL' | 'Paw_FR' | 'Paw_BL' | 'Paw_BR' };
    if (HEAD_HIT_NAMES.has(cur.name)) return { part: 'head', pawName: null };
    if (cur.name === 'Body' || cur.name === 'Collar' || cur.name === 'Tail') return { part: 'body', pawName: null };
    cur = cur.parent;
  }
  if (freyaRoot) {
    freyaRoot.updateWorldMatrix(true, false);
    _localHit.copy(worldPoint);
    freyaRoot.worldToLocal(_localHit);
    if (_localHit.y < 0.28) {
      return { part: 'paw', pawName: `Paw_${_localHit.z >= 0 ? 'F' : 'B'}${_localHit.x < 0 ? 'L' : 'R'}` };
    }
    if (_localHit.z > 0.72 && _localHit.y > 0.84 && _localHit.y < 1.06 && Math.abs(_localHit.x) < 0.12) {
      return { part: 'nose', pawName: null };
    }
    if (_localHit.y > 0.76 && _localHit.z > 0.25) return { part: 'head', pawName: null };
  }
  return { part: 'body', pawName: null };
}
