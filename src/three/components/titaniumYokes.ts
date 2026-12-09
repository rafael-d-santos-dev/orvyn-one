import * as THREE from 'three';
import { createSweptCurveGeometry } from '../geometryUtils';
import type { OrvynMaterials } from '../materials';

export interface YokeBuildResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
}

function createChamferedArmGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  initialNormal: THREE.Vector3
): THREE.BufferGeometry {
  const profileSamples = 16;
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const tangents = frames.tangents;
  const curveLength = Math.max(1e-4, curve.getLength());

  // Twist-free parallel-transport (Bishop) frames matching createSweptCurveGeometry
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];

  const n0 = initialNormal.clone().projectOnPlane(tangents[0]).normalize();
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

  // Exact 16-sample chamfered trapezoidal cross-section (normalized before taper)
  const baseProfile: Array<{ n: number; b: number; s: number }> = [];
  for (let j = 0; j <= profileSamples; j++) {
    const s = j / profileSamples;
    const angle = s * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const widthFactor = cosA > 0 ? 1.0 : 0.78;
    const bevelN = Math.max(-0.011, Math.min(0.013, cosA * 0.016));
    const bevelB = Math.max(-0.028, Math.min(0.028, sinA * 0.036 * widthFactor));
    baseProfile.push({ n: bevelN, b: bevelB, s });
  }

  // Group coplanar profile segments (flat outer face 15->0->1, flat inner face 6..10)
  // while splitting vertices across intentional chamfer boundaries so longitudinal shading
  // is analytical and smooth without diagonal quad chevron artifacts.
  const facetGroups: number[][] = [
    [15, 16, 1], // Flat outer face (j=15 -> 0/16 -> 1)
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 7, 8, 9, 10], // Flat inner face
    [10, 11],
    [11, 12],
    [12, 13],
    [13, 14],
    [14, 15],
  ];

  const centers: THREE.Vector3[] = [];
  for (let i = 0; i <= tubularSegments; i++) {
    centers.push(curve.getPointAt(i / tubularSegments));
  }

  const positions: number[] = [];
  const normArr: number[] = [];
  const tangentArr: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pos = new THREE.Vector3();
  const profileVec = new THREE.Vector3();
  const sweepDir = new THREE.Vector3();
  const facetNormal = new THREE.Vector3();
  const sweepTan = new THREE.Vector3();
  const dTaperDt = -0.25;

  for (const groupIndices of facetGroups) {
    const firstPt = baseProfile[groupIndices[0]];
    const lastPt = baseProfile[groupIndices[groupIndices.length - 1]];
    const dn = lastPt.n - firstPt.n;
    const db = lastPt.b - firstPt.b;
    const midN = (firstPt.n + lastPt.n) * 0.5;
    const midB = (firstPt.b + lastPt.b) * 0.5;

    const cols = groupIndices.length;
    const baseVertex = positions.length / 3;

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      const taper = 1 - 0.25 * t;
      const center = centers[i];
      const T = tangents[i];
      const N = normals[i];
      const B = binormals[i];

      // Analytical surface normal and swept tangent for this facet strip:
      // Identical normal and tangent across all profile samples in this facet group eliminates
      // both quad diagonal normal bias and triangle-plane dFdx/dFdy anisotropy discontinuities.
      profileVec.set(0, 0, 0).addScaledVector(N, dn * taper).addScaledVector(B, db * taper);
      sweepDir
        .copy(T)
        .multiplyScalar(curveLength)
        .addScaledVector(N, dTaperDt * midN)
        .addScaledVector(B, dTaperDt * midB);
      facetNormal.crossVectors(profileVec, sweepDir).normalize();
      sweepTan.copy(sweepDir).projectOnPlane(facetNormal).normalize();

      for (let k = 0; k < cols; k++) {
        const ptIdx = groupIndices[k];
        const pt = baseProfile[ptIdx];
        // Preserve continuous UV s across the wrap boundary 15 -> 16 -> 17(=1)
        const uvS =
          groupIndices[0] === 15 && k === cols - 1 ? 1 + 1 / profileSamples : pt.s;

        pos
          .copy(center)
          .addScaledVector(N, pt.n * taper)
          .addScaledVector(B, pt.b * taper);
        positions.push(pos.x, pos.y, pos.z);
        normArr.push(facetNormal.x, facetNormal.y, facetNormal.z);
        tangentArr.push(sweepTan.x, sweepTan.y, sweepTan.z, -1);
        uvs.push(t, uvS);
      }
    }

    for (let i = 0; i < tubularSegments; i++) {
      for (let k = 0; k < cols - 1; k++) {
        const a = baseVertex + i * cols + k;
        const b = baseVertex + (i + 1) * cols + k;
        const c = baseVertex + (i + 1) * cols + (k + 1);
        const d = baseVertex + i * cols + (k + 1);
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }
  }

  // Crisp flat start & end caps (split from chamfer walls so caps do not bend arm normals)
  const buildCap = (ringIndex: number, t: number, outwardTangent: THREE.Vector3) => {
    const taper = 1 - 0.25 * t;
    const center = centers[ringIndex];
    const N = normals[ringIndex];
    const B = binormals[ringIndex];
    const capTan = N.clone().projectOnPlane(outwardTangent).normalize();
    const centerVertex = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    normArr.push(outwardTangent.x, outwardTangent.y, outwardTangent.z);
    tangentArr.push(capTan.x, capTan.y, capTan.z, 1);
    uvs.push(t, 0.5);

    const ringStart = positions.length / 3;
    for (let j = 0; j <= profileSamples; j++) {
      const pt = baseProfile[j];
      pos
        .copy(center)
        .addScaledVector(N, pt.n * taper)
        .addScaledVector(B, pt.b * taper);
      positions.push(pos.x, pos.y, pos.z);
      normArr.push(outwardTangent.x, outwardTangent.y, outwardTangent.z);
      tangentArr.push(capTan.x, capTan.y, capTan.z, 1);
      uvs.push(t, pt.s);
    }

    const reverse = t === 0;
    for (let j = 0; j < profileSamples; j++) {
      if (reverse) {
        indices.push(centerVertex, ringStart + j, ringStart + j + 1);
      } else {
        indices.push(centerVertex, ringStart + j + 1, ringStart + j);
      }
    }
  };

  buildCap(0, 0, tangents[0].clone().negate());
  buildCap(tubularSegments, 1, tangents[tubularSegments].clone());

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
  geo.setAttribute('tangent', new THREE.Float32BufferAttribute(tangentArr, 4));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds ORVYN's signature articulated brushed-titanium yoke:
 * chamfered trapezoidal forged blades diverging from a braced shoulder bridge
 * with a milled structural cutout, terminating in stepped trunnion housings.
 */
