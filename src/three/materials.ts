import * as THREE from 'three';
import {
  ORVYN_FINISH_MAP,
  type FinishMaterialTarget,
  type OrvynFinishId,
} from './finishes';
import {
  createProceduralTextures,
  disposeProceduralTextures,
  type ProceduralTextureSet,
} from './textures';

export interface OrvynMaterials {
  textures: ProceduralTextureSet;
  matteGraphite: THREE.MeshPhysicalMaterial;
  recessedDarkSurface: THREE.MeshPhysicalMaterial;
  darkGraphiteTrim: THREE.MeshPhysicalMaterial;
  structuralMetal: THREE.MeshPhysicalMaterial;
  brushedTitanium: THREE.MeshPhysicalMaterial;
  polishedTitaniumChamfer: THREE.MeshPhysicalMaterial;
  softBlackLeather: THREE.MeshPhysicalMaterial;
  acousticMesh: THREE.MeshStandardMaterial;
  emissiveRedAccent: THREE.MeshStandardMaterial;
  brandingFaceplate: THREE.MeshPhysicalMaterial;
  brandingEtch: THREE.MeshStandardMaterial;
  leftChannelMarker: THREE.MeshStandardMaterial;
  rightChannelMarker: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
}

export function createOrvynMaterials(
  maxAnisotropy: number,
  initialFinish: OrvynFinishId = 'graphite'
): OrvynMaterials {
  const textures = createProceduralTextures(maxAnisotropy);
  const preset = ORVYN_FINISH_MAP[initialFinish].materials;

  // Exterior monocoque shell (headband outer arch & earcup chassis)
  const matteGraphite = new THREE.MeshPhysicalMaterial({
    color: preset.exteriorColor.clone(),
    metalness: preset.exteriorMetalness,
    roughness: preset.exteriorRoughness,
    bumpMap: textures.graphiteBump,
    bumpScale: 0.0014,
    clearcoat: preset.exteriorClearcoat,
    clearcoatRoughness: preset.exteriorClearcoatRoughness,
    envMapIntensity: preset.exteriorEnvIntensity,
  });

  // Recessed shadow-gap dark anodized metal (panel seams, vent cavities, bearing collars)
  const recessedDarkSurface = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0b0c10'),
    metalness: 0.42,
    roughness: 0.54,
    envMapIntensity: 0.75,
  });

  // Structural interior trim & mounting bayonet collars
  const darkGraphiteTrim = new THREE.MeshPhysicalMaterial({
    color: preset.trimColor.clone(),
    metalness: preset.trimMetalness,
    roughness: preset.trimRoughness,
    clearcoat: 0.1,
    clearcoatRoughness: 0.42,
    envMapIntensity: 1.0,
  });

  // Structural chassis elements (yokes, gimbal housings, temple sleeves, headband rail)
  const structuralMetal = new THREE.MeshPhysicalMaterial({
    color: preset.structuralColor.clone(),
    metalness: preset.structuralMetalness,
    roughness: preset.structuralRoughness,
    roughnessMap: textures.titaniumRoughness,
    bumpMap: textures.titaniumBump,
    bumpScale: 0.0018,
    anisotropy: 0.72,
    anisotropyRotation: Math.PI / 2,
    envMapIntensity: preset.structuralEnvIntensity,
  });

  // Precision mechanical & bezel titanium details (slider blades, bezels, crown, louvers)
  const brushedTitanium = new THREE.MeshPhysicalMaterial({
    color: preset.titaniumColor.clone(),
    metalness: preset.titaniumMetalness,
    roughness: preset.titaniumRoughness,
    roughnessMap: textures.titaniumRoughness,
    bumpMap: textures.titaniumBump,
    bumpScale: 0.002,
    anisotropy: 0.88,
    anisotropyRotation: Math.PI / 2,
    envMapIntensity: preset.titaniumEnvIntensity,
  });

  // High-precision diamond-cut polished titanium bevel edges & fasteners
  const polishedTitaniumChamfer = new THREE.MeshPhysicalMaterial({
    color: preset.chamferColor.clone(),
    metalness: 0.97,
    roughness: preset.chamferRoughness,
    envMapIntensity: 1.5,
  });

  // Supple lambskin leather for headband & ear cushions (preserved across finishes)
  const softBlackLeather = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0d0e12'),
    metalness: 0.0,
    roughness: 0.74,
    roughnessMap: textures.leatherRoughness,
    bumpMap: textures.leatherBump,
    bumpScale: 0.0032,
    sheen: 0.54,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color('#2a2f3a'),
    envMapIntensity: 0.72,
  });

  // Dark woven acoustic fabric over recessed driver baffle (preserved across finishes)
  const acousticMesh = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: textures.acousticColor,
    bumpMap: textures.acousticBump,
    bumpScale: 0.0078,
    metalness: 0.08,
    roughness: 0.78,
    envMapIntensity: 1.15,
  });

  // Restrained crimson illuminated optical blade (subdued flagship indicator)
  const emissiveRedAccent = new THREE.MeshStandardMaterial({
    color: preset.emissiveBaseColor.clone(),
    emissive: preset.emissiveColor.clone(),
    emissiveIntensity: preset.emissiveIntensity,
    metalness: 0.08,
    roughness: 0.28,
    toneMapped: true,
  });

  // Outer medallion faceplate tinted smoothly per finish
  const brandingFaceplate = new THREE.MeshPhysicalMaterial({
    color: preset.faceplateColor.clone(),
    map: textures.brandingColor,
    roughnessMap: textures.brandingRoughness,
    bumpMap: textures.brandingBump,
    bumpScale: 0.0024,
    metalness: preset.faceplateMetalness,
    roughness: preset.faceplateRoughness,
    clearcoat: preset.faceplateClearcoat,
    clearcoatRoughness: 0.42,
    envMapIntensity: preset.faceplateEnvIntensity,
  });

  // Laser-etched ORVYN / ONE wordmark layer (smoothly contrasts each finish)
  const brandingEtch = new THREE.MeshStandardMaterial({
    color: preset.etchColor.clone(),
    map: textures.brandingEtch,
    transparent: true,
    opacity: preset.etchOpacity,
    roughness: 0.36,
    metalness: 0.45,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const leftChannelMarker = new THREE.MeshStandardMaterial({
    map: textures.leftMarker,
    transparent: true,
    roughness: 0.72,
    metalness: 0.18,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const rightChannelMarker = new THREE.MeshStandardMaterial({
    map: textures.rightMarker,
    transparent: true,
    roughness: 0.72,
    metalness: 0.18,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });

  return {
    textures,
    matteGraphite,
    recessedDarkSurface,
    darkGraphiteTrim,
    structuralMetal,
    brushedTitanium,
    polishedTitaniumChamfer,
    softBlackLeather,
    acousticMesh,
    emissiveRedAccent,
    brandingFaceplate,
    brandingEtch,
    leftChannelMarker,
    rightChannelMarker,
    contactShadow,
  };
}

function colorDistSq(a: THREE.Color, b: THREE.Color): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

/**
 * Smoothly interpolates shared PBR materials toward a finish preset without
 * allocating per-frame objects or disposing/rebuilding geometries or textures.
 * Returns true while any material property is still settling.
 */
export function dampFinishMaterials(
  materials: OrvynMaterials,
  target: FinishMaterialTarget,
  lambda: number,
  delta: number
): boolean {
  const alpha = 1 - Math.exp(-lambda * delta);

  materials.matteGraphite.color.lerp(target.exteriorColor, alpha);
  materials.matteGraphite.metalness = THREE.MathUtils.damp(
    materials.matteGraphite.metalness,
    target.exteriorMetalness,
    lambda,
    delta
  );
  materials.matteGraphite.roughness = THREE.MathUtils.damp(
    materials.matteGraphite.roughness,
    target.exteriorRoughness,
    lambda,
    delta
  );
  materials.matteGraphite.clearcoat = THREE.MathUtils.damp(
    materials.matteGraphite.clearcoat,
    target.exteriorClearcoat,
    lambda,
    delta
  );
  materials.matteGraphite.clearcoatRoughness = THREE.MathUtils.damp(
    materials.matteGraphite.clearcoatRoughness,
    target.exteriorClearcoatRoughness,
    lambda,
    delta
  );
  materials.matteGraphite.envMapIntensity = THREE.MathUtils.damp(
    materials.matteGraphite.envMapIntensity,
    target.exteriorEnvIntensity,
    lambda,
    delta
  );

  materials.brandingFaceplate.color.lerp(target.faceplateColor, alpha);
  materials.brandingFaceplate.metalness = THREE.MathUtils.damp(
    materials.brandingFaceplate.metalness,
    target.faceplateMetalness,
    lambda,
    delta
  );
  materials.brandingFaceplate.roughness = THREE.MathUtils.damp(
    materials.brandingFaceplate.roughness,
    target.faceplateRoughness,
    lambda,
    delta
  );
  materials.brandingFaceplate.clearcoat = THREE.MathUtils.damp(
    materials.brandingFaceplate.clearcoat,
    target.faceplateClearcoat,
    lambda,
    delta
  );
  materials.brandingFaceplate.envMapIntensity = THREE.MathUtils.damp(
    materials.brandingFaceplate.envMapIntensity,
    target.faceplateEnvIntensity,
    lambda,
    delta
  );

  materials.brandingEtch.color.lerp(target.etchColor, alpha);
  materials.brandingEtch.opacity = THREE.MathUtils.damp(
    materials.brandingEtch.opacity,
    target.etchOpacity,
    lambda,
    delta
  );

  materials.structuralMetal.color.lerp(target.structuralColor, alpha);
  materials.structuralMetal.metalness = THREE.MathUtils.damp(
    materials.structuralMetal.metalness,
    target.structuralMetalness,
    lambda,
    delta
  );
  materials.structuralMetal.roughness = THREE.MathUtils.damp(
    materials.structuralMetal.roughness,
    target.structuralRoughness,
    lambda,
    delta
  );
  materials.structuralMetal.envMapIntensity = THREE.MathUtils.damp(
    materials.structuralMetal.envMapIntensity,
    target.structuralEnvIntensity,
    lambda,
    delta
  );

  materials.brushedTitanium.color.lerp(target.titaniumColor, alpha);
  materials.brushedTitanium.metalness = THREE.MathUtils.damp(
    materials.brushedTitanium.metalness,
    target.titaniumMetalness,
    lambda,
    delta
  );
  materials.brushedTitanium.roughness = THREE.MathUtils.damp(
    materials.brushedTitanium.roughness,
    target.titaniumRoughness,
    lambda,
    delta
  );
  materials.brushedTitanium.envMapIntensity = THREE.MathUtils.damp(
    materials.brushedTitanium.envMapIntensity,
    target.titaniumEnvIntensity,
    lambda,
    delta
  );

  materials.polishedTitaniumChamfer.color.lerp(target.chamferColor, alpha);
  materials.polishedTitaniumChamfer.roughness = THREE.MathUtils.damp(
    materials.polishedTitaniumChamfer.roughness,
    target.chamferRoughness,
    lambda,
    delta
  );

  materials.darkGraphiteTrim.color.lerp(target.trimColor, alpha);
  materials.darkGraphiteTrim.metalness = THREE.MathUtils.damp(
    materials.darkGraphiteTrim.metalness,
    target.trimMetalness,
    lambda,
    delta
  );
  materials.darkGraphiteTrim.roughness = THREE.MathUtils.damp(
    materials.darkGraphiteTrim.roughness,
    target.trimRoughness,
    lambda,
    delta
  );

  materials.emissiveRedAccent.color.lerp(target.emissiveBaseColor, alpha);
  materials.emissiveRedAccent.emissive.lerp(target.emissiveColor, alpha);
  materials.emissiveRedAccent.emissiveIntensity = THREE.MathUtils.damp(
    materials.emissiveRedAccent.emissiveIntensity,
    target.emissiveIntensity,
    lambda,
    delta
  );

  const settled =
    colorDistSq(materials.matteGraphite.color, target.exteriorColor) < 1e-5 &&
    colorDistSq(materials.brandingFaceplate.color, target.faceplateColor) < 1e-5 &&
    colorDistSq(materials.structuralMetal.color, target.structuralColor) < 1e-5 &&
    colorDistSq(materials.brushedTitanium.color, target.titaniumColor) < 1e-5 &&
    Math.abs(materials.matteGraphite.metalness - target.exteriorMetalness) < 0.002 &&
    Math.abs(materials.structuralMetal.metalness - target.structuralMetalness) < 0.002;

  return !settled;
}

export function applyFinishImmediate(
  materials: OrvynMaterials,
  target: FinishMaterialTarget
): void {
  materials.matteGraphite.color.copy(target.exteriorColor);
  materials.matteGraphite.metalness = target.exteriorMetalness;
  materials.matteGraphite.roughness = target.exteriorRoughness;
  materials.matteGraphite.clearcoat = target.exteriorClearcoat;
  materials.matteGraphite.clearcoatRoughness = target.exteriorClearcoatRoughness;
  materials.matteGraphite.envMapIntensity = target.exteriorEnvIntensity;

  materials.brandingFaceplate.color.copy(target.faceplateColor);
  materials.brandingFaceplate.metalness = target.faceplateMetalness;
  materials.brandingFaceplate.roughness = target.faceplateRoughness;
  materials.brandingFaceplate.clearcoat = target.faceplateClearcoat;
  materials.brandingFaceplate.envMapIntensity = target.faceplateEnvIntensity;

  materials.brandingEtch.color.copy(target.etchColor);
  materials.brandingEtch.opacity = target.etchOpacity;

  materials.structuralMetal.color.copy(target.structuralColor);
  materials.structuralMetal.metalness = target.structuralMetalness;
  materials.structuralMetal.roughness = target.structuralRoughness;
  materials.structuralMetal.envMapIntensity = target.structuralEnvIntensity;

  materials.brushedTitanium.color.copy(target.titaniumColor);
  materials.brushedTitanium.metalness = target.titaniumMetalness;
  materials.brushedTitanium.roughness = target.titaniumRoughness;
  materials.brushedTitanium.envMapIntensity = target.titaniumEnvIntensity;

  materials.polishedTitaniumChamfer.color.copy(target.chamferColor);
  materials.polishedTitaniumChamfer.roughness = target.chamferRoughness;

  materials.darkGraphiteTrim.color.copy(target.trimColor);
  materials.darkGraphiteTrim.metalness = target.trimMetalness;
  materials.darkGraphiteTrim.roughness = target.trimRoughness;

  materials.emissiveRedAccent.color.copy(target.emissiveBaseColor);
  materials.emissiveRedAccent.emissive.copy(target.emissiveColor);
  materials.emissiveRedAccent.emissiveIntensity = target.emissiveIntensity;
}

export function disposeOrvynMaterials(materials: OrvynMaterials): void {
  disposeProceduralTextures(materials.textures);
  materials.matteGraphite.dispose();
  materials.recessedDarkSurface.dispose();
  materials.darkGraphiteTrim.dispose();
  materials.structuralMetal.dispose();
  materials.brushedTitanium.dispose();
  materials.polishedTitaniumChamfer.dispose();
  materials.softBlackLeather.dispose();
  materials.acousticMesh.dispose();
  materials.emissiveRedAccent.dispose();
  materials.brandingFaceplate.dispose();
  materials.brandingEtch.dispose();
  materials.leftChannelMarker.dispose();
  materials.rightChannelMarker.dispose();
  materials.contactShadow.dispose();
}
