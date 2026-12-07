import * as THREE from 'three';
import type { OrvynMaterials } from './materials';
import { createHeadband } from './components/headband';
import { createHingeAssembly } from './components/hinges';
import { createTitaniumYoke } from './components/titaniumYokes';
import { createEarCup, EAR_CUP_RZ } from './components/earCups';
import { createEarCushion } from './components/earCushions';
import { createDecorativeRings } from './components/decorativeRings';
import { createBrandingDetails } from './components/branding';

export interface OrvynOneModel {
  root: THREE.Group;
  dispose: () => void;
}

/**
 * Assembles the complete bilateral ORVYN ONE over-ear wireless headphone model
 * from modular procedural sub-assemblies with calibrated proportions.
 */
export function buildOrvynOneModel(materials: OrvynMaterials): OrvynOneModel {
  const root = new THREE.Group();
  root.name = 'ORVYN_ONE';
  const geometries: THREE.BufferGeometry[] = [];

  // 1. Continuous sculptural headband
  const headband = createHeadband(materials);
  root.add(headband.group);
  geometries.push(...headband.geometries);

  // 2. Bilateral Left (-1) and Right (+1) ear assemblies
  const sides: Array<-1 | 1> = [-1, 1];

  for (const side of sides) {
    const endPos = side === -1 ? headband.leftEndPos : headband.rightEndPos;

    // Hinge & telescopic slider assembly
    const hinge = createHingeAssembly(side, endPos, materials);
    root.add(hinge.group);
    geometries.push(...hinge.geometries);

    // Ergonomic ear cup center & anatomical tilt
    const cupCenterWorld = new THREE.Vector3(side * 0.675, -0.50, 0);
    // Natural inward jaw/cheek taper while preserving outward +X for right and -X for left
    const cupEuler =
      side === 1
        ? new THREE.Euler(0, -0.08, -0.13, 'YXZ')
        : new THREE.Euler(0, Math.PI + 0.08, -0.13, 'YXZ');

    // Titanium Yoke connecting hinge gimbal directly to front (+Z world) & rear (-Z world) cup trunnions
    const frontTrunnionLocal = new THREE.Vector3(0.008, 0, side * (EAR_CUP_RZ + 0.01));
    const rearTrunnionLocal = new THREE.Vector3(0.008, 0, -side * (EAR_CUP_RZ + 0.01));

    const yoke = createTitaniumYoke(
      side,
      hinge.gimbalWorldPos,
      frontTrunnionLocal,
      rearTrunnionLocal,
      cupEuler,
      cupCenterWorld,
      materials
    );
    root.add(yoke.group);
    geometries.push(...yoke.geometries);

    // Tilted ear cup assembly (Cup + Cushion + Rings + Branding)
    const earAssembly = new THREE.Group();
    earAssembly.name = side === -1 ? 'EarAssembly_Left' : 'EarAssembly_Right';
    earAssembly.position.copy(cupCenterWorld);
    earAssembly.quaternion.setFromEuler(cupEuler);

    const earCup = createEarCup(side, materials);
    const cushion = createEarCushion(side, materials);
    const rings = createDecorativeRings(side, materials);
    const branding = createBrandingDetails(side, materials);

    earAssembly.add(earCup.group);
    earAssembly.add(cushion.group);
    earAssembly.add(rings.group);
    earAssembly.add(branding.group);

    geometries.push(
      ...earCup.geometries,
      ...cushion.geometries,
      ...rings.geometries,
      ...branding.geometries
    );

    root.add(earAssembly);
  }

  return {
    root,
    dispose: () => {
      geometries.forEach((geo) => geo.dispose());
    },
  };
}
