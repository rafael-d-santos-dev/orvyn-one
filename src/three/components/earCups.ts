import * as THREE from 'three';
import {
  createLoftedSuperellipseGeometry,
  createSuperellipticalTubeGeometry,
} from '../geometryUtils';
import type { OrvynMaterials } from '../materials';

export interface EarCupBuildResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
}

export const EAR_CUP_RY = 0.468;
export const EAR_CUP_RZ = 0.376;
export const EAR_CUP_POWER = 2.35;

/**
 * Builds the multi-layered flagship ear cup assembly in local cup space (+X outward).
 * Features a recessed panel seam, deep acoustic driver cavity, milled decompression
 * louver port, precision trunnion pockets, and (on right cup) knurled control crown & USB-C port.
 */
export function createEarCup(
  side: -1 | 1,
  materials: OrvynMaterials
): EarCupBuildResult {
  const group = new THREE.Group();
  group.name = side === -1 ? 'EarCup_Left' : 'EarCup_Right';
  const geometries: THREE.BufferGeometry[] = [];

  // 1. Primary matte graphite monocoque chassis (with crisp mid-chassis step & chamfer)
  const shellStations = [
    { x: -0.092, scale: 0.885 }, // Cushion bayonet lip
    { x: -0.084, scale: 0.952 }, // Cushion mounting shoulder
    { x: -0.056, scale: 0.986 }, // Lower barrel before seam
    { x: -0.048, scale: 0.978 }, // Subtle panel seam step
    { x: -0.040, scale: 0.996 }, // Main outer monocoque skirt
    { x: 0.008, scale: 1.012 },  // Maximum sculptural belly
    { x: 0.058, scale: 0.992 },  // Upper shoulder transition
    { x: 0.092, scale: 0.952 },  // Outer chamfer bevel
    { x: 0.112, scale: 0.916 },  // Titanium bezel seat
    { x: 0.116, scale: 0.878 },  // Recessed shadow pocket floor
  ];

  const shellGeo = createLoftedSuperellipseGeometry(
    shellStations,
    EAR_CUP_RY,
    EAR_CUP_RZ,
    64,
    EAR_CUP_POWER,
    false,
    true
  );
  geometries.push(shellGeo);

  const shellMesh = new THREE.Mesh(shellGeo, materials.matteGraphite);
  shellMesh.name = 'EarCupChassis';
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  group.add(shellMesh);

  // Recessed dark shadow-gap panel seam ring around mid-chassis
  const seamProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.005, dx: -0.043 },
    { dr: -0.006, dx: -0.043 },
    { dr: -0.006, dx: -0.052 },
    { dr: 0.005, dx: -0.052 },
  ];
  const seamGeo = createSuperellipticalTubeGeometry(
    EAR_CUP_RY * 0.982,
    EAR_CUP_RZ * 0.982,
    seamProfile,
    56,
    EAR_CUP_POWER
  );
  geometries.push(seamGeo);
  const seamMesh = new THREE.Mesh(seamGeo, materials.recessedDarkSurface);
  group.add(seamMesh);

  // 2. Layered inner acoustic driver cavity & recessed baffle
  const baffleSkirtStations = [
    { x: -0.094, scale: 0.865 },
    { x: -0.100, scale: 0.725 },
    { x: -0.062, scale: 0.615 },
  ];
  const baffleSkirtGeo = createLoftedSuperellipseGeometry(
    baffleSkirtStations,
    EAR_CUP_RY,
    EAR_CUP_RZ,
    48,
    EAR_CUP_POWER,
    false,
    false
  );
  geometries.push(baffleSkirtGeo);
  const baffleSkirtMesh = new THREE.Mesh(baffleSkirtGeo, materials.darkGraphiteTrim);
  group.add(baffleSkirtMesh);

  // Inner acoustic phase ring framing the woven driver mesh
  const phaseRingProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.014, dx: -0.062 },
    { dr: -0.006, dx: -0.056 },
    { dr: -0.008, dx: -0.070 },
    { dr: 0.014, dx: -0.072 },
  ];
  const phaseRingGeo = createSuperellipticalTubeGeometry(
    EAR_CUP_RY * 0.625,
    EAR_CUP_RZ * 0.625,
    phaseRingProfile,
    48,
    EAR_CUP_POWER
  );
  geometries.push(phaseRingGeo);
  const phaseRingMesh = new THREE.Mesh(phaseRingGeo, materials.recessedDarkSurface);
  phaseRingMesh.rotation.y = -0.11;
  group.add(phaseRingMesh);

  // Recessed woven acoustic mesh plate tilted ergonomically (~7 deg)
  const meshGeo = createLoftedSuperellipseGeometry(
    [
      { x: -0.068, scale: 0.635 },
      { x: -0.060, scale: 0.615 },
    ],
    EAR_CUP_RY,
    EAR_CUP_RZ,
    48,
    EAR_CUP_POWER,
    true,
    false
  );
  // Isotropic planar UVs in local (Z, Y) so radial depth gradient, driver rings, and hex weave map cleanly
  const meshPosAttr = meshGeo.attributes.position;
  const meshUvAttr = meshGeo.attributes.uv;
  const meshUvSpan = EAR_CUP_RY * 1.3;
  for (let i = 0; i < meshPosAttr.count; i++) {
    const y = meshPosAttr.getY(i);
    const z = meshPosAttr.getZ(i);
    const u = THREE.MathUtils.clamp(0.5 + z / meshUvSpan, 0, 1);
    const v = THREE.MathUtils.clamp(0.5 + y / meshUvSpan, 0, 1);
    meshUvAttr.setXY(i, u, v);
  }
  meshUvAttr.needsUpdate = true;
  geometries.push(meshGeo);

  const acousticPlate = new THREE.Mesh(meshGeo, materials.acousticMesh);
  acousticPlate.rotation.y = -0.11;
  acousticPlate.receiveShadow = true;
  group.add(acousticPlate);

  // 3. Milled trunnion mounting pockets at front & rear perimeter
  const pocketGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.022, 28);
  pocketGeo.rotateX(Math.PI / 2);
  geometries.push(pocketGeo);

  const pocketLipGeo = new THREE.TorusGeometry(0.038, 0.0028, 10, 28);
  geometries.push(pocketLipGeo);

  for (const zSign of [1, -1]) {
    const pocket = new THREE.Mesh(pocketGeo, materials.recessedDarkSurface);
    pocket.position.set(0.008, 0, zSign * (EAR_CUP_RZ + 0.004));
    group.add(pocket);

    const lip = new THREE.Mesh(pocketLipGeo, materials.brushedTitanium);
    lip.position.set(0.008, 0, zSign * (EAR_CUP_RZ + 0.014));
    group.add(lip);
  }

  // 4. Milled acoustic decompression vent pocket with brushed titanium micro-louvers (both cups)
  const ventZSign = side === 1 ? -1 : 1;
  const ventGroup = new THREE.Group();
  ventGroup.position.set(0.044, 0.145, ventZSign * EAR_CUP_RZ * 0.875);
  ventGroup.rotation.y = side === 1 ? -0.44 : 0.44;
  ventGroup.rotation.z = -0.08;

  const ventPocketGeo = new THREE.BoxGeometry(0.014, 0.096, 0.024);
  geometries.push(ventPocketGeo);
  const ventPocket = new THREE.Mesh(ventPocketGeo, materials.recessedDarkSurface);
  ventGroup.add(ventPocket);

  // 4 angled brushed-titanium micro-louver blades inside the vent pocket
  const finGeo = new THREE.BoxGeometry(0.011, 0.0032, 0.019);
  geometries.push(finGeo);
  const fins = new THREE.InstancedMesh(finGeo, materials.brushedTitanium, 4);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 4; i++) {
    dummy.position.set(0.004, -0.027 + i * 0.018, 0);
    dummy.rotation.set(0, 0, -0.25);
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.instanceMatrix.needsUpdate = true;
  fins.computeBoundingSphere();
  ventGroup.add(fins);
  group.add(ventGroup);

  // 5. Right-ear precision hardware controls: knurled rotary crown, ANC bar, & USB-C port
  if (side === 1) {
    // 5a. Knurled Rotary Control Crown
    const crownAssembly = new THREE.Group();
    crownAssembly.position.set(0.018, -0.305, -EAR_CUP_RZ * 0.72);
    crownAssembly.rotation.set(-Math.PI * 0.36, 0, 0);

    const crownCollarGeo = new THREE.CylinderGeometry(0.042, 0.045, 0.01, 28);
    geometries.push(crownCollarGeo);
    const crownCollar = new THREE.Mesh(crownCollarGeo, materials.recessedDarkSurface);
    crownCollar.position.y = -0.009;
    crownAssembly.add(crownCollar);

    const crownProfile = [
      new THREE.Vector2(0.0, -0.012),
      new THREE.Vector2(0.032, -0.012),
      new THREE.Vector2(0.036, -0.005),
      new THREE.Vector2(0.036, 0.015),
      new THREE.Vector2(0.029, 0.021),
      new THREE.Vector2(0.0, 0.021),
    ];
    const crownGeo = new THREE.LatheGeometry(crownProfile, 32);
    geometries.push(crownGeo);
    const crownBody = new THREE.Mesh(crownGeo, materials.brushedTitanium);
    crownBody.castShadow = true;
    crownAssembly.add(crownBody);

    const crownCapGeo = new THREE.TorusGeometry(0.029, 0.002, 10, 28);
    crownCapGeo.rotateX(Math.PI / 2);
    geometries.push(crownCapGeo);
    const crownCap = new THREE.Mesh(crownCapGeo, materials.polishedTitaniumChamfer);
    crownCap.position.y = 0.02;
    crownAssembly.add(crownCap);

    // 18 radial knurl ridges around the rotary crown
    const knurlCount = 18;
    const knurlGeo = new THREE.BoxGeometry(0.003, 0.017, 0.003);
    geometries.push(knurlGeo);
    const knurls = new THREE.InstancedMesh(
      knurlGeo,
      materials.polishedTitaniumChamfer,
      knurlCount
    );
    for (let i = 0; i < knurlCount; i++) {
      const ang = (i / knurlCount) * Math.PI * 2;
      dummy.position.set(Math.cos(ang) * 0.0362, 0.005, Math.sin(ang) * 0.0362);
      dummy.rotation.set(0, -ang, 0);
      dummy.updateMatrix();
      knurls.setMatrixAt(i, dummy.matrix);
    }
    knurls.instanceMatrix.needsUpdate = true;
    knurls.computeBoundingSphere();
    crownAssembly.add(knurls);
    group.add(crownAssembly);

    // 5b. Flush Tactile ANC / Power Key
    const keyGroup = new THREE.Group();
    keyGroup.position.set(0.014, -0.185, -EAR_CUP_RZ * 0.895);
    keyGroup.rotation.y = -0.34;

    const keyBezelGeo = new THREE.BoxGeometry(0.012, 0.058, 0.024);
    geometries.push(keyBezelGeo);
    const keyBezel = new THREE.Mesh(keyBezelGeo, materials.recessedDarkSurface);
    keyGroup.add(keyBezel);

    const keyButtonGeo = new THREE.BoxGeometry(0.014, 0.048, 0.016);
    geometries.push(keyButtonGeo);
    const keyButton = new THREE.Mesh(keyButtonGeo, materials.brushedTitanium);
    keyButton.position.x = 0.004;
    keyGroup.add(keyButton);
    group.add(keyGroup);

    // 5c. Precision USB-C Charging Port Assembly at bottom edge
    const usbcGroup = new THREE.Group();
    usbcGroup.position.set(-0.006, -EAR_CUP_RY * 0.992, -0.025);

    const usbcShape = new THREE.Shape();
    const uw = 0.024;
    const uh = 0.0075;
    const ur = 0.0065;
    usbcShape.moveTo(-uw + ur, -uh);
    usbcShape.lineTo(uw - ur, -uh);
    usbcShape.quadraticCurveTo(uw, -uh, uw, 0);
    usbcShape.quadraticCurveTo(uw, uh, uw - ur, uh);
    usbcShape.lineTo(-uw + ur, uh);
    usbcShape.quadraticCurveTo(-uw, uh, -uw, 0);
    usbcShape.quadraticCurveTo(-uw, -uh, -uw + ur, -uh);

    const usbcBezelGeo = new THREE.ExtrudeGeometry(usbcShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 10,
    });
    usbcBezelGeo.center();
    usbcBezelGeo.rotateX(Math.PI / 2);
    usbcBezelGeo.rotateY(Math.PI / 2);
    geometries.push(usbcBezelGeo);

    const usbcBezel = new THREE.Mesh(usbcBezelGeo, materials.brushedTitanium);
    usbcGroup.add(usbcBezel);

    const usbcHoleGeo = new THREE.BoxGeometry(0.01, 0.008, 0.036);
    geometries.push(usbcHoleGeo);
    const usbcHole = new THREE.Mesh(usbcHoleGeo, materials.recessedDarkSurface);
    usbcHole.position.y = -0.002;
    usbcGroup.add(usbcHole);

    const usbcTongueGeo = new THREE.BoxGeometry(0.003, 0.006, 0.026);
    geometries.push(usbcTongueGeo);
    const usbcTongue = new THREE.Mesh(usbcTongueGeo, materials.polishedTitaniumChamfer);
    usbcTongue.position.y = -0.002;
    usbcGroup.add(usbcTongue);

    group.add(usbcGroup);
  }

  return { group, geometries };
}
