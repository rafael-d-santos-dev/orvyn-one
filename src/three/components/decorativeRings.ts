import * as THREE from 'three';
import {
  createSuperellipticalArcGeometry,
  createSuperellipticalTubeGeometry,
} from '../geometryUtils';
import type { OrvynMaterials } from '../materials';
import { EAR_CUP_POWER, EAR_CUP_RY, EAR_CUP_RZ } from './earCups';

export interface DecorativeRingsBuildResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
}

/**
 * Creates the stepped brushed-titanium medallion frame, recessed shadow channel,
 * and ORVYN's signature restrained crimson light-blade arc (68-deg lower-rear quadrant).
 */
export function createDecorativeRings(
  side: -1 | 1,
  materials: OrvynMaterials
): DecorativeRingsBuildResult {
  const group = new THREE.Group();
  group.name = side === -1 ? 'DecorativeRings_Left' : 'DecorativeRings_Right';
  const geometries: THREE.BufferGeometry[] = [];

  // 1. Stepped brushed titanium outer bezel ring
  const outerBezelProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.017, dx: 0.114 },
    { dr: 0.006, dx: 0.129 },
    { dr: -0.006, dx: 0.129 },
    { dr: -0.006, dx: 0.108 },
    { dr: 0.017, dx: 0.108 },
  ];
  const outerBezelGeo = createSuperellipticalTubeGeometry(
    EAR_CUP_RY * 0.902,
    EAR_CUP_RZ * 0.902,
    outerBezelProfile,
    64,
    EAR_CUP_POWER
  );
  geometries.push(outerBezelGeo);

  const outerBezel = new THREE.Mesh(outerBezelGeo, materials.brushedTitanium);
  outerBezel.castShadow = true;
  outerBezel.receiveShadow = true;
  group.add(outerBezel);

  // Diamond-cut polished chamfer lip on outer bezel edge
  const outerLipProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.004, dx: 0.128 },
    { dr: -0.002, dx: 0.1305 },
    { dr: -0.004, dx: 0.126 },
    { dr: 0.004, dx: 0.126 },
  ];
  const outerLipGeo = createSuperellipticalTubeGeometry(
    EAR_CUP_RY * 0.901,
    EAR_CUP_RZ * 0.901,
    outerLipProfile,
    60,
    EAR_CUP_POWER
  );
  geometries.push(outerLipGeo);
  const outerLip = new THREE.Mesh(outerLipGeo, materials.polishedTitaniumChamfer);
  group.add(outerLip);

  // 2. Deeply recessed dark shadow channel (360-deg architectural separation)
  const shadowChannelProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.007, dx: 0.124 },
    { dr: -0.007, dx: 0.124 },
    { dr: -0.007, dx: 0.112 },
    { dr: 0.007, dx: 0.112 },
  ];
  const shadowChannelGeo = createSuperellipticalTubeGeometry(
    EAR_CUP_RY * 0.878,
    EAR_CUP_RZ * 0.878,
    shadowChannelProfile,
    60,
    EAR_CUP_POWER
  );
  geometries.push(shadowChannelGeo);
  const shadowChannel = new THREE.Mesh(shadowChannelGeo, materials.recessedDarkSurface);
  group.add(shadowChannel);

  // 3. ORVYN Signature: Restrained crimson illuminated light-blade arc (lower-rear quadrant)
  // Symmetric in world space across left (rotY = PI) and right (rotY = 0) ear cups
  const thetaStart = side === 1 ? -0.82 * Math.PI : -0.50 * Math.PI;
  const thetaEnd = side === 1 ? -0.50 * Math.PI : -0.18 * Math.PI;

  const bladeProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.0026, dx: 0.1275 },
    { dr: -0.0026, dx: 0.1275 },
    { dr: -0.0026, dx: 0.121 },
    { dr: 0.0026, dx: 0.121 },
  ];
  const bladeGeo = createSuperellipticalArcGeometry(
    EAR_CUP_RY * 0.878,
    EAR_CUP_RZ * 0.878,
    thetaStart,
    thetaEnd,
    bladeProfile,
    24,
    EAR_CUP_POWER
  );
  geometries.push(bladeGeo);

  const bladeMesh = new THREE.Mesh(bladeGeo, materials.emissiveRedAccent);
  bladeMesh.name = 'OrvynCrimsonLightBlade';
  group.add(bladeMesh);

  // 4. Inner brushed titanium faceplate collar framing the matte graphite disc
  const innerChamferProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.005, dx: 0.129 },
    { dr: -0.004, dx: 0.134 },
    { dr: -0.005, dx: 0.122 },
    { dr: 0.005, dx: 0.122 },
  ];
  const innerChamferGeo = createSuperellipticalTubeGeometry(
    EAR_CUP_RY * 0.858,
    EAR_CUP_RZ * 0.858,
    innerChamferProfile,
    60,
    EAR_CUP_POWER
  );
  geometries.push(innerChamferGeo);

  const innerChamfer = new THREE.Mesh(innerChamferGeo, materials.polishedTitaniumChamfer);
  group.add(innerChamfer);

  // 5. Pinpoint crimson status micro-slit beside the right-cup rotary crown
  if (side === 1) {
    const slitGeo = new THREE.BoxGeometry(0.004, 0.016, 0.004);
    geometries.push(slitGeo);
    const slit = new THREE.Mesh(slitGeo, materials.emissiveRedAccent);
    slit.position.set(0.029, -0.246, -EAR_CUP_RZ * 0.855);
    slit.rotation.y = -0.34;
    group.add(slit);
  }

  return { group, geometries };
}
