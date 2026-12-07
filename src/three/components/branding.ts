import * as THREE from 'three';
import { createLoftedSuperellipseGeometry } from '../geometryUtils';
import type { OrvynMaterials } from '../materials';
import { EAR_CUP_POWER, EAR_CUP_RY, EAR_CUP_RZ } from './earCups';

export interface BrandingBuildResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
}

/**
 * Creates the outer ear cup stepped monolith faceplate with subtle planar-mapped
 * laser-etched ORVYN / ONE markings and interior L/R channel indicators.
 */
export function createBrandingDetails(
  side: -1 | 1,
  materials: OrvynMaterials
): BrandingBuildResult {
  const group = new THREE.Group();
  group.name = side === -1 ? 'Branding_Left' : 'Branding_Right';
  const geometries: THREE.BufferGeometry[] = [];

  // 1. Gently sculpted continuous architectural faceplate monolith
  const faceplateStations = [
    { x: 0.124, scale: 0.854 },
    { x: 0.135, scale: 0.824 },
    { x: 0.141, scale: 0.72 },
    { x: 0.146, scale: 0.52 },
    { x: 0.149, scale: 0.28 },
    { x: 0.1505, scale: 0.04 },
  ];

  const faceplateGeo = createLoftedSuperellipseGeometry(
    faceplateStations,
    EAR_CUP_RY,
    EAR_CUP_RZ,
    60,
    EAR_CUP_POWER,
    false,
    true
  );

  // Planar UVs in local (Z, Y) so ORVYN reads upright & left-to-right on both cups
  const posAttr = faceplateGeo.attributes.position;
  const uvAttr = faceplateGeo.attributes.uv;
  const uvSpan = 0.64;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const u = THREE.MathUtils.clamp(0.5 - z / uvSpan, 0, 1);
    const v = THREE.MathUtils.clamp(0.5 + y / uvSpan, 0, 1);
    uvAttr.setXY(i, u, v);
  }
  uvAttr.needsUpdate = true;
  geometries.push(faceplateGeo);

  const faceplateMesh = new THREE.Mesh(faceplateGeo, materials.brandingFaceplate);
  faceplateMesh.name = 'OrvynBrandedFaceplate';
  faceplateMesh.castShadow = true;
  faceplateMesh.receiveShadow = true;
  group.add(faceplateMesh);

  const faceplateEtchMesh = new THREE.Mesh(faceplateGeo, materials.brandingEtch);
  faceplateEtchMesh.name = 'OrvynBrandedEtch';
  group.add(faceplateEtchMesh);

  // 2. Subtle L / R acoustic mesh interior channel marking
  const markerGeo = new THREE.PlaneGeometry(0.15, 0.15);
  markerGeo.rotateY(-Math.PI / 2);
  geometries.push(markerGeo);

  const markerMat =
    side === -1 ? materials.leftChannelMarker : materials.rightChannelMarker;
  const markerMesh = new THREE.Mesh(markerGeo, markerMat);
  markerMesh.position.set(-0.072, -0.02, 0);
  markerMesh.rotation.y = -0.11;
  group.add(markerMesh);

  return { group, geometries };
}
