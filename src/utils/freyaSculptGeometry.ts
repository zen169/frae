import { BufferGeometry, Float32BufferAttribute, SphereGeometry, Vector3 } from 'three';
import { buildLoftAlongCurve, sampleTorsoProfile, smoothstep, type LoftSample } from './freyaGeometry';

/**
 * Seamlessly sculpted puppy head contour based on SphereGeometry so existing blaze UVs
 * (`front u = 0.25`, `back u = 0.75`) stay pixel-aligned while lower cheeks round smoothly outward
 * with ZERO lumpy cheek spheres stuck onto the sides.
 */
export function createPuppyHeadGeometry(): BufferGeometry {
  const geo = new SphereGeometry(1, 44, 34);
  const pos = geo.attributes.position as Float32BufferAttribute;
  const v = new Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const cheekBand = Math.exp(-Math.pow((v.y + 0.24) / 0.36, 2));
    const frontBias = smoothstep(-0.35, 0.55, v.z);
    const cheekWiden = 1 + 0.13 * cheekBand * (0.42 + 0.58 * frontBias);
    const templeSoft = 1 - 0.04 * smoothstep(0.35, 0.9, v.y);
    const crownFlatten = v.y > 0.65 ? 1 - (v.y - 0.65) * 0.12 : 1;
    pos.setXYZ(i, v.x * cheekWiden * templeSoft, v.y * crownFlatten, v.z * (1 + 0.03 * cheekBand * frontBias));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sleek sculpted creamy-white chest bib/ruff hugging the torso front surface smoothly
 * (replaces disconnected protruding chest balls with a soft tapered feathered silhouette).
 */
export function createChestRuffGeometry(creamHex: string): BufferGeometry {
  const rows = 14, cols = 20;
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];

  for (let i = 0; i <= rows; i++) {
    const u = i / rows; // 0 = upper chest collar line, 1 = tapered lower V-tip
    const y = 0.115 - u * 0.25;
    const widthScale = Math.sin(Math.pow(1 - u, 0.68) * Math.PI * 0.52);
    const halfWidth = 0.148 * widthScale + 0.004;
    const baseThick = 0.028 * Math.sin(Math.pow(1 - u * 0.85, 0.75) * Math.PI) + 0.003;

    // Interpolate approximate front torso curve Z at this height Y
    const torsoZ = 0.295 - Math.pow((y + 0.01) / 0.185, 2) * 0.072;

    for (let j = 0; j <= cols; j++) {
      const s = j / cols; // 0..1 across left-to-right arc
      const phi = (s - 0.5) * 2; // -1..+1
      const edgeFade = Math.sqrt(Math.max(0, 1 - phi * phi));
      const x = phi * halfWidth;
      // Subtle soft scalloped fur tip wave along the lower bib edge
      const scallop = Math.cos(phi * Math.PI * 2.5) * 0.014 * u * edgeFade;
      const yScallop = y - Math.abs(scallop);
      const wrapBack = phi * phi * 0.056;
      const z = torsoZ - wrapBack + baseThick * edgeFade;
      positions.push(x, yScallop, z);
      colors.push(1, 1, 1);
    }
  }

  // Close the rear face slightly inside the torso so the bib reads as a plump seamless cushion
  const stride = cols + 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * stride + j, b = a + stride, c = b + 1, d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Keep cream vertex tint unused or pure white; material supplies creamHex cleanly
  void creamHex;
  return geo;
}

/**
 * Tailored torso-hugging garment shell matched directly to `sampleTorsoProfile(t)`
 * so sweaters, vests, and hoodies fit snugly along Freya's chest, back, and waist
 * with clean turned-in hems (zero boxy egg bulges or floating wing silhouettes).
 */
export function createOutfitShellGeometry(tStart = 0.2, tEnd = 0.78, pad = 0.014): BufferGeometry {
  const right = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0);
  const steps = 20;
  const startEdge = sampleTorsoProfile(tStart);
  const endEdge = sampleTorsoProfile(tEnd);
  const samples: LoftSample[] = [
    { pos: startEdge.pos.clone(), rx: startEdge.rx - 0.002, ry: startEdge.ry - 0.002, right, up, t: 0 }
  ];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const t = tStart + (tEnd - tStart) * f;
    const prof = sampleTorsoProfile(t);
    // Gentle rounded cuff lip near waist & neck edges
    const cuff = Math.sin(Math.min(1, f / 0.12) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - f) / 0.12) * Math.PI * 0.5);
    const offset = pad * (0.55 + 0.45 * cuff);
    samples.push({ pos: prof.pos, rx: prof.rx + offset, ry: prof.ry + offset, right, up, t: f });
  }
  samples.push({ pos: endEdge.pos.clone(), rx: endEdge.rx - 0.002, ry: endEdge.ry - 0.002, right, up, t: 1 });
  return buildLoftAlongCurve(samples, 30, () => 0, '#FFFFFF', '#FFFFFF');
}

/** Slim low-profile collar/hood band that wraps naturally around the upper back/shoulders without wings. */
export function createHoodCollarGeometry(): BufferGeometry {
  const segsU = 18, segsV = 12;
  const positions: number[] = [], indices: number[] = [];
  for (let i = 0; i <= segsU; i++) {
    const u = i / segsU; // 0 = left shoulder side, 0.5 = nape top center, 1 = right shoulder side
    const theta = (u - 0.5) * Math.PI * 1.18;
    const arcX = Math.sin(theta) * 0.145;
    const arcY = 0.055 + Math.cos(theta) * 0.118;
    const arcZ = 0.125 + Math.cos(theta) * 0.036;
    const tubeR = 0.034 * (0.58 + 0.42 * Math.sin(u * Math.PI));

    for (let j = 0; j <= segsV; j++) {
      const a = (j / segsV) * Math.PI * 2;
      const nx = Math.sin(theta) * Math.cos(a) * tubeR;
      const ny = Math.cos(theta) * Math.cos(a) * tubeR * 0.78;
      const nz = Math.sin(a) * tubeR * 1.15;
      positions.push(arcX + nx, arcY + ny, arcZ + nz);
    }
  }
  const stride = segsV + 1;
  for (let i = 0; i < segsU; i++) {
    for (let j = 0; j < segsV; j++) {
      const a = i * stride + j, b = a + stride, c = b + 1, d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
