import * as THREE from 'three';
import { createSweptCurveGeometry } from '../geometryUtils';
import type { OrvynMaterials } from '../materials';

export interface HingeBuildResult {
  group: THREE.Group;
  gimbalWorldPos: THREE.Vector3;
  geometries: THREE.BufferGeometry[];
}

export function createHingeAssembly(
  side: -1 | 1,
  headbandEndPos: THREE.Vector3,
  materials: OrvynMaterials
): HingeBuildResult {
  const group = new THREE.Group();
  group.name = side === -1 ? 'HingeAssembly_Left' : 'HingeAssembly_Right';
  const geometries: THREE.BufferGeometry[] = [];

  const gimbalWorldPos = new THREE.Vector3(side * 0.726, 0.065, 0);

  // 1. Precision-chamfered brushed titanium telescopic slider blade
  const sliderCurve = new THREE.CatmullRomCurve3([
    headbandEndPos.clone().add(new THREE.Vector3(0, 0.025, 0)),
    new THREE.Vector3(
      THREE.MathUtils.lerp(headbandEndPos.x, gimbalWorldPos.x, 0.5) + side * 0.008,
      THREE.MathUtils.lerp(headbandEndPos.y, gimbalWorldPos.y, 0.5),
      0
    ),
    gimbalWorldPos.clone().add(new THREE.Vector3(0, 0.044, 0)),
  ]);

  const sliderInitNormal = new THREE.Vector3(-side, 0, 0);
  const sliderGeo = createSweptCurveGeometry(
    sliderCurve,
    22,
    16,
    (_t, angle) => {
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      // Chamfered octagonal aerospace blade profile
      const bevelX = Math.max(-0.015, Math.min(0.015, cosA * 0.021));
      const bevelZ = Math.max(-0.062, Math.min(0.062, sinA * 0.074));
      return {
        normalOffset: bevelX,
        binormalOffset: bevelZ,
      };
    },
    sliderInitNormal,
    true
  );
  geometries.push(sliderGeo);

  const sliderMesh = new THREE.Mesh(sliderGeo, materials.brushedTitanium);
  sliderMesh.name = 'TitaniumSliderBlade';
  sliderMesh.castShadow = true;
  sliderMesh.receiveShadow = true;
  group.add(sliderMesh);

  // Micro-machined slider detent tick grooves on inner face (InstancedMesh)
  const tickCount = 5;
  const tickGeo = new THREE.BoxGeometry(0.003, 0.0045, 0.036);
  geometries.push(tickGeo);
  const ticks = new THREE.InstancedMesh(tickGeo, materials.recessedDarkSurface, tickCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tickCount; i++) {
    const t = 0.24 + i * 0.11;
    const pt = sliderCurve.getPointAt(t);
    const tan = sliderCurve.getTangentAt(t);
    dummy.position.copy(pt).add(new THREE.Vector3(-side * 0.0145, 0, 0));
    dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    dummy.updateMatrix();
    ticks.setMatrixAt(i, dummy.matrix);
  }
  ticks.instanceMatrix.needsUpdate = true;
  ticks.computeBoundingSphere();
  group.add(ticks);

  // 2. Stepped CNC-machined swivel gimbal housing (LatheGeometry)
  const barrelProfile = [
    new THREE.Vector2(0.0, -0.068),
    new THREE.Vector2(0.034, -0.068),
    new THREE.Vector2(0.044, -0.056),
    new THREE.Vector2(0.044, -0.022),
    new THREE.Vector2(0.039, -0.018),
    new THREE.Vector2(0.039, 0.014),
    new THREE.Vector2(0.045, 0.018),
    new THREE.Vector2(0.045, 0.054),
    new THREE.Vector2(0.033, 0.064),
    new THREE.Vector2(0.0, 0.064),
  ];
  const barrelGeo = new THREE.LatheGeometry(barrelProfile, 32);
  geometries.push(barrelGeo);

  const barrelMesh = new THREE.Mesh(barrelGeo, materials.structuralMetal);
  barrelMesh.position.copy(gimbalWorldPos);
  barrelMesh.castShadow = true;
  barrelMesh.receiveShadow = true;
  group.add(barrelMesh);

  // Recessed dark-anodized friction ring between upper & lower gimbal halves
  const collarGeo = new THREE.CylinderGeometry(0.041, 0.041, 0.026, 32);
  geometries.push(collarGeo);
  const collarMesh = new THREE.Mesh(collarGeo, materials.recessedDarkSurface);
  collarMesh.position.copy(gimbalWorldPos);
  group.add(collarMesh);

  // Diamond-cut polished titanium bevel collars
  const bevelGeo = new THREE.TorusGeometry(0.044, 0.0028, 12, 32);
  bevelGeo.rotateX(Math.PI / 2);
  geometries.push(bevelGeo);
  for (const yOff of [-0.019, 0.016]) {
    const bevel = new THREE.Mesh(bevelGeo, materials.polishedTitaniumChamfer);
    bevel.position.copy(gimbalWorldPos).add(new THREE.Vector3(0, yOff, 0));
    group.add(bevel);
  }

  // Sculpted lower gimbal clevis bridge leading into the forked titanium yoke
  const clevisShape = new THREE.Shape();
  const cw = 0.048;
  const ch = 0.024;
  clevisShape.moveTo(-cw + 0.014, -ch);
  clevisShape.lineTo(cw - 0.014, -ch);
  clevisShape.quadraticCurveTo(cw, -ch, cw, 0);
  clevisShape.quadraticCurveTo(cw, ch, cw - 0.014, ch);
  clevisShape.lineTo(-cw + 0.014, ch);
  clevisShape.quadraticCurveTo(-cw, ch, -cw, 0);
  clevisShape.quadraticCurveTo(-cw, -ch, -cw + 0.014, -ch);

  const clevisGeo = new THREE.ExtrudeGeometry(clevisShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 3,
    curveSegments: 10,
  });
  clevisGeo.center();
  geometries.push(clevisGeo);

  const clevisMesh = new THREE.Mesh(clevisGeo, materials.structuralMetal);
  clevisMesh.position.copy(gimbalWorldPos).add(new THREE.Vector3(side * 0.014, -0.056, 0));
  clevisMesh.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  clevisMesh.castShadow = true;
  group.add(clevisMesh);

  // Dual flush micro-Torx fasteners on the inner face of the hinge housing
  const screwGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.006, 6);
  screwGeo.rotateZ(Math.PI / 2);
  geometries.push(screwGeo);
  for (const yOff of [0.036, -0.038]) {
    const screw = new THREE.Mesh(screwGeo, materials.polishedTitaniumChamfer);
    screw.position.copy(gimbalWorldPos).add(new THREE.Vector3(-side * 0.044, yOff, 0));
    group.add(screw);
  }

  return {
    group,
    gimbalWorldPos,
    geometries,
  };
}
