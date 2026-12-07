import * as THREE from 'three';
import { createSuperellipticalTubeGeometry } from '../geometryUtils';
import type { OrvynMaterials } from '../materials';
import { EAR_CUP_POWER, EAR_CUP_RY, EAR_CUP_RZ } from './earCups';

export interface EarCushionBuildResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
}

export function createEarCushion(
  side: -1 | 1,
  materials: OrvynMaterials
): EarCushionBuildResult {
  const group = new THREE.Group();
  group.name = side === -1 ? 'EarCushion_Left' : 'EarCushion_Right';
  const geometries: THREE.BufferGeometry[] = [];

  const baseRy = 0.346;
  const baseRz = 0.258;

  // Counter-clockwise cross-section in (dr, dx) space for outward normals:
  // Tailored ergonomic pillow with gentle face-contact crown and inner acoustic bevel
  const cushionProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.090, dx: -0.084 },  // Outer mounting lip locked inside bayonet collar
    { dr: 0.022, dx: -0.084 },  // Backplate seat
    { dr: -0.086, dx: -0.090 }, // Inner flange tuck
    { dr: -0.098, dx: -0.132 }, // Inner acoustic cavity wall
    { dr: -0.095, dx: -0.205 }, // Inner upper wall
    { dr: -0.072, dx: -0.258 }, // Inner aperture rounded lip
    { dr: -0.028, dx: -0.282 }, // Inner plush crest
    { dr: 0.024, dx: -0.285 },  // Broad lambskin face-contact crown
    { dr: 0.070, dx: -0.270 },  // Outer shoulder bevel
    { dr: 0.100, dx: -0.230 },  // Outer plush shoulder
    { dr: 0.112, dx: -0.170 },  // Full bolster belly
    { dr: 0.106, dx: -0.114 },  // Taper into mounting collar
  ];

  const cushionGeo = createSuperellipticalTubeGeometry(
    baseRy,
    baseRz,
    cushionProfile,
    68,
    EAR_CUP_POWER
  );
  geometries.push(cushionGeo);

  const cushionMesh = new THREE.Mesh(cushionGeo, materials.softBlackLeather);
  cushionMesh.name = 'MemoryFoamLeatherCushion';
  cushionMesh.castShadow = true;
  cushionMesh.receiveShadow = true;
  group.add(cushionMesh);

  // Precision dark-anodized bayonet mounting collar uniting ear cup & cushion
  const collarProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.008, dx: -0.082 },
    { dr: -0.005, dx: -0.082 },
    { dr: -0.005, dx: -0.096 },
    { dr: 0.008, dx: -0.096 },
  ];
  const collarGeo = createSuperellipticalTubeGeometry(
    EAR_CUP_RY * 0.946,
    EAR_CUP_RZ * 0.946,
    collarProfile,
    56,
    EAR_CUP_POWER
  );
  geometries.push(collarGeo);

  const collarMesh = new THREE.Mesh(collarGeo, materials.darkGraphiteTrim);
  group.add(collarMesh);

  // Subtle recessed inner leather seam piping
  const seamProfile: Array<{ dr: number; dx: number }> = [
    { dr: 0.003, dx: -0.096 },
    { dr: -0.003, dx: -0.096 },
    { dr: -0.003, dx: -0.104 },
    { dr: 0.003, dx: -0.104 },
  ];
  const seamGeo = createSuperellipticalTubeGeometry(
    baseRy - 0.092,
    baseRz - 0.092,
    seamProfile,
    52,
    EAR_CUP_POWER
  );
  geometries.push(seamGeo);
  const seamMesh = new THREE.Mesh(seamGeo, materials.recessedDarkSurface);
  group.add(seamMesh);

  return { group, geometries };
}
