import * as THREE from 'three';
import { createSweptCurveGeometry } from '../geometryUtils';
import type { OrvynMaterials } from '../materials';

export interface YokeBuildResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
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
    const armGeo = createSweptCurveGeometry(
      curve,
      40,
      16,
      (t, angle) => {
        // Taper gracefully toward the trunnion pivot
        const taper = 1 - 0.25 * t;
        const cosA = Math.cos(angle); // +1 = outer face, -1 = inner face toward cup
        const sinA = Math.sin(angle); // blade width along yoke plane

        // Machined chamfered trapezoidal blade profile (wider outward, crisp edge bevels)
        const widthFactor = cosA > 0 ? 1.0 : 0.78;
        const bevelN = Math.max(-0.011, Math.min(0.013, cosA * 0.016));
        const bevelB = Math.max(-0.028, Math.min(0.028, sinA * 0.036 * widthFactor));

        return {
          normalOffset: bevelN * taper,
          binormalOffset: bevelB * taper,
        };
      },
      initNormal,
      true
    );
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
