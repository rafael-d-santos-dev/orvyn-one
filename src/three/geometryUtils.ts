import * as THREE from 'three';

/**
 * Evaluates a smooth rounded-rectangle / superellipse point at angle theta.
 * Power p > 2 produces sleek industrial squircle/racetrack contours.
 */
export function sampleSuperellipse(
  theta: number,
  radiusA: number,
  radiusB: number,
  power = 2.35
): { a: number; b: number } {
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const exp = 2 / power;
  const a = Math.sign(cosT) * Math.pow(Math.abs(cosT), exp) * radiusA;
  const b = Math.sign(sinT) * Math.pow(Math.abs(sinT), exp) * radiusB;
  return { a, b };
}

export interface AxialProfileStation {
  /** Position along the local X axis */
  x: number;
  /** Radial scale multiplier relative to base semi-axes (ry, rz) */
  scale: number;
}

/**
 * Creates a watertight or open lofted superelliptical shell along the X axis.
 * Used for sculptural ear cups, recessed bezels, and inner baffles.
 */
export function createLoftedSuperellipseGeometry(
  stations: AxialProfileStation[],
  ry: number,
  rz: number,
  radialSegments = 56,
  power = 2.35,
  capStart = false,
  capEnd = false
): THREE.BufferGeometry {
  const ringCount = stations.length;
  const cols = radialSegments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < ringCount; i++) {
    const st = stations[i];
    const v = i / Math.max(1, ringCount - 1);
    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const { a: z, b: y } = sampleSuperellipse(theta, rz * st.scale, ry * st.scale, power);
      positions.push(st.x, y, z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capStart && ringCount > 0) {
    const centerIdx = positions.length / 3;
    positions.push(stations[0].x, 0, 0);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(centerIdx, j, j + 1);
    }
  }

  if (capEnd && ringCount > 0) {
    const last = stations[ringCount - 1];
    const baseRing = (ringCount - 1) * cols;
    const centerIdx = positions.length / 3;
    positions.push(last.x, 0, 0);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(centerIdx, baseRing + j + 1, baseRing + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a closed superelliptical ring with an arbitrary 2D cross-section profile
 * (in [radialOffset, xOffset] space). Ideal for sculptural ear cushions, titanium
 * bezels, and illuminated red accent channels.
 */
export function createSuperellipticalTubeGeometry(
  ry: number,
  rz: number,
  crossSection: Array<{ dr: number; dx: number }>,
  pathSegments = 64,
  power = 2.35
): THREE.BufferGeometry {
  const profileCount = crossSection.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= pathSegments; i++) {
    const u = i / pathSegments;
    const theta = u * Math.PI * 2;
    const { a: baseZ, b: baseY } = sampleSuperellipse(theta, rz, ry, power);

    // Outward 2D normal on the superellipse perimeter (in Y-Z plane)
    const eps = 0.002;
    const p1 = sampleSuperellipse(theta - eps, rz, ry, power);
    const p2 = sampleSuperellipse(theta + eps, rz, ry, power);
    const tz = p2.a - p1.a;
    const ty = p2.b - p1.b;
    const len = Math.hypot(tz, ty) || 1;
    // Outward normal perpendicular to CCW tangent in (Z, Y)
    const nz = ty / len;
    const ny = -tz / len;

    for (let j = 0; j <= profileCount; j++) {
      const pt = crossSection[j % profileCount];
      const v = j / profileCount;
      const x = pt.dx;
      const y = baseY + ny * pt.dr;
      const z = baseZ + nz * pt.dr;
      positions.push(x, y, z);
      uvs.push(u * 4, v);
    }
  }

  const cols = profileCount + 1;
  for (let i = 0; i < pathSegments; i++) {
    for (let j = 0; j < profileCount; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Synchronize vertex normals across the closed longitudinal seam (i = 0 and i = pathSegments)
  // per profile vertex j so shading is continuous across theta = 0/2pi without averaging
  // across sharp cross-sectional corners (j = 0 vs j = profileCount).
  const normalAttr = geo.getAttribute('normal') as THREE.BufferAttribute;
  const endRingOffset = pathSegments * cols;
  for (let j = 0; j <= profileCount; j++) {
    const idxStart = j;
    const idxEnd = endRingOffset + j;
    const nx = normalAttr.getX(idxStart) + normalAttr.getX(idxEnd);
    const ny = normalAttr.getY(idxStart) + normalAttr.getY(idxEnd);
    const nz = normalAttr.getZ(idxStart) + normalAttr.getZ(idxEnd);
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen > 1e-8) {
      const ux = nx / nLen;
      const uy = ny / nLen;
      const uz = nz / nLen;
      normalAttr.setXYZ(idxStart, ux, uy, uz);
      normalAttr.setXYZ(idxEnd, ux, uy, uz);
    }
  }
  normalAttr.needsUpdate = true;

  return geo;
}

/**
 * Creates a capped partial arc along a superellipse perimeter with an arbitrary
 * 2D cross-section profile (in [dr, dx] space, CCW). Used for ORVYN's restrained
 * crimson light-blade signature recessed inside the ear cup shadow channel.
 */
export function createSuperellipticalArcGeometry(
  ry: number,
  rz: number,
  thetaStart: number,
  thetaEnd: number,
  crossSection: Array<{ dr: number; dx: number }>,
  pathSegments = 24,
  power = 2.35
): THREE.BufferGeometry {
  const profileCount = crossSection.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= pathSegments; i++) {
    const u = i / pathSegments;
    const theta = THREE.MathUtils.lerp(thetaStart, thetaEnd, u);
    const { a: baseZ, b: baseY } = sampleSuperellipse(theta, rz, ry, power);

    const eps = 0.002;
    const p1 = sampleSuperellipse(theta - eps, rz, ry, power);
    const p2 = sampleSuperellipse(theta + eps, rz, ry, power);
    const tz = p2.a - p1.a;
    const ty = p2.b - p1.b;
    const len = Math.hypot(tz, ty) || 1;
    const nz = ty / len;
    const ny = -tz / len;

    for (let j = 0; j <= profileCount; j++) {
      const pt = crossSection[j % profileCount];
      const v = j / profileCount;
      positions.push(pt.dx, baseY + ny * pt.dr, baseZ + nz * pt.dr);
      uvs.push(u, v);
    }
  }

  const cols = profileCount + 1;
  for (let i = 0; i < pathSegments; i++) {
    for (let j = 0; j < profileCount; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Cap start & end of arc
  const capRing = (ringIndex: number, reverse: boolean) => {
    const base = ringIndex * cols;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let j = 0; j < profileCount; j++) {
      cx += positions[(base + j) * 3];
      cy += positions[(base + j) * 3 + 1];
      cz += positions[(base + j) * 3 + 2];
    }
    const centerIdx = positions.length / 3;
    positions.push(cx / profileCount, cy / profileCount, cz / profileCount);
    uvs.push(reverse ? 0 : 1, 0.5);
    for (let j = 0; j < profileCount; j++) {
      if (reverse) {
        indices.push(centerIdx, base + j, base + j + 1);
      } else {
        indices.push(centerIdx, base + j + 1, base + j);
      }
    }
  };

  capRing(0, true);
  capRing(pathSegments, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sweeps a variable 2D cross-section along a 3D CatmullRomCurve3 using
 * twist-minimized Bishop (parallel-transport) frames.
 */
export function createSweptCurveGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  profileSamples: number,
  sampleProfile: (t: number, angle: number) => { normalOffset: number; binormalOffset: number },
  initialNormal?: THREE.Vector3,
  capEnds = true
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const tangents = frames.tangents;

  // Compute twist-free parallel transport normals & binormals
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];

  const n0 = initialNormal
    ? initialNormal.clone().projectOnPlane(tangents[0]).normalize()
    : frames.normals[0].clone();
  normals.push(n0);
  binormals.push(new THREE.Vector3().crossVectors(tangents[0], n0).normalize());

  const rotAxis = new THREE.Vector3();
  for (let i = 1; i <= tubularSegments; i++) {
    const prevT = tangents[i - 1];
    const currT = tangents[i];
    const prevN = normals[i - 1].clone();
    rotAxis.crossVectors(prevT, currT);
    if (rotAxis.lengthSq() > 1e-8) {
      rotAxis.normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(prevT.dot(currT), -1, 1));
      prevN.applyAxisAngle(rotAxis, angle);
    }
    prevN.projectOnPlane(currT).normalize();
    normals.push(prevN);
    binormals.push(new THREE.Vector3().crossVectors(currT, prevN).normalize());
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const cols = profileSamples + 1;

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const N = normals[i];
    const B = binormals[i];

    for (let j = 0; j <= profileSamples; j++) {
      const s = j / profileSamples;
      const angle = s * Math.PI * 2;
      const { normalOffset, binormalOffset } = sampleProfile(t, angle);
      p.copy(center)
        .addScaledVector(N, normalOffset)
        .addScaledVector(B, binormalOffset);
      positions.push(p.x, p.y, p.z);
      uvs.push(t, s);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < profileSamples; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  if (capEnds) {
    // Start cap (faces -T)
    const startCenter = curve.getPointAt(0);
    const startIdx = positions.length / 3;
    positions.push(startCenter.x, startCenter.y, startCenter.z);
    uvs.push(0, 0.5);
    for (let j = 0; j < profileSamples; j++) {
      indices.push(startIdx, j, j + 1);
    }

    // End cap (faces +T)
    const endCenter = curve.getPointAt(1);
    const endBase = tubularSegments * cols;
    const endIdx = positions.length / 3;
    positions.push(endCenter.x, endCenter.y, endCenter.z);
    uvs.push(1, 0.5);
    for (let j = 0; j < profileSamples; j++) {
      indices.push(endIdx, endBase + j + 1, endBase + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