export function createTitaniumYoke(
  side: -1 | 1,
  gimbalPos: THREE.Vector3,
  frontTrunnionLocal: THREE.Vector3,
  rearTrunnionLocal: THREE.Vector3,
  cupEuler: THREE.Euler,
  cupCenterWorld: THREE.Vector3,
  materials: OrvynMaterials
): YokeBuildResult {
  const group = new THREE.Group();
  group.name = side === -1 ? 'TitaniumYoke_Left' : 'TitaniumYoke_Right';
  const geometries: THREE.BufferGeometry[] = [];

  const cupQuat = new THREE.Quaternion().setFromEuler(cupEuler);
  const frontTarget = frontTrunnionLocal.clone().applyQuaternion(cupQuat).add(cupCenterWorld);
  const rearTarget = rearTrunnionLocal.clone().applyQuaternion(cupQuat).add(cupCenterWorld);

  const buildChamferedArm = (targetPos: THREE.Vector3, zSign: 1 | -1) => {
    const start = gimbalPos.clone().add(new THREE.Vector3(side * 0.012, -0.056, zSign * 0.022));
    const upperShoulder = new THREE.Vector3(
      gimbalPos.x + side * 0.072,
      gimbalPos.y - 0.095,
      zSign * 0.175
    );
    const midSweep = new THREE.Vector3(
      THREE.MathUtils.lerp(gimbalPos.x, targetPos.x, 0.52) + side * 0.106,
      THREE.MathUtils.lerp(gimbalPos.y, targetPos.y, 0.55),
      zSign * 0.368
    );
    const preEntry = targetPos.clone().add(new THREE.Vector3(side * 0.048, 0.024, zSign * 0.026));

    const curve = new THREE.CatmullRomCurve3(
      [start, upperShoulder, midSweep, preEntry, targetPos],
      false,
      'catmullrom',
      0.42
    );

    const initNormal = new THREE.Vector3(side, 0, 0);
    const armGeo = createChamferedArmGeometry(curve, 40, initNormal);
    geometries.push(armGeo);

    const armMesh = new THREE.Mesh(armGeo, materials.structuralMetal);
    armMesh.castShadow = true;
    armMesh.receiveShadow = true;
    group.add(armMesh);

    // Precision stepped cylindrical trunnion pivot housing
    const bossProfile = [
      new THREE.Vector2(0.0, -0.026),
      new THREE.Vector2(0.024, -0.026),
      new THREE.Vector2(0.031, -0.016),
      new THREE.Vector2(0.031, 0.008),
      new THREE.Vector2(0.026, 0.012),
      new THREE.Vector2(0.026, 0.022),
      new THREE.Vector2(0.018, 0.026),
      new THREE.Vector2(0.0, 0.026),
    ];
    const bossGeo = new THREE.LatheGeometry(bossProfile, 28);
    geometries.push(bossGeo);

    const zAxis = new THREE.Vector3(0, 0, zSign).applyQuaternion(cupQuat).normalize();
    const bossQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), zAxis);

    const bossMesh = new THREE.Mesh(bossGeo, materials.structuralMetal);
    bossMesh.position.copy(targetPos);
    bossMesh.quaternion.copy(bossQuat);
    bossMesh.castShadow = true;
    group.add(bossMesh);

    // Recessed dark bearing seam ring & polished cap on trunnion
    const bearingRingGeo = new THREE.CylinderGeometry(0.0275, 0.0275, 0.006, 24);
    geometries.push(bearingRingGeo);
    const bearingRing = new THREE.Mesh(bearingRingGeo, materials.recessedDarkSurface);
    bearingRing.position.copy(targetPos).addScaledVector(zAxis, -0.018);
    bearingRing.quaternion.copy(bossQuat);
    group.add(bearingRing);

    const capGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.004, 24);
    geometries.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, materials.polishedTitaniumChamfer);
    capMesh.position.copy(targetPos).addScaledVector(zAxis, 0.025);
    capMesh.quaternion.copy(bossQuat);
    group.add(capMesh);

    return curve;
  };

  const frontCurve = buildChamferedArm(frontTarget, 1);
  const rearCurve = buildChamferedArm(rearTarget, -1);

  // Structural cross-brace strut forming an architectural triangular cutout window
  const braceStart = frontCurve.getPointAt(0.18);
  const braceEnd = rearCurve.getPointAt(0.18);
  const braceMid = new THREE.Vector3()
    .addVectors(braceStart, braceEnd)
    .multiplyScalar(0.5)
    .add(new THREE.Vector3(side * 0.006, 0.008, 0));

  const braceCurve = new THREE.CatmullRomCurve3([braceStart, braceMid, braceEnd]);
  const braceGeo = createSweptCurveGeometry(
    braceCurve,
    14,
    12,
    (_t, angle) => ({
      normalOffset: Math.cos(angle) * 0.008,
      binormalOffset: Math.sin(angle) * 0.011,
    }),
    new THREE.Vector3(side, 0, 0),
    true
  );
  geometries.push(braceGeo);

  const braceMesh = new THREE.Mesh(braceGeo, materials.structuralMetal);
  braceMesh.castShadow = true;
  group.add(braceMesh);

  return { group, geometries };
}
