import * as THREE from 'three';

export type OrvynFinishId = 'graphite' | 'titanium' | 'crimson';

export interface FinishMaterialTarget {
  exteriorColor: THREE.Color;
  exteriorMetalness: number;
  exteriorRoughness: number;
  exteriorClearcoat: number;
  exteriorClearcoatRoughness: number;
  exteriorEnvIntensity: number;

  faceplateColor: THREE.Color;
  faceplateMetalness: number;
  faceplateRoughness: number;
  faceplateClearcoat: number;
  faceplateEnvIntensity: number;

  etchColor: THREE.Color;
  etchOpacity: number;

  structuralColor: THREE.Color;
  structuralMetalness: number;
  structuralRoughness: number;
  structuralEnvIntensity: number;

  titaniumColor: THREE.Color;
  titaniumMetalness: number;
  titaniumRoughness: number;
  titaniumEnvIntensity: number;

  chamferColor: THREE.Color;
  chamferRoughness: number;

  trimColor: THREE.Color;
  trimMetalness: number;
  trimRoughness: number;

  emissiveColor: THREE.Color;
  emissiveBaseColor: THREE.Color;
  emissiveIntensity: number;
}

export interface OrvynFinishSpec {
  id: OrvynFinishId;
  indexLabel: string;
  name: string;
  editorialTitle: string;
  swatchGradient: string;
  /** Complementary presentation angle in radians around target */
  cameraAzimuth: number;
  cameraPolar: number;
  materials: FinishMaterialTarget;
}

export const ORVYN_FINISHES: OrvynFinishSpec[] = [
  {
    id: 'graphite',
    indexLabel: '01',
    name: 'Graphite',
    editorialTitle: '01 — GRAPHITE',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #323640 0%, #1b1d23 58%, #101115 100%)',
    cameraAzimuth: 0.62,
    cameraPolar: 1.41,
    materials: {
      exteriorColor: new THREE.Color('#1a1c21'),
      exteriorMetalness: 0.18,
      exteriorRoughness: 0.66,
      exteriorClearcoat: 0.04,
      exteriorClearcoatRoughness: 0.65,
      exteriorEnvIntensity: 0.9,

      faceplateColor: new THREE.Color('#1c1e24'),
      faceplateMetalness: 0.38,
      faceplateRoughness: 0.48,
      faceplateClearcoat: 0.08,
      faceplateEnvIntensity: 1.05,

      etchColor: new THREE.Color('#aeb4c2'),
      etchOpacity: 0.72,

      structuralColor: new THREE.Color('#7c828d'),
      structuralMetalness: 0.92,
      structuralRoughness: 0.25,
      structuralEnvIntensity: 1.35,

      titaniumColor: new THREE.Color('#868c96'),
      titaniumMetalness: 0.93,
      titaniumRoughness: 0.24,
      titaniumEnvIntensity: 1.38,

      chamferColor: new THREE.Color('#a4abb7'),
      chamferRoughness: 0.11,

      trimColor: new THREE.Color('#111318'),
      trimMetalness: 0.34,
      trimRoughness: 0.44,

      emissiveBaseColor: new THREE.Color('#6b0811'),
      emissiveColor: new THREE.Color('#d91624'),
      emissiveIntensity: 0.95,
    },
  },
  {
    id: 'titanium',
    indexLabel: '02',
    name: 'Titanium',
    editorialTitle: '02 — TITANIUM',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #e4e8ef 0%, #a8afb9 58%, #6d737e 100%)',
    cameraAzimuth: -0.68,
    cameraPolar: 1.33,
    materials: {
      exteriorColor: new THREE.Color('#b6bcc6'),
      exteriorMetalness: 0.90,
      exteriorRoughness: 0.27,
      exteriorClearcoat: 0.06,
      exteriorClearcoatRoughness: 0.35,
      exteriorEnvIntensity: 1.32,

      faceplateColor: new THREE.Color('#c0c6d0'),
      faceplateMetalness: 0.92,
      faceplateRoughness: 0.23,
      faceplateClearcoat: 0.06,
      faceplateEnvIntensity: 1.38,

      etchColor: new THREE.Color('#2c3038'),
      etchOpacity: 0.76,

      structuralColor: new THREE.Color('#23262e'),
      structuralMetalness: 0.46,
      structuralRoughness: 0.46,
      structuralEnvIntensity: 0.95,

      titaniumColor: new THREE.Color('#c6ccd6'),
      titaniumMetalness: 0.94,
      titaniumRoughness: 0.21,
      titaniumEnvIntensity: 1.42,

      chamferColor: new THREE.Color('#d4dae3'),
      chamferRoughness: 0.1,

      trimColor: new THREE.Color('#16181e'),
      trimMetalness: 0.38,
      trimRoughness: 0.44,

      emissiveBaseColor: new THREE.Color('#6b0811'),
      emissiveColor: new THREE.Color('#d91624'),
      emissiveIntensity: 0.95,
    },
  },
  {
    id: 'crimson',
    indexLabel: '03',
    name: 'Crimson',
    editorialTitle: '03 — CRIMSON',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #9b1c29 0%, #5e0f18 58%, #32070c 100%)',
    cameraAzimuth: 2.18,
    cameraPolar: 1.35,
    materials: {
      exteriorColor: new THREE.Color('#5c0f17'),
      exteriorMetalness: 0.46,
      exteriorRoughness: 0.41,
      exteriorClearcoat: 0.16,
      exteriorClearcoatRoughness: 0.34,
      exteriorEnvIntensity: 1.08,

      faceplateColor: new THREE.Color('#68121b'),
      faceplateMetalness: 0.48,
      faceplateRoughness: 0.36,
      faceplateClearcoat: 0.18,
      faceplateEnvIntensity: 1.12,

      etchColor: new THREE.Color('#d6dae2'),
      etchOpacity: 0.78,

      structuralColor: new THREE.Color('#1a1c22'),
      structuralMetalness: 0.42,
      structuralRoughness: 0.48,
      structuralEnvIntensity: 0.92,

      titaniumColor: new THREE.Color('#848a94'),
      titaniumMetalness: 0.92,
      titaniumRoughness: 0.25,
      titaniumEnvIntensity: 1.35,

      chamferColor: new THREE.Color('#a4abb7'),
      chamferRoughness: 0.12,

      trimColor: new THREE.Color('#111318'),
      trimMetalness: 0.34,
      trimRoughness: 0.44,

      emissiveBaseColor: new THREE.Color('#7a0912'),
      emissiveColor: new THREE.Color('#e01b29'),
      emissiveIntensity: 0.86,
    },
  },
];

export const ORVYN_FINISH_MAP: Record<OrvynFinishId, OrvynFinishSpec> = {
  graphite: ORVYN_FINISHES[0],
  titanium: ORVYN_FINISHES[1],
  crimson: ORVYN_FINISHES[2],
};
