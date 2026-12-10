import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  ORVYN_FINISHES,
  ORVYN_FINISH_MAP,
  type OrvynFinishId,
} from '../three/finishes';
import {
  applyFinishImmediate,
  createOrvynMaterials,
  dampFinishMaterials,
  disposeOrvynMaterials,
} from '../three/materials';
import { buildOrvynOneModel } from '../three/orvynOneModel';

export type OrvynStageSlotId =
  | 'awakening'
  | 'the-object'
  | 'the-silence'
  | 'engineering'
  | 'your-frequency'
  | 'presence';

export interface OrvynStageContextValue {
  selectedFinish: OrvynFinishId;
  activeSlot: OrvynStageSlotId | null;
  isAutoRotate: boolean;
  isTouchDevice: boolean;
  isInspecting: boolean;
  prefersReducedMotion: boolean;
  webglError: string | null;
  selectFinish: (finishId: OrvynFinishId) => void;
  toggleAutoRotate: () => void;
  toggleInspecting: () => void;
  exitInspecting: () => void;
  resetView: () => void;
  registerSlot: (slotId: OrvynStageSlotId, el: HTMLElement | null) => void;
  getEngineeringProgress: () => number;
  subscribeEngineeringProgress: (listener: (progress: number) => void) => () => void;
}

const OrvynStageContext = createContext<OrvynStageContextValue | null>(null);

export function useOrvynStage(): OrvynStageContextValue {
  const ctx = useContext(OrvynStageContext);
  if (!ctx) {
    throw new Error('useOrvynStage must be used within OrvynStageProvider');
  }
  return ctx;
}

// Verified ORVYN_ONE model bounding extents (from buildOrvynOneModel geometry)
const MODEL_HALF_WIDTH = 1.0; // max horizontal half-extent across 360deg azimuth: hypot(0.901, 0.433)
const MODEL_HALF_HEIGHT = 1.043; // total height 2.085 / 2
const MODEL_HALF_DEPTH = 0.433;
const CAMERA_FOV_DEG = 34;
const TAN_HALF_FOV_Y = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV_DEG) / 2);

// Module-scope reusable math objects for zero per-frame allocations
const _offset = new THREE.Vector3();
const _sphCurrent = new THREE.Spherical();
const _targetCenter = new THREE.Vector3();

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngle(a: number, b: number, t: number): number {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

// Stage 3 live Engineering 3D exploration enabled
const ENGINEERING_STAGE_VISIBLE = true;

// Canonical overview pose anchoring Engineering entry before Stage 3 macro stops
const ENGINEERING_OVERVIEW_AZIMUTH = 0.55;
const ENGINEERING_OVERVIEW_POLAR = 1.38;

interface EngineeringPoseResult {
  targetX: number;
  targetY: number;
  targetZ: number;
  radius: number;
  polar: number;
  azimuth: number;
}

interface EngineeringKeyframe {
  targetX: number;
  targetY: number;
  targetZ: number;
  radius: number;
  polar: number;
  azimuth: number;
  screenRightShift: number;
}

// Progress schedule matching editorial dwell plateaus in EngineeringDetailsSection
const ENG_STOPS = {
  overviewEnd: 0.050,
  yokesArrive: 0.145,
  yokesDepart: 0.265,
  hingesArrive: 0.350,
  hingesDepart: 0.470,
  acousticArrive: 0.555,
  acousticDepart: 0.675,
  signatureArrive: 0.760,
  signatureDepart: 0.880,
} as const;

function applyScreenSpaceOffset(
  kx: number,
  ky: number,
  kz: number,
  azimuth: number,
  shiftLeftInCameraSpace: number
): { x: number; y: number; z: number } {
  if (Math.abs(shiftLeftInCameraSpace) < 1e-5) {
    return { x: kx, y: ky, z: kz };
  }
  // Screen-right unit vector on XZ for Three.js setFromSphericalCoords(r, phi, theta) is (cos(theta), 0, -sin(theta)).
  // Moving target toward screen-left shifts the rendered detail cleanly rightward beside left editorial copy.
  return {
    x: kx - shiftLeftInCameraSpace * Math.cos(azimuth),
    y: ky,
    z: kz + shiftLeftInCameraSpace * Math.sin(azimuth),
  };
}

interface EngineeringTransitionArc {
  radiusBoost?: number;
  targetYBoost?: number;
}

function lerpEngineeringKeyframes(
  a: EngineeringKeyframe,
  b: EngineeringKeyframe,
  t: number,
  desktopOffsetScale: number,
  arc?: EngineeringTransitionArc
): EngineeringPoseResult {
  const u = smoothstep(t);
  const arcFactor = arc ? Math.sin(Math.PI * u) : 0;
  const azimuth = lerpAngle(a.azimuth, b.azimuth, u);
  const shift = lerp(a.screenRightShift, b.screenRightShift, u) * desktopOffsetScale;
  const shifted = applyScreenSpaceOffset(
    lerp(a.targetX, b.targetX, u),
    lerp(a.targetY, b.targetY, u) + (arc?.targetYBoost ?? 0) * arcFactor,
    lerp(a.targetZ, b.targetZ, u),
    azimuth,
    shift
  );
  return {
    targetX: shifted.x,
    targetY: shifted.y,
    targetZ: shifted.z,
    radius: lerp(a.radius, b.radius, u) + (arc?.radiusBoost ?? 0) * arcFactor,
    polar: lerp(a.polar, b.polar, u),
    azimuth,
  };
}

function evaluateEngineeringTimeline(
  progress: number,
  finishSpec: { cameraAzimuth: number; cameraPolar: number },
  fittedRadius: number,
  viewportW: number,
  viewportH: number,
  reducedMotion: boolean
): EngineeringPoseResult {
  const aspect = viewportW / Math.max(1, viewportH);
  const baseY = aspect < 0.85 ? 0.02 : 0.04;
  const isDesktopEng = viewportW >= 1024;
  // On desktop (>= 1024px), shift product rightward so left editorial column has clean breathing room
  const desktopOffsetScale = viewportW >= 1200 ? 1.0 : isDesktopEng ? 1.26 : 0.0;
  const overviewShift = viewportW >= 1200 ? 0.24 : isDesktopEng ? 0.44 : 0;

  const kfOverview: EngineeringKeyframe = {
    targetX: 0,
    targetY: baseY,
    targetZ: 0,
    radius: fittedRadius,
    polar: ENGINEERING_OVERVIEW_POLAR,
    azimuth: ENGINEERING_OVERVIEW_AZIMUTH,
    screenRightShift: isDesktopEng ? overviewShift / desktopOffsetScale : 0,
  };

  // Responsive macro distance scaling so 48dvh mobile/tablet viewports frame details without cropping
  const macroScale =
    isDesktopEng ? 1.0 : Math.min(1.78, Math.max(1.25, (fittedRadius / 4.17) * 0.82));

  // 04.1 TITANIUM YOKES (TitaniumYoke_Right front-outer elevated 3/4)
  const kfYokes: EngineeringKeyframe = {
    targetX: 0.62,
    targetY: isDesktopEng ? -0.22 : -0.18,
    targetZ: 0.12,
    radius: 1.82 * macroScale * (isDesktopEng ? 1.0 : 1.16),
    polar: 1.24,
    azimuth: 1.32,
    screenRightShift: 0.34,
  };

  // 04.2 PRECISION HINGES (HingeAssembly_Right front-inner oblique clearing opposite headband)
  const kfHinges: EngineeringKeyframe = {
    targetX: 0.68,
    targetY: 0.08,
    targetZ: 0.0,
    radius: 1.54 * macroScale,
    polar: 1.46,
    azimuth: -0.32,
    screenRightShift: 0.22,
  };

  // 04.3 ACOUSTIC ARCHITECTURE (EarAssembly_Left inner cavity opened with full cushion & rim context)
  const kfAcoustic: EngineeringKeyframe = {
    targetX: -0.62,
    targetY: isDesktopEng ? -0.48 : -0.42,
    targetZ: 0.0,
    radius: 1.88 * macroScale * (isDesktopEng ? 1.0 : 1.18),
    polar: 1.38,
    azimuth: 0.94,
    screenRightShift: 0.28,
  };

  // 04.4 ORVYN SIGNATURE (Outer faceplate + lower-rear crimson arc)
  const kfSignature: EngineeringKeyframe = {
    targetX: 0.74,
    targetY: isDesktopEng ? -0.52 : -0.46,
    targetZ: -0.06,
    radius: 1.64 * macroScale * (isDesktopEng ? 1.0 : 1.18),
    polar: 1.48,
    azimuth: 2.18,
    screenRightShift: 0.25,
  };

  // 04.5 RETURN TO OBJECT (matches selected finish framing in 05 YOUR FREQUENCY)
  const kfReturn: EngineeringKeyframe = {
    targetX: 0,
    targetY: baseY,
    targetZ: 0,
    radius: fittedRadius,
    polar: finishSpec.cameraPolar,
    azimuth: finishSpec.cameraAzimuth,
    screenRightShift: 0,
  };

  // For reduced-motion, snap cleanly to the nearest active plateau without sweep motion
  const p = reducedMotion
    ? progress < 0.095
      ? 0.0
      : progress < 0.305
        ? 0.205
        : progress < 0.510
          ? 0.410
          : progress < 0.715
            ? 0.615
            : progress < 0.935
              ? 0.820
              : 1.0
    : clamp01(progress);

  if (p <= ENG_STOPS.overviewEnd) {
    return lerpEngineeringKeyframes(kfOverview, kfOverview, 0, desktopOffsetScale);
  }
  if (p < ENG_STOPS.yokesArrive) {
    return lerpEngineeringKeyframes(
      kfOverview,
      kfYokes,
      (p - ENG_STOPS.overviewEnd) / (ENG_STOPS.yokesArrive - ENG_STOPS.overviewEnd),
      desktopOffsetScale
    );
  }
  if (p <= ENG_STOPS.yokesDepart) {
    return lerpEngineeringKeyframes(kfYokes, kfYokes, 0, desktopOffsetScale);
  }
  if (p < ENG_STOPS.hingesArrive) {
    return lerpEngineeringKeyframes(
      kfYokes,
      kfHinges,
      (p - ENG_STOPS.yokesDepart) / (ENG_STOPS.hingesArrive - ENG_STOPS.yokesDepart),
      desktopOffsetScale
    );
  }
  if (p <= ENG_STOPS.hingesDepart) {
    return lerpEngineeringKeyframes(kfHinges, kfHinges, 0, desktopOffsetScale);
  }
  if (p < ENG_STOPS.acousticArrive) {
    return lerpEngineeringKeyframes(
      kfHinges,
      kfAcoustic,
      (p - ENG_STOPS.hingesDepart) / (ENG_STOPS.acousticArrive - ENG_STOPS.hingesDepart),
      desktopOffsetScale,
      {
        radiusBoost: isDesktopEng ? 1.05 : 1.70,
        targetYBoost: isDesktopEng ? 0.24 : 0.36,
      }
    );
  }
  if (p <= ENG_STOPS.acousticDepart) {
    return lerpEngineeringKeyframes(kfAcoustic, kfAcoustic, 0, desktopOffsetScale);
  }
  if (p < ENG_STOPS.signatureArrive) {
    return lerpEngineeringKeyframes(
      kfAcoustic,
      kfSignature,
      (p - ENG_STOPS.acousticDepart) / (ENG_STOPS.signatureArrive - ENG_STOPS.acousticDepart),
      desktopOffsetScale,
      {
        radiusBoost: isDesktopEng ? 1.15 : 1.85,
        targetYBoost: isDesktopEng ? 0.14 : 0.20,
      }
    );
  }
  if (p <= ENG_STOPS.signatureDepart) {
    return lerpEngineeringKeyframes(kfSignature, kfSignature, 0, desktopOffsetScale);
  }
  return lerpEngineeringKeyframes(
    kfSignature,
    kfReturn,
    (p - ENG_STOPS.signatureDepart) / (1 - ENG_STOPS.signatureDepart),
    desktopOffsetScale
  );
}

function computeSlotTargetX(slotId: OrvynStageSlotId, viewportW: number): number {
  const isOffsetSlot = slotId === 'awakening' || slotId === 'presence';
  if (!isOffsetSlot || viewportW < 1024) return 0;
  return viewportW < 1200 ? -0.34 : -0.24;
}

function computeDefaultTarget(
  slotId: OrvynStageSlotId | null,
  viewportW: number,
  viewportH: number
): THREE.Vector3 {
  const aspect = viewportW / Math.max(1, viewportH);
  const x = slotId ? computeSlotTargetX(slotId, viewportW) : 0;
  const y = aspect < 0.85 ? 0.02 : 0.04;
  return new THREE.Vector3(x, y, 0);
}

/**
 * Computes camera radius from verified model bounds, vertical FOV, and the
 * visible stage slot's width & height relative to the WebGL viewport height.
 */
function computeFittedCameraDistance(
  slotW: number,
  slotH: number,
  viewportW: number,
  viewportH: number
): number {
  const vw = Math.max(1, viewportW);
  const vh = Math.max(1, viewportH);
  const sw = Math.max(1, slotW);
  const sh = Math.max(1, slotH);

  // Preserve the approved desktop hero framing when slot fills landscape viewport
  if (vw >= 1024 && sw >= vw * 0.9 && sh >= vh * 0.9) {
    return vw < 1200 ? 4.38 : 4.17;
  }

  // Leave clean horizontal & vertical margins (tighter safety margin at <= 380px)
  const fillRatio = sw < 380 ? 0.78 : 0.83;
  const distForWidth =
    MODEL_HALF_WIDTH / (fillRatio * (sw / vh) * TAN_HALF_FOV_Y) + MODEL_HALF_DEPTH;
  const distForHeight =
    MODEL_HALF_HEIGHT / (fillRatio * (sh / vh) * TAN_HALF_FOV_Y) + MODEL_HALF_DEPTH;

  return Math.max(4.17, distForWidth, distForHeight);
}

interface CorridorNodeSpec {
  id: OrvynStageSlotId;
  targetX: number;
  radius: number;
  polar: number;
  act1YawOffset: number;
  autoRotateSpeed: number;
}

function getNodeCameraSpec(
  slotId: OrvynStageSlotId,
  slotW: number,
  slotH: number,
  viewportW: number,
  viewportH: number,
  finishId: OrvynFinishId
): CorridorNodeSpec {
  const fitted = computeFittedCameraDistance(slotW, slotH, viewportW, viewportH);
  const finishSpec = ORVYN_FINISH_MAP[finishId];
  switch (slotId) {
    case 'awakening':
      return {
        id: slotId,
        targetX: computeSlotTargetX('awakening', viewportW),
        radius: fitted,
        polar: ORVYN_FINISH_MAP.graphite.cameraPolar,
        act1YawOffset: 0,
        autoRotateSpeed: 0.85,
      };
    case 'the-object':
      return {
        id: slotId,
        targetX: 0,
        radius: fitted * 0.96,
        polar: 1.35,
        act1YawOffset: 0.38,
        autoRotateSpeed: 0.85,
      };
    case 'the-silence':
      return {
        id: slotId,
        targetX: 0,
        radius: fitted * 1.15,
        polar: 1.47,
        act1YawOffset: 0.16,
        autoRotateSpeed: 0.45,
      };
    case 'your-frequency':
      return {
        id: slotId,
        targetX: 0,
        radius: fitted,
        polar: finishSpec.cameraPolar,
        act1YawOffset: 0,
        autoRotateSpeed: 0.85,
      };
    case 'engineering':
      return {
        id: slotId,
        targetX: 0,
        radius: fitted,
        polar: ENGINEERING_OVERVIEW_POLAR,
        act1YawOffset: 0,
        autoRotateSpeed: 0,
      };
    case 'presence':
      return {
        id: slotId,
        targetX: computeSlotTargetX('presence', viewportW),
        radius: fitted * 1.04,
        polar: 1.44,
        act1YawOffset: 0,
        autoRotateSpeed: 0.28,
      };
  }
}

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: false };
    }
    const webgl = gl as WebGLRenderingContext;
    const ext = webgl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : webgl.RENDERER;
    const gpu = String(webgl.getParameter(param) || '');
    webgl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

export interface OrvynStageProviderProps {
  children: React.ReactNode;
}

function detectCoarseTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(hover: none) and (any-pointer: coarse)').matches
  );
}

interface NarrativePoseUpdate {
  corridor: 'act1' | 'engineering' | 'act2';
  slotId: OrvynStageSlotId;
  slotW: number;
  slotH: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  radius: number;
  polar: number;
  azimuthOverride: number | null;
  act1YawOffset: number;
  act2BlendT: number;
  autoRotateSpeed: number;
  wasActive: boolean;
  snapImmediate: boolean;
  fromScroll: boolean;
}

export const OrvynStageProvider: React.FC<OrvynStageProviderProps> = ({ children }) => {
  const viewportSizerRef = useRef<HTMLDivElement | null>(null);
  const stageClipRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const slotsRef = useRef<Record<OrvynStageSlotId, HTMLElement | null>>({
    awakening: null,
    'the-object': null,
    'the-silence': null,
    engineering: null,
    'your-frequency': null,
    presence: null,
  });

  const [selectedFinish, setSelectedFinish] = useState<OrvynFinishId>('graphite');
  const [activeSlot, setActiveSlot] = useState<OrvynStageSlotId | null>('awakening');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(detectCoarseTouchDevice);
  const [isInspecting, setIsInspecting] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  // Mutable refs for stable single-WebGL lifecycle without per-frame React re-renders
  const finishRef = useRef<OrvynFinishId>('graphite');
  const activeSlotRef = useRef<OrvynStageSlotId | null>('awakening');
  const activeCorridorRef = useRef<'act1' | 'engineering' | 'act2' | null>('act1');
  const stageActiveRef = useRef<boolean>(true);
  const act1AzimuthRef = useRef<number>(ORVYN_FINISH_MAP.graphite.cameraAzimuth);
  const engineeringProgressRef = useRef<number>(0);
  const engineeringListenersRef = useRef<Set<(progress: number) => void>>(new Set());
  const autoRotateRef = useRef<boolean>(isAutoRotate);
  const touchDeviceRef = useRef<boolean>(isTouchDevice);
  const inspectingRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(prefersReducedMotion);
  const slotSizeRef = useRef<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const selectFinishTriggerRef = useRef<((finishId: OrvynFinishId) => void) | null>(null);
  const resetTriggerRef = useRef<(() => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const syncInteractionPolicyRef = useRef<(() => void) | null>(null);
  const updateNarrativePoseRef = useRef<((pose: NarrativePoseUpdate | null) => void) | null>(null);
  const syncStageWindowRef = useRef<(() => void) | null>(null);
  const scheduleSyncRef = useRef<(() => void) | null>(null);
  const stageSyncDirtyRef = useRef<boolean>(false);
  const syncRendererToViewportRef = useRef<((vw: number, vh: number) => void) | null>(null);

  useEffect(() => {
    autoRotateRef.current = isAutoRotate;
    requestRenderRef.current?.();
  }, [isAutoRotate]);

  useEffect(() => {
    inspectingRef.current = isInspecting;
    syncInteractionPolicyRef.current?.();
  }, [isInspecting]);

  useEffect(() => {
    const mqPointer = window.matchMedia('(pointer: coarse)');
    const mqHover = window.matchMedia('(hover: none) and (any-pointer: coarse)');
    const onPointerCapChange = () => {
      const next = mqPointer.matches || mqHover.matches;
      touchDeviceRef.current = next;
      setIsTouchDevice(next);
      if (!next) {
        inspectingRef.current = false;
        setIsInspecting(false);
      }
      syncInteractionPolicyRef.current?.();
    };
    mqPointer.addEventListener('change', onPointerCapChange);
    mqHover.addEventListener('change', onPointerCapChange);
    return () => {
      mqPointer.removeEventListener('change', onPointerCapChange);
      mqHover.removeEventListener('change', onPointerCapChange);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
      reducedMotionRef.current = e.matches;
      if (e.matches) {
        setIsAutoRotate(false);
        autoRotateRef.current = false;
      }
      requestRenderRef.current?.();
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Single persistent WebGLRenderer & ORVYN_ONE scene lifecycle
  useEffect(() => {
    const container = mountRef.current;
    const sizer = viewportSizerRef.current;
    if (!container || !sizer) return;

    const { supported, isSoftwareGl } = detectSoftwareWebGL();
    if (!supported) {
      setWebglError('WebGL is unavailable on this device or browser.');
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      setWebglError('Unable to initialize the 3D graphics context.');
      return;
    }

    const width = Math.max(1, Math.round(sizer.clientWidth || window.innerWidth));
    const height = Math.max(1, Math.round(sizer.clientHeight || window.innerHeight));
    let renderedW = width;
    let renderedH = height;
    let renderedDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(renderedDpr);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x08090b, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'auto';

    container.appendChild(renderer.domElement);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setWebglError('3D graphics context was interrupted.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Scene & Studio Environment
    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera
    const initialSlotEl = slotsRef.current.awakening;
    const initSlotRect = initialSlotEl?.getBoundingClientRect();
    const initSlotW = initSlotRect?.width || width;
    const initSlotH = initSlotRect?.height || height;
    slotSizeRef.current = { w: initSlotW, h: initSlotH };

    const camera = new THREE.PerspectiveCamera(34, width / Math.max(1, height), 0.1, 40);
    const defaultTarget = computeDefaultTarget(activeSlotRef.current, width, height);
    const initialDist = computeFittedCameraDistance(initSlotW, initSlotH, width, height);
    const initSpec = ORVYN_FINISH_MAP[finishRef.current];
    camera.position
      .setFromSphericalCoords(initialDist, initSpec.cameraPolar, initSpec.cameraAzimuth)
      .add(defaultTarget);

    // OrbitControls (wheel zoom disabled on desktop to preserve natural document scrolling)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.75;
    controls.minDistance = Math.max(2.25, initialDist * 0.52);
    controls.maxDistance = Math.max(6.4, initialDist * 1.35);
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI - 0.28;
    controls.autoRotate = false; // Unified camera loop manages gentle drift directly
    controls.update();

    const applyInteractionPolicy = () => {
      const slot = activeSlotRef.current;
      const stageVisible = stageActiveRef.current;
      const clipEl = stageClipRef.current;
      const isCoarseTouch = touchDeviceRef.current;
      const canInspectSlot = slot === 'the-object' || slot === 'your-frequency';

      if (isCoarseTouch) {
        const touchInspectActive = stageVisible && canInspectSlot && inspectingRef.current;
        controls.enabled = touchInspectActive;
        controls.enableRotate = touchInspectActive;
        controls.enableZoom = touchInspectActive;
        renderer.domElement.style.touchAction = touchInspectActive ? 'none' : 'pan-y';
        if (clipEl) {
          clipEl.style.pointerEvents = touchInspectActive ? 'auto' : 'none';
        }
        if (!touchInspectActive) {
          isUserInteracting = false;
        }
      } else {
        const interactiveDesktop =
          stageVisible &&
          slot !== null &&
          slot !== 'the-silence' &&
          slot !== 'engineering' &&
          slot !== 'presence';
        controls.enabled = interactiveDesktop;
        controls.enableRotate = interactiveDesktop;
        // Never hijack desktop mouse-wheel / trackpad page scrolling with OrbitControls zoom
        controls.enableZoom = false;
        renderer.domElement.style.touchAction = 'auto';
        if (clipEl) {
          clipEl.style.pointerEvents = interactiveDesktop ? 'auto' : 'none';
        }
        if (!interactiveDesktop) {
          isUserInteracting = false;
        }
      }
      requestRender();
    };

    syncInteractionPolicyRef.current = applyInteractionPolicy;

    // Capture-phase touch guard: guarantees OrbitControls never captures/preventDefaults touch gestures while scroll mode is active
    const onTouchPointerGuard = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        const slot = activeSlotRef.current;
        const canTouchInspect =
          stageActiveRef.current &&
          (slot === 'the-object' || slot === 'your-frequency') &&
          inspectingRef.current;
        if (!canTouchInspect) {
          event.stopImmediatePropagation();
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onTouchPointerGuard, { capture: true });

    // Studio 3-Point Lighting + Softbox Area Lights
    const hemiLight = new THREE.HemisphereLight(0xd2dcf0, 0x12141a, 0.58);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.15);
    keyLight.position.set(3.2, 4.4, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.2;
    keyLight.shadow.camera.bottom = -2.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xd2e1ff, 1.05);
    fillLight.position.set(-3.8, 1.8, 2.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf1f5ff, 1.85);
    rimLight.position.set(-1.3, 2.7, -4.2);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxRight = new THREE.RectAreaLight(0xfff8f0, 3.4, 1.1, 3.2);
      softboxRight.position.set(2.9, 1.3, 2.3);
      softboxRight.lookAt(0, 0, 0);
      scene.add(softboxRight);

      const softboxLeft = new THREE.RectAreaLight(0xdce8ff, 2.5, 1.1, 3.0);
      softboxLeft.position.set(-2.9, 1.1, -1.9);
      softboxLeft.lookAt(0, 0, 0);
      scene.add(softboxLeft);
    }

    // Shared Materials & Single Procedural ORVYN ONE Product Model
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const materials = createOrvynMaterials(maxAnisotropy, finishRef.current);
    const orvynModel = buildOrvynOneModel(materials);
    scene.add(orvynModel.root);

    // Subtle Studio Ground Contact Shadow Plane
    const shadowPlaneGeo = new THREE.PlaneGeometry(3.3, 2.5);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, materials.contactShadow);
    shadowPlane.position.set(0, -1.07, 0);
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Unified Single-Authority Camera & Loop State
    let frameId = 0;
    let isDisposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let isUserInteracting = false;
    let resumeIdleTimeout = 0;

    // Camera ownership: 'scroll' tracks continuous narrative, 'finish' settles finish selection / reset, 'user' is OrbitControls drag
    let cameraMode: 'scroll' | 'finish' | 'user' = 'scroll';
    let isCameraSettling = false;
    let wasUserDeviated = false;
    let isInStepFrame = false;
    let cameraDampLambda = 11.0;

    let targetSphericalRadius = initialDist;
    let targetSphericalPolar = initSpec.cameraPolar;
    let targetSphericalAzimuth = initSpec.cameraAzimuth;
    _targetCenter.copy(defaultTarget);

    // Continuous yaw anchors so Act I & Act II absorb idle drift & manual rotation without snaps
    let act1BaseAzimuth = initSpec.cameraAzimuth;
    let lastAct1YawOffset = 0;
    let act2UserAzimuthBias = 0;
    let act2BlendT = 0;
    let currentAutoRotateSpeed = 0.85;

    let isMaterialTransitioning = false;
    let lastTime = performance.now();

    function updateControlDistanceBounds(
      fittedRadius: number,
      corridor: 'act1' | 'engineering' | 'act2' | null = activeCorridorRef.current
    ) {
      // Scope tighter minDistance exclusively to Engineering to support macro framing without weakening other chapters
      const minFloor = corridor === 'engineering' ? 0.85 : 2.25;
      controls.minDistance = Math.max(minFloor, fittedRadius * 0.52);
      controls.maxDistance = Math.max(6.4, fittedRadius * 1.35);
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function syncEngineeringLightMood() {
      // Preserve consistent studio lighting across chapters; acoustic cavity readability is
      // handled directly via acousticMesh material calibration and planar UVs without washing
      // out exterior lambskin or matte graphite contrast.
      hemiLight.intensity = 0.58;
      fillLight.intensity = 1.05;
    }

    function stepFrame(now: number) {
      isInStepFrame = true;
      try {
        if (stageSyncDirtyRef.current) {
          stageSyncDirtyRef.current = false;
          syncStageWindowRef.current?.();
        }

        const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        if (isMaterialTransitioning) {
          const targetMat = ORVYN_FINISH_MAP[finishRef.current].materials;
          if (reducedMotionRef.current || isSoftwareGl) {
            applyFinishImmediate(materials, targetMat);
            isMaterialTransitioning = false;
          } else {
            isMaterialTransitioning = dampFinishMaterials(materials, targetMat, 8.5, delta);
          }
        }

        const stageActive = stageActiveRef.current && !document.hidden;
        if (!stageActive && !isMaterialTransitioning) {
          return;
        }
        const slot = activeSlotRef.current;
      const canDrift =
        stageActive &&
        !isSoftwareGl &&
        !reducedMotionRef.current &&
        autoRotateRef.current &&
        !isUserInteracting &&
        cameraMode !== 'finish' &&
        activeCorridorRef.current !== 'engineering';

      if (canDrift) {
        // Same calm angular rate as OrbitControls.autoRotate (2*PI/60 rad/s * speed)
        const dAngle = ((2 * Math.PI) / 60) * currentAutoRotateSpeed * delta;
        if (activeCorridorRef.current === 'act1') {
          act1BaseAzimuth += dAngle;
          act1AzimuthRef.current = act1BaseAzimuth + lastAct1YawOffset;
        } else if (activeCorridorRef.current === 'act2') {
          act2UserAzimuthBias += dAngle;
        }
        targetSphericalAzimuth += dAngle;
      }

      if (!isUserInteracting && stageActive) {
        if (reducedMotionRef.current || isSoftwareGl) {
          controls.target.copy(_targetCenter);
          camera.position
            .setFromSphericalCoords(
              targetSphericalRadius,
              targetSphericalPolar,
              targetSphericalAzimuth
            )
            .add(controls.target);
          isCameraSettling = false;
        } else if (isCameraSettling || canDrift) {
          const lambda = cameraDampLambda;
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetCenter.x, lambda, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetCenter.y, lambda, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetCenter.z, lambda, delta);

          _offset.copy(camera.position).sub(controls.target);
          _sphCurrent.setFromVector3(_offset);

          const dTheta = Math.atan2(
            Math.sin(targetSphericalAzimuth - _sphCurrent.theta),
            Math.cos(targetSphericalAzimuth - _sphCurrent.theta)
          );
          const nextTheta = _sphCurrent.theta + dTheta * (1 - Math.exp(-lambda * delta));
          const nextPhi = THREE.MathUtils.damp(_sphCurrent.phi, targetSphericalPolar, lambda, delta);
          const nextRadius = THREE.MathUtils.damp(
            _sphCurrent.radius,
            targetSphericalRadius,
            lambda,
            delta
          );

          camera.position
            .setFromSphericalCoords(nextRadius, nextPhi, nextTheta)
            .add(controls.target);

          if (
            Math.abs(dTheta) < 0.0015 &&
            Math.abs(targetSphericalPolar - nextPhi) < 0.0015 &&
            Math.abs(targetSphericalRadius - nextRadius) < 0.0025 &&
            controls.target.distanceToSquared(_targetCenter) < 0.00015
          ) {
            controls.target.copy(_targetCenter);
            camera.position
              .setFromSphericalCoords(
                targetSphericalRadius,
                targetSphericalPolar,
                targetSphericalAzimuth
              )
              .add(controls.target);
            isCameraSettling = false;
            wasUserDeviated = false;
            if (cameraMode === 'finish') {
              cameraMode = 'scroll';
            }
          }
        }
      }

      syncEngineeringLightMood();

      const controlsChanged = controls.update();
      renderer.render(scene, camera);

      const needsContinuousLoop =
        stageActive &&
        (isMaterialTransitioning ||
          isCameraSettling ||
          controlsChanged ||
          canDrift ||
          (slot !== null && isUserInteracting));

      if (needsContinuousLoop) {
        renderDirty = true;
      }
      } finally {
        isInStepFrame = false;
      }
    }

    function requestRender() {
      if (isDisposed || document.hidden) return;
      if (!stageActiveRef.current && !isMaterialTransitioning && !stageSyncDirtyRef.current) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (isDisposed) return;
        renderDirty = false;
        stepFrame(now);
        const done = () => {
          renderBusy = false;
          if (!isDisposed && (renderDirty || stageSyncDirtyRef.current)) {
            requestRender();
          }
        };
        if (isSoftwareGl && (stageActiveRef.current || isMaterialTransitioning)) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;

    syncRendererToViewportRef.current = (vw: number, vh: number) => {
      if (isDisposed) return;
      const w = Math.max(1, Math.round(vw));
      const h = Math.max(1, Math.round(vh));
      const nextDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      if (Math.abs(w - renderedW) < 1 && Math.abs(h - renderedH) < 1 && nextDpr === renderedDpr) {
        return;
      }
      renderedW = w;
      renderedH = h;
      renderedDpr = nextDpr;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
    };

    updateNarrativePoseRef.current = (pose: NarrativePoseUpdate | null) => {
      applyInteractionPolicy();

      if (!pose) {
        isCameraSettling = false;
        return;
      }

      slotSizeRef.current = { w: pose.slotW, h: pose.slotH };
      updateControlDistanceBounds(pose.radius, pose.corridor);
      currentAutoRotateSpeed = pose.autoRotateSpeed;

      if (isUserInteracting) {
        return;
      }

      // Allow smooth finish/reset transitions to complete when no scroll occurred
      if (cameraMode === 'finish' && !pose.fromScroll) {
        return;
      }
      if (pose.fromScroll) {
        cameraMode = 'scroll';
      }

      _targetCenter.set(pose.targetX, pose.targetY, pose.targetZ);
      targetSphericalRadius = pose.radius;
      targetSphericalPolar = pose.polar;

      if (pose.corridor === 'act1') {
        lastAct1YawOffset = pose.act1YawOffset;
        targetSphericalAzimuth = act1BaseAzimuth + pose.act1YawOffset;
        act1AzimuthRef.current = targetSphericalAzimuth;
      } else if (pose.corridor === 'engineering') {
        // Reset Act II user bias so YOUR FREQUENCY enters cleanly at selected finish framing
        act2UserAzimuthBias = 0;
        const spec = ORVYN_FINISH_MAP[finishRef.current];
        targetSphericalAzimuth = pose.azimuthOverride ?? spec.cameraAzimuth;
      } else {
        act2BlendT = pose.act2BlendT;
        if (pose.snapImmediate) {
          act2UserAzimuthBias = 0;
        }
        const spec = ORVYN_FINISH_MAP[finishRef.current];
        const yfAzimuth = spec.cameraAzimuth + act2UserAzimuthBias;
        const presenceAzimuth = 0.42;
        targetSphericalAzimuth = lerpAngle(yfAzimuth, presenceAzimuth, act2BlendT);
      }

      if (
        pose.snapImmediate ||
        !pose.wasActive ||
        reducedMotionRef.current ||
        isSoftwareGl ||
        !stageActiveRef.current ||
        (cameraMode === 'scroll' && !wasUserDeviated)
      ) {
        controls.target.copy(_targetCenter);
        camera.position
          .setFromSphericalCoords(
            targetSphericalRadius,
            targetSphericalPolar,
            targetSphericalAzimuth
          )
          .add(controls.target);
        controls.update();
        isCameraSettling = false;
        wasUserDeviated = false;
        if (!isInStepFrame) {
          if (renderBusy) {
            renderDirty = true;
          } else {
            requestRender();
          }
        }
      } else {
        cameraDampLambda = 14.0;
        isCameraSettling = true;
      }

      if (!isInStepFrame) {
        if (renderBusy) {
          renderDirty = true;
        } else {
          requestRender();
        }
      }
    };

    selectFinishTriggerRef.current = (finishId: OrvynFinishId) => {
      finishRef.current = finishId;
      isMaterialTransitioning = true;
      act2UserAzimuthBias = 0;

      const spec = ORVYN_FINISH_MAP[finishId];
      const vw = Math.max(1, Math.round(sizer.clientWidth || window.innerWidth));
      const vh = Math.max(1, Math.round(sizer.clientHeight || window.innerHeight));
      const { w: sw, h: sh } = slotSizeRef.current;
      const fitted = computeFittedCameraDistance(sw, sh, vw, vh);
      updateControlDistanceBounds(fitted);
      _targetCenter.copy(computeDefaultTarget(activeSlotRef.current, vw, vh));

      if (!reducedMotionRef.current) {
        const currentDist = camera.position.distanceTo(controls.target);
        const minFit = Math.min(3.55, fitted * 0.88);
        const maxFit = Math.max(5.2, fitted * 1.12);
        targetSphericalRadius = THREE.MathUtils.clamp(currentDist, minFit, maxFit);
        targetSphericalPolar = spec.cameraPolar;
        targetSphericalAzimuth = spec.cameraAzimuth;
        cameraMode = 'finish';
        wasUserDeviated = true;
        cameraDampLambda = 5.5;
        isCameraSettling = true;
      }

      requestRender();
    };

    resetTriggerRef.current = () => {
      const vw = Math.max(1, Math.round(sizer.clientWidth || window.innerWidth));
      const vh = Math.max(1, Math.round(sizer.clientHeight || window.innerHeight));
      const slot = activeSlotRef.current;
      const { w: sw, h: sh } = slotSizeRef.current;
      const fitted = computeFittedCameraDistance(sw, sh, vw, vh);
      updateControlDistanceBounds(fitted);
      _targetCenter.copy(computeDefaultTarget(slot, vw, vh));

      const spec = ORVYN_FINISH_MAP[finishRef.current];
      act1BaseAzimuth = spec.cameraAzimuth;
      act2UserAzimuthBias = 0;
      targetSphericalRadius = slot === 'the-object' ? fitted * 0.96 : fitted;
      targetSphericalPolar = slot === 'the-object' ? 1.35 : spec.cameraPolar;
      targetSphericalAzimuth =
        activeCorridorRef.current === 'act1'
          ? act1BaseAzimuth + lastAct1YawOffset
          : spec.cameraAzimuth;
      cameraMode = 'finish';
      wasUserDeviated = true;
      cameraDampLambda = 6.5;
      isCameraSettling = true;
      requestRender();
    };

    const syncUserSphericalToAnchors = () => {
      _offset.copy(camera.position).sub(controls.target);
      _sphCurrent.setFromVector3(_offset);
      targetSphericalRadius = _sphCurrent.radius;
      targetSphericalPolar = _sphCurrent.phi;
      targetSphericalAzimuth = _sphCurrent.theta;

      if (activeCorridorRef.current === 'act1') {
        act1BaseAzimuth = _sphCurrent.theta - lastAct1YawOffset;
        act1AzimuthRef.current = _sphCurrent.theta;
      } else if (activeCorridorRef.current === 'act2') {
        const spec = ORVYN_FINISH_MAP[finishRef.current];
        const diff = Math.atan2(
          Math.sin(_sphCurrent.theta - spec.cameraAzimuth),
          Math.cos(_sphCurrent.theta - spec.cameraAzimuth)
        );
        act2UserAzimuthBias = diff;
      }
    };

    const onControlsStart = () => {
      isUserInteracting = true;
      cameraMode = 'user';
      wasUserDeviated = true;
      isCameraSettling = false;
      window.clearTimeout(resumeIdleTimeout);
      requestRender();
    };

    const onControlsEnd = () => {
      syncUserSphericalToAnchors();
      window.clearTimeout(resumeIdleTimeout);
      resumeIdleTimeout = window.setTimeout(() => {
        isUserInteracting = false;
        syncUserSphericalToAnchors();
        if (cameraMode === 'user') {
          cameraMode = 'scroll';
        }
        requestRender();
      }, 1500);
    };

    const onControlsChange = () => {
      if (isUserInteracting) {
        syncUserSphericalToAnchors();
      }
      requestRender();
    };

    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);
    controls.addEventListener('change', onControlsChange);

    const onVisibilityChange = () => {
      if (!document.hidden && stageActiveRef.current) {
        lastTime = performance.now();
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Responsive ResizeObserver on fixed viewport sizer coalesced into unified rAF sync
    const resizeObserver = new ResizeObserver(() => {
      if (isDisposed) return;
      if (scheduleSyncRef.current) {
        scheduleSyncRef.current();
      } else {
        const w = Math.max(1, Math.round(sizer.clientWidth || window.innerWidth));
        const h = Math.max(1, Math.round(sizer.clientHeight || window.innerHeight));
        syncRendererToViewportRef.current?.(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(sizer);

    applyInteractionPolicy();
    requestRender();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.clearTimeout(resumeIdleTimeout);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onTouchPointerGuard, { capture: true });
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();

      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      orvynModel.dispose();
      shadowPlaneGeo.dispose();
      disposeOrvynMaterials(materials);
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      selectFinishTriggerRef.current = null;
      resetTriggerRef.current = null;
      requestRenderRef.current = null;
      syncInteractionPolicyRef.current = null;
      updateNarrativePoseRef.current = null;
      syncRendererToViewportRef.current = null;
    };
  }, []);

  // Coordinate the single persistent stage window continuously across narrative corridors
  useEffect(() => {
    let rafSync = 0;

    interface SlotMeasurement {
      id: OrvynStageSlotId;
      slotRect: DOMRect;
      secRect: DOMRect;
      secCenter: number;
      secStartCenter: number;
      secEndCenter: number;
      slotCenterX: number;
      slotCenterY: number;
    }

    const measureSlot = (id: OrvynStageSlotId, vh: number): SlotMeasurement | null => {
      const el = slotsRef.current[id];
      if (!el) return null;
      const slotRect = el.getBoundingClientRect();
      if (slotRect.width < 2 || slotRect.height < 2) return null;
      const secEl = el.closest('section');
      const secRect = secEl ? secEl.getBoundingClientRect() : slotRect;
      const secCenter = secRect.top + secRect.height / 2;
      const isHoldTrack = id === 'the-object' && secRect.height > vh;
      const secStartCenter = isHoldTrack ? secRect.top + vh / 2 : secCenter;
      const secEndCenter = isHoldTrack ? secRect.bottom - vh / 2 : secCenter;
      return {
        id,
        slotRect,
        secRect,
        secCenter,
        secStartCenter,
        secEndCenter,
        slotCenterX: slotRect.left + slotRect.width / 2,
        slotCenterY: slotRect.top + slotRect.height / 2,
      };
    };

    interface CorridorEvaluation {
      corridor: 'act1' | 'engineering' | 'act2';
      visH: number;
      activeId: OrvynStageSlotId;
      clipLeft: number;
      clipTop: number;
      clipW: number;
      clipH: number;
      mountCenterX: number;
      mountCenterY: number;
      opacity: number;
      pose: Omit<NarrativePoseUpdate, 'wasActive' | 'snapImmediate' | 'fromScroll'>;
    }

    const evaluateCorridor = (
      corridor: 'act1' | 'act2',
      nodes: SlotMeasurement[],
      vw: number,
      vh: number
    ): CorridorEvaluation | null => {
      const firstSec = nodes[0].secRect;
      const lastSec = nodes[nodes.length - 1].secRect;
      const visTop = Math.max(0, firstSec.top);
      const visBottom = Math.min(vh, lastSec.bottom);
      const visH = Math.max(0, visBottom - visTop);
      if (visH <= 1) return null;

      const vc = vh / 2;
      const getEntryCenter = (node: SlotMeasurement): number => {
        if (corridor === 'act2' && node.id === 'presence') {
          const presH = node.secRect.height;
          const plateauTop = Math.max((vh - presH) / 2, Math.min(presH, vh) * 0.25);
          return node.secRect.top + vc - plateauTop;
        }
        return node.secStartCenter;
      };
      const getExitCenter = (node: SlotMeasurement): number => {
        if (corridor === 'act2' && node.id === 'presence') {
          return getEntryCenter(node);
        }
        return node.secEndCenter;
      };

      let idxA = 0;
      let idxB = 0;
      let segT = 0;

      if (nodes.length === 1 || vc <= getEntryCenter(nodes[0])) {
        idxA = 0;
        idxB = 0;
        segT = 0;
      } else if (vc >= getExitCenter(nodes[nodes.length - 1])) {
        idxA = nodes.length - 1;
        idxB = nodes.length - 1;
        segT = 1;
      } else {
        let matchedHold = false;
        for (let i = 0; i < nodes.length; i++) {
          if (vc >= getEntryCenter(nodes[i]) && vc <= getExitCenter(nodes[i])) {
            idxA = i;
            idxB = i;
            segT = 0;
            matchedHold = true;
            break;
          }
        }
        if (!matchedHold) {
          for (let i = 0; i < nodes.length - 1; i++) {
            const exitA = getExitCenter(nodes[i]);
            const entryB = getEntryCenter(nodes[i + 1]);
            if (vc >= exitA && vc <= entryB) {
              idxA = i;
              idxB = i + 1;
              const span = Math.max(1, entryB - exitA);
              segT = clamp01((vc - exitA) / span);
              break;
            }
          }
        }
      }

      const nodeA = nodes[idxA];
      const nodeB = nodes[idxB];
      const u = smoothstep(segT);

      const specA = getNodeCameraSpec(
        nodeA.id,
        nodeA.slotRect.width,
        nodeA.slotRect.height,
        vw,
        vh,
        finishRef.current
      );
      const specB = getNodeCameraSpec(
        nodeB.id,
        nodeB.slotRect.width,
        nodeB.slotRect.height,
        vw,
        vh,
        finishRef.current
      );

      const activeId = segT < 0.5 ? nodeA.id : nodeB.id;
      const aspect = vw / Math.max(1, vh);
      const targetY = aspect < 0.85 ? 0.02 : 0.04;

      // Compute stage window bounds: continuous full corridor on desktop, smooth bounded slot glide on mobile
      const isDesktopCorridor = vw >= 768;
      let clipTop = visTop;
      let clipBottom = visBottom;
      if (!isDesktopCorridor) {
        const interpTop = lerp(nodeA.slotRect.top, nodeB.slotRect.top, segT);
        const interpBottom = lerp(nodeA.slotRect.bottom, nodeB.slotRect.bottom, segT);
        clipTop = Math.max(visTop, interpTop);
        clipBottom = Math.min(visBottom, interpBottom);
      }

      const clipH = Math.max(0, clipBottom - clipTop);
      if (clipH <= 1) return null;

      // Smoothly track interpolated slot center so the 3D object never teleports across chapter boundaries
      const mountCenterX = lerp(nodeA.slotCenterX, nodeB.slotCenterX, segT);
      const mountCenterY = lerp(nodeA.slotCenterY, nodeB.slotCenterY, segT);

      // Opacity policy: smooth fade into Silence on desktop, gentle attenuate at mobile exit / Act II entry
      const opA = nodeA.id === 'the-silence' ? 0.24 : 1;
      const opB = nodeB.id === 'the-silence' ? 0.24 : 1;
      let opacity = lerp(opA, opB, u);

      if (corridor === 'act1' && !isDesktopCorridor && lastSec.bottom < vh * 0.42) {
        opacity *= clamp01(lastSec.bottom / (vh * 0.42));
      } else if (corridor === 'act2' && firstSec.top > vh * 0.35) {
        const reveal = clamp01((vh - firstSec.top) / (vh * 0.65));
        opacity *= lerp(0.18, 1, smoothstep(reveal));
      }

      const slotW = lerp(nodeA.slotRect.width, nodeB.slotRect.width, u);
      const slotH = lerp(nodeA.slotRect.height, nodeB.slotRect.height, u);

      return {
        corridor,
        visH,
        activeId,
        clipLeft: 0,
        clipTop,
        clipW: vw,
        clipH,
        mountCenterX,
        mountCenterY,
        opacity,
        pose: {
          corridor,
          slotId: activeId,
          slotW,
          slotH,
          targetX: lerp(specA.targetX, specB.targetX, u),
          targetY,
          targetZ: 0,
          radius: lerp(specA.radius, specB.radius, u),
          polar: lerp(specA.polar, specB.polar, u),
          azimuthOverride: null,
          act1YawOffset: lerp(specA.act1YawOffset, specB.act1YawOffset, u),
          act2BlendT:
            nodeA.id === 'presence' ? 1 : nodeB.id === 'presence' ? u : 0,
          autoRotateSpeed: lerp(specA.autoRotateSpeed, specB.autoRotateSpeed, u),
        },
      };
    };

    // Live Act I azimuth anchor captured continuously before leaving Silence
    const getAct1ExitAzimuth = () => act1AzimuthRef.current;

    const evaluateBridgedCorridor = (
      mode: 'desktop-full' | 'mobile-full' | 'mobile-eng-act2',
      nodes: {
        awakening: SlotMeasurement | null;
        theObject: SlotMeasurement | null;
        theSilence: SlotMeasurement | null;
        engineering: SlotMeasurement | null;
        yourFrequency: SlotMeasurement | null;
        presence: SlotMeasurement | null;
      },
      vw: number,
      vh: number,
      act1AzimuthEstimate: number
    ): CorridorEvaluation | null => {
      const eng = nodes.engineering;
      const yf = nodes.yourFrequency;
      const pres = nodes.presence;
      if (!eng || !yf || !pres) return null;

      const finishSpec = ORVYN_FINISH_MAP[finishRef.current];
      const aspect = vw / Math.max(1, vh);
      const baseY = aspect < 0.85 ? 0.02 : 0.04;
      const vc = vh / 2;

      const engStartCenter = eng.secRect.top + vh / 2;
      const engEndCenter = eng.secRect.bottom - vh / 2;
      const stickySpan = Math.max(1, eng.secRect.height - vh);
      const engProgress = clamp01(-eng.secRect.top / stickySpan);

      const engFitted = computeFittedCameraDistance(
        eng.slotRect.width,
        eng.slotRect.height,
        vw,
        vh
      );
      const engStartPose = evaluateEngineeringTimeline(
        0,
        finishSpec,
        engFitted,
        vw,
        vh,
        reducedMotionRef.current
      );
      const engEndPose = evaluateEngineeringTimeline(
        1,
        finishSpec,
        engFitted,
        vw,
        vh,
        reducedMotionRef.current
      );

      if (mode === 'desktop-full') {
        const awk = nodes.awakening;
        const obj = nodes.theObject;
        const sil = nodes.theSilence;
        if (!awk || !obj || !sil) return null;

        const visTop = Math.max(0, awk.secRect.top);
        const visBottom = Math.min(vh, pres.secRect.bottom);
        const visH = Math.max(0, visBottom - visTop);
        if (visH <= 1) return null;

        // Zone 1: Act I (awakening -> the-object -> the-silence)
        if (vc <= sil.secCenter) {
          return evaluateCorridor('act1', [awk, obj, sil], vw, vh);
        }

        const isEngineeringDesktop = vw >= 1024;

        // Zone 2: Silence -> Engineering Overview handoff
        if (vc < engStartCenter) {
          const span = Math.max(1, engStartCenter - sil.secCenter);
          const t = clamp01((vc - sil.secCenter) / span);
          const u = smoothstep(t);
          const silSpec = getNodeCameraSpec(
            'the-silence',
            sil.slotRect.width,
            sil.slotRect.height,
            vw,
            vh,
            finishRef.current
          );
          const activeId: OrvynStageSlotId = t < 0.5 ? 'the-silence' : 'engineering';
          const slotW = lerp(sil.slotRect.width, eng.slotRect.width, u);
          const slotH = lerp(sil.slotRect.height, eng.slotRect.height, u);

          // Below 1024px, Engineering uses the restricted 48dvh slot + lg:hidden edge vignette.
          // Hand off across the Silence boundary before entering the clipped Engineering window
          // so the z-10 vignette strips never cross an unclipped canvas.
          let clipTop = visTop;
          let clipBottom = visBottom;
          let mountCenterX = lerp(sil.slotCenterX, eng.slotCenterX, t);
          let mountCenterY = lerp(sil.slotCenterY, eng.slotCenterY, t);
          let opacity = lerp(0.24, 1.0, u);

          if (!isEngineeringDesktop) {
            if (t < 0.45) {
              clipBottom = Math.min(visBottom, eng.secRect.top);
              mountCenterX = sil.slotCenterX;
              mountCenterY = sil.slotCenterY;
              opacity = lerp(0.24, 0, smoothstep(t / 0.45));
            } else {
              clipTop = Math.max(visTop, eng.slotRect.top);
              clipBottom = Math.min(visBottom, eng.slotRect.bottom);
              mountCenterX = eng.slotCenterX;
              mountCenterY = eng.slotCenterY;
              opacity = smoothstep((t - 0.45) / 0.55);
            }
          }

          const clipH = Math.max(0, clipBottom - clipTop);
          if (clipH <= 1 && opacity > 0.01) {
            opacity = 0;
          }

          return {
            corridor: (t < 0.5 ? 'act1' : 'engineering') as 'act1' | 'engineering',
            visH,
            activeId,
            clipLeft: 0,
            clipTop,
            clipW: vw,
            clipH,
            mountCenterX,
            mountCenterY,
            opacity,
            pose: {
              corridor: 'engineering' as const,
              slotId: activeId,
              slotW,
              slotH,
              targetX: lerp(silSpec.targetX, engStartPose.targetX, u),
              targetY: lerp(baseY, engStartPose.targetY, u),
              targetZ: lerp(0, engStartPose.targetZ, u),
              radius: lerp(silSpec.radius, engStartPose.radius, u),
              polar: lerp(silSpec.polar, engStartPose.polar, u),
              azimuthOverride: lerpAngle(act1AzimuthEstimate, engStartPose.azimuth, u),
              act1YawOffset: 0,
              act2BlendT: 0,
              autoRotateSpeed: 0,
            },
          };
        }

        // Zone 3: Engineering 6-stop exploration
        if (vc <= engEndCenter) {
          const engPose = evaluateEngineeringTimeline(
            engProgress,
            finishSpec,
            engFitted,
            vw,
            vh,
            reducedMotionRef.current
          );
          const clipTop = isEngineeringDesktop ? visTop : Math.max(visTop, eng.slotRect.top);
          const clipBottom = isEngineeringDesktop
            ? visBottom
            : Math.min(visBottom, eng.slotRect.bottom);
          const clipH = Math.max(0, clipBottom - clipTop);
          if (clipH <= 1) return null;

          return {
            corridor: 'engineering' as const,
            visH,
            activeId: 'engineering' as const,
            clipLeft: 0,
            clipTop,
            clipW: vw,
            clipH,
            mountCenterX: eng.slotCenterX,
            mountCenterY: eng.slotCenterY,
            opacity: 1,
            pose: {
              corridor: 'engineering' as const,
              slotId: 'engineering' as const,
              slotW: eng.slotRect.width,
              slotH: eng.slotRect.height,
              targetX: engPose.targetX,
              targetY: engPose.targetY,
              targetZ: engPose.targetZ,
              radius: engPose.radius,
              polar: engPose.polar,
              azimuthOverride: engPose.azimuth,
              act1YawOffset: 0,
              act2BlendT: 0,
              autoRotateSpeed: 0,
            },
          };
        }

        // Zone 4: Engineering Return -> Your Frequency handoff
        if (vc < yf.secCenter) {
          const span = Math.max(1, yf.secCenter - engEndCenter);
          const t = clamp01((vc - engEndCenter) / span);
          const u = smoothstep(t);
          const yfSpec = getNodeCameraSpec(
            'your-frequency',
            yf.slotRect.width,
            yf.slotRect.height,
            vw,
            vh,
            finishRef.current
          );
          const activeId: OrvynStageSlotId = t < 0.5 ? 'engineering' : 'your-frequency';

          const clipTop = isEngineeringDesktop
            ? visTop
            : Math.max(visTop, lerp(eng.slotRect.top, yf.slotRect.top, t));
          const clipBottom = isEngineeringDesktop
            ? visBottom
            : Math.min(visBottom, lerp(eng.slotRect.bottom, yf.slotRect.bottom, t));
          const clipH = Math.max(0, clipBottom - clipTop);
          if (clipH <= 1) return null;

          return {
            corridor: (t < 0.5 ? 'engineering' : 'act2') as 'engineering' | 'act2',
            visH,
            activeId,
            clipLeft: 0,
            clipTop,
            clipW: vw,
            clipH,
            mountCenterX: lerp(eng.slotCenterX, yf.slotCenterX, t),
            mountCenterY: lerp(eng.slotCenterY, yf.slotCenterY, t),
            opacity: 1,
            pose: {
              corridor: 'engineering' as const,
              slotId: activeId,
              slotW: lerp(eng.slotRect.width, yf.slotRect.width, u),
              slotH: lerp(eng.slotRect.height, yf.slotRect.height, u),
              targetX: lerp(engEndPose.targetX, yfSpec.targetX, u),
              targetY: lerp(engEndPose.targetY, baseY, u),
              targetZ: lerp(engEndPose.targetZ, 0, u),
              radius: lerp(engEndPose.radius, yfSpec.radius, u),
              polar: lerp(engEndPose.polar, yfSpec.polar, u),
              azimuthOverride: lerpAngle(engEndPose.azimuth, finishSpec.cameraAzimuth, u),
              act1YawOffset: 0,
              act2BlendT: 0,
              autoRotateSpeed: 0,
            },
          };
        }

        // Zone 5: Act II (your-frequency -> presence)
        const act2Res = evaluateCorridor('act2', [yf, pres], vw, vh);
        if (act2Res) {
          act2Res.clipTop = visTop;
          act2Res.clipH = visH;
        }
        return act2Res;
      }

      // Mobile / Desktop Reduced-Motion Corridor: continuous deterministic handoff across THE OBJECT -> THE SILENCE -> THE ENGINEERING
      if (mode === 'mobile-full') {
        const awk = nodes.awakening;
        const obj = nodes.theObject;
        if (awk && obj) {
          if (vc <= obj.secEndCenter) {
            return evaluateCorridor('act1', [awk, obj], vw, vh);
          }

          if (vc < engStartCenter) {
            const span = Math.max(1, engStartCenter - obj.secEndCenter);
            const t = clamp01((vc - obj.secEndCenter) / span);
            const u = smoothstep(t);
            const objSpec = getNodeCameraSpec(
              'the-object',
              obj.slotRect.width,
              obj.slotRect.height,
              vw,
              vh,
              finishRef.current
            );
            const isEngineeringDesktop = vw >= 1024;
            const isDesktopCorridor = vw >= 768;
            const visTop = Math.max(0, awk.secRect.top);
            const visBottom = Math.min(vh, pres.secRect.bottom);
            const visH = Math.max(0, visBottom - visTop);
            if (visH <= 1) return null;

            const tCross = 0.52;
            const activeId: OrvynStageSlotId = t < tCross ? 'the-object' : 'engineering';
            const slotW = lerp(obj.slotRect.width, eng.slotRect.width, u);
            const slotH = lerp(obj.slotRect.height, eng.slotRect.height, u);

            let clipTop = visTop;
            let clipBottom = visBottom;
            let mountCenterX = obj.slotCenterX;
            let mountCenterY = obj.slotCenterY;
            let opacity = 0;

            if (t < tCross) {
              if (!isDesktopCorridor) {
                clipTop = Math.max(visTop, obj.slotRect.top);
                clipBottom = Math.min(visBottom, obj.slotRect.bottom);
              }
              opacity = 1 - smoothstep(t / tCross);
            } else {
              if (isEngineeringDesktop) {
                clipTop = Math.max(visTop, eng.secRect.top);
                clipBottom = visBottom;
              } else {
                clipTop = Math.max(visTop, eng.slotRect.top);
                clipBottom = Math.min(visBottom, eng.slotRect.bottom);
              }
              mountCenterX = eng.slotCenterX;
              mountCenterY = eng.slotCenterY;
              const slotReveal = isEngineeringDesktop
                ? clamp01((vh - eng.secRect.top) / (vh * 0.6))
                : clamp01((vh - eng.slotRect.top) / Math.max(1, eng.slotRect.height * 0.55));
              opacity = smoothstep((t - tCross) / (1 - tCross)) * smoothstep(slotReveal);
            }

            const clipH = Math.max(0, clipBottom - clipTop);
            if (clipH <= 1 && opacity > 0.01) {
              opacity = 0;
            }

            return {
              corridor: (t < tCross ? 'act1' : 'engineering') as 'act1' | 'engineering',
              visH,
              activeId,
              clipLeft: 0,
              clipTop,
              clipW: vw,
              clipH,
              mountCenterX,
              mountCenterY,
              opacity,
              pose: {
                corridor: 'engineering' as const,
                slotId: activeId,
                slotW,
                slotH,
                targetX: lerp(objSpec.targetX, engStartPose.targetX, u),
                targetY: lerp(baseY, engStartPose.targetY, u),
                targetZ: lerp(0, engStartPose.targetZ, u),
                radius: lerp(objSpec.radius, engStartPose.radius, u),
                polar: lerp(objSpec.polar, engStartPose.polar, u),
                azimuthOverride: lerpAngle(act1AzimuthEstimate, engStartPose.azimuth, u),
                act1YawOffset: 0,
                act2BlendT: 0,
                autoRotateSpeed: 0,
              },
            };
          }
        }
      }

      // Mobile / Desktop Reduced-Motion Corridor B: engineering -> your-frequency -> presence
      const visTop = Math.max(0, eng.secRect.top);
      const visBottom = Math.min(vh, pres.secRect.bottom);
      const visH = Math.max(0, visBottom - visTop);
      if (visH <= 1) return null;

      const isDesktopReduced = vw >= 768;
      const isEngineeringDesktop = vw >= 1024;

      if (vc <= engEndCenter) {
        const engPose = evaluateEngineeringTimeline(
          engProgress,
          finishSpec,
          engFitted,
          vw,
          vh,
          reducedMotionRef.current
        );
        const clipTop = isEngineeringDesktop ? visTop : Math.max(visTop, eng.slotRect.top);
        const clipBottom = isEngineeringDesktop
          ? visBottom
          : Math.min(visBottom, eng.slotRect.bottom);
        const clipH = Math.max(0, clipBottom - clipTop);
        if (clipH <= 1) return null;

        let opacity = 1;
        if (eng.secRect.top > vh * 0.25) {
          opacity = smoothstep(clamp01((vh * 0.85 - eng.secRect.top) / (vh * 0.6)));
        }

        return {
          corridor: 'engineering' as const,
          visH,
          activeId: 'engineering' as const,
          clipLeft: 0,
          clipTop,
          clipW: vw,
          clipH,
          mountCenterX: eng.slotCenterX,
          mountCenterY: eng.slotCenterY,
          opacity,
          pose: {
            corridor: 'engineering' as const,
            slotId: 'engineering' as const,
            slotW: eng.slotRect.width,
            slotH: eng.slotRect.height,
            targetX: engPose.targetX,
            targetY: engPose.targetY,
            targetZ: engPose.targetZ,
            radius: engPose.radius,
            polar: engPose.polar,
            azimuthOverride: engPose.azimuth,
            act1YawOffset: 0,
            act2BlendT: 0,
            autoRotateSpeed: 0,
          },
        };
      }

      if (vc < yf.secCenter) {
        const span = Math.max(1, yf.secCenter - engEndCenter);
        const t = clamp01((vc - engEndCenter) / span);
        const u = smoothstep(t);
        const yfSpec = getNodeCameraSpec(
          'your-frequency',
          yf.slotRect.width,
          yf.slotRect.height,
          vw,
          vh,
          finishRef.current
        );
        const activeId: OrvynStageSlotId = t < 0.5 ? 'engineering' : 'your-frequency';

        const clipTop = isEngineeringDesktop
          ? visTop
          : Math.max(visTop, lerp(eng.slotRect.top, yf.slotRect.top, t));
        const clipBottom = isEngineeringDesktop
          ? visBottom
          : Math.min(visBottom, lerp(eng.slotRect.bottom, yf.slotRect.bottom, t));
        const clipH = Math.max(0, clipBottom - clipTop);
        if (clipH <= 1) return null;

        return {
          corridor: (t < 0.5 ? 'engineering' : 'act2') as 'engineering' | 'act2',
          visH,
          activeId,
          clipLeft: 0,
          clipTop,
          clipW: vw,
          clipH,
          mountCenterX: lerp(eng.slotCenterX, yf.slotCenterX, t),
          mountCenterY: lerp(eng.slotCenterY, yf.slotCenterY, t),
          opacity: 1,
          pose: {
            corridor: 'engineering' as const,
            slotId: activeId,
            slotW: lerp(eng.slotRect.width, yf.slotRect.width, u),
            slotH: lerp(eng.slotRect.height, yf.slotRect.height, u),
            targetX: lerp(engEndPose.targetX, yfSpec.targetX, u),
            targetY: lerp(engEndPose.targetY, baseY, u),
            targetZ: lerp(engEndPose.targetZ, 0, u),
            radius: lerp(engEndPose.radius, yfSpec.radius, u),
            polar: lerp(engEndPose.polar, yfSpec.polar, u),
            azimuthOverride: lerpAngle(engEndPose.azimuth, finishSpec.cameraAzimuth, u),
            act1YawOffset: 0,
            act2BlendT: 0,
            autoRotateSpeed: 0,
          },
        };
      }

      const act2Res = evaluateCorridor('act2', [yf, pres], vw, vh);
      if (act2Res && isDesktopReduced) {
        act2Res.clipTop = visTop;
        act2Res.clipH = visH;
      }
      return act2Res;
    };

    let lastObservedScrollY = window.scrollY;
    let lastEnteredEngAzimuth: number | null = null;

    const syncStageWindow = () => {
      if (rafSync) {
        cancelAnimationFrame(rafSync);
        rafSync = 0;
      }
      stageSyncDirtyRef.current = false;
      const clipEl = stageClipRef.current;
      const mountEl = mountRef.current;
      const sizerEl = viewportSizerRef.current;
      if (!clipEl || !mountEl || !sizerEl) return;

      const curScrollY = window.scrollY;
      const fromScroll = Math.abs(curScrollY - lastObservedScrollY) > 0.5;
      lastObservedScrollY = curScrollY;

      const vw = Math.max(1, Math.round(sizerEl.clientWidth || window.innerWidth));
      const vh = Math.max(1, Math.round(sizerEl.clientHeight || window.innerHeight));

      // Keep renderer and camera aspect synchronized with authoritative viewport dims on the same frame
      syncRendererToViewportRef.current?.(vw, vh);

      // Batch all DOM measurements before writing styles (zero forced reflows)
      const mAwk = measureSlot('awakening', vh);
      const mObj = measureSlot('the-object', vh);
      const mSil = vw >= 768 && !reducedMotionRef.current ? measureSlot('the-silence', vh) : null;
      const mEng = measureSlot('engineering', vh);
      const mYf = measureSlot('your-frequency', vh);
      const mPres = measureSlot('presence', vh);

      // Track normalized Engineering traversal progress [0..1] for continuous scroll coordination
      if (mEng) {
        const stickySpan = Math.max(1, mEng.secRect.height - vh);
        const nextEngProgress = clamp01(-mEng.secRect.top / stickySpan);
        if (Math.abs(nextEngProgress - engineeringProgressRef.current) > 0.0005) {
          engineeringProgressRef.current = nextEngProgress;
          engineeringListenersRef.current.forEach((listener) => listener(nextEngProgress));
        }
      }

      let winner: CorridorEvaluation | null = null;

      if (ENGINEERING_STAGE_VISIBLE) {
        if (vw >= 768 && !reducedMotionRef.current && mAwk && mObj && mSil && mEng && mYf && mPres) {
          if (vh / 2 <= mSil.secCenter || lastEnteredEngAzimuth === null) {
            lastEnteredEngAzimuth = getAct1ExitAzimuth();
          }
          winner = evaluateBridgedCorridor(
            'desktop-full',
            {
              awakening: mAwk,
              theObject: mObj,
              theSilence: mSil,
              engineering: mEng,
              yourFrequency: mYf,
              presence: mPres,
            },
            vw,
            vh,
            lastEnteredEngAzimuth
          );
        } else if (mAwk && mObj && mEng && mYf && mPres) {
          if (vh / 2 <= mObj.secEndCenter || lastEnteredEngAzimuth === null) {
            lastEnteredEngAzimuth = getAct1ExitAzimuth();
          }
          winner = evaluateBridgedCorridor(
            'mobile-full',
            {
              awakening: mAwk,
              theObject: mObj,
              theSilence: mSil,
              engineering: mEng,
              yourFrequency: mYf,
              presence: mPres,
            },
            vw,
            vh,
            lastEnteredEngAzimuth
          );
        } else {
          const act1Raw = [mAwk, mObj].filter((m): m is SlotMeasurement => m !== null);
          const act1Eval = act1Raw.length ? evaluateCorridor('act1', act1Raw, vw, vh) : null;
          const engAct2Eval = evaluateBridgedCorridor(
            'mobile-eng-act2',
            {
              awakening: mAwk,
              theObject: mObj,
              theSilence: mSil,
              engineering: mEng,
              yourFrequency: mYf,
              presence: mPres,
            },
            vw,
            vh,
            getAct1ExitAzimuth()
          );
          winner = act1Eval || engAct2Eval;
        }
      } else {
        const act1Raw = [mAwk, mObj, mSil].filter((m): m is SlotMeasurement => m !== null);
        const act2Raw = [mYf, mPres].filter((m): m is SlotMeasurement => m !== null);
        const act1Eval = act1Raw.length ? evaluateCorridor('act1', act1Raw, vw, vh) : null;
        const act2Eval = act2Raw.length ? evaluateCorridor('act2', act2Raw, vw, vh) : null;
        winner =
          act1Eval && act2Eval
            ? act1Eval.visH >= act2Eval.visH
              ? act1Eval
              : act2Eval
            : act1Eval || act2Eval;
      }

      const prevSlot = activeSlotRef.current;
      const prevCorridor = activeCorridorRef.current;
      const prevActive = stageActiveRef.current;

      const stageVisible = winner !== null && winner.opacity > 0.01;

      if (stageVisible && winner) {
        const mountOffsetX = winner.mountCenterX - vw / 2 - winner.clipLeft;
        const mountOffsetY = winner.mountCenterY - vh / 2 - winner.clipTop;

        clipEl.style.visibility = 'visible';
        clipEl.style.transition = 'none';
        clipEl.style.transform = `translate3d(${winner.clipLeft.toFixed(2)}px, ${winner.clipTop.toFixed(2)}px, 0)`;
        clipEl.style.width = `${winner.clipW.toFixed(2)}px`;
        clipEl.style.height = `${winner.clipH.toFixed(2)}px`;
        clipEl.style.opacity = String(Number(winner.opacity.toFixed(4)));
        // Unified z-index: 5 sits above section backgrounds (auto) and strictly below Silence veil (6), editorial copy/controls (20), and Footer (20)
        clipEl.style.zIndex = '5';

        mountEl.style.width = `${vw}px`;
        mountEl.style.height = `${vh}px`;
        mountEl.style.transform = `translate3d(${mountOffsetX.toFixed(2)}px, ${mountOffsetY.toFixed(2)}px, 0)`;

        stageActiveRef.current = true;
        activeCorridorRef.current = winner.corridor;

        const slotChanged = winner.activeId !== prevSlot;
        const corridorChanged = winner.corridor !== prevCorridor;
        if (slotChanged || !prevActive) {
          if (inspectingRef.current && slotChanged) {
            inspectingRef.current = false;
            setIsInspecting(false);
          }
          activeSlotRef.current = winner.activeId;
          setActiveSlot(winner.activeId);
        }

        updateNarrativePoseRef.current?.({
          ...winner.pose,
          wasActive: ENGINEERING_STAGE_VISIBLE
            ? prevActive && !(corridorChanged && (prevCorridor === 'act1' && winner.corridor === 'act2'))
            : prevActive && !corridorChanged,
          snapImmediate: !prevActive || (!ENGINEERING_STAGE_VISIBLE && corridorChanged),
          fromScroll,
        });
      } else {
        if (prevActive) {
          clipEl.style.transition = 'none';
          clipEl.style.opacity = '0';
          clipEl.style.visibility = 'hidden';
          clipEl.style.pointerEvents = 'none';
          clipEl.style.width = '0px';
          clipEl.style.height = '0px';
          clipEl.style.transform = 'translate3d(-9999px, -9999px, 0)';
        }

        stageActiveRef.current = false;
        activeCorridorRef.current = null;

        if (prevSlot !== null || prevActive) {
          if (inspectingRef.current) {
            inspectingRef.current = false;
            setIsInspecting(false);
          }
          activeSlotRef.current = null;
          setActiveSlot(null);
          updateNarrativePoseRef.current?.(null);
        }
      }
    };

    syncStageWindowRef.current = syncStageWindow;

    const scheduleSync = () => {
      stageSyncDirtyRef.current = true;
      if (!rafSync) {
        rafSync = requestAnimationFrame(() => {
          rafSync = 0;
          if (stageSyncDirtyRef.current) {
            syncStageWindow();
          }
        });
      }
      requestRenderRef.current?.();
    };

    scheduleSyncRef.current = scheduleSync;

    const io = new IntersectionObserver(scheduleSync, {
      threshold: [0, 0.25, 0.5, 0.75, 1],
    });
    Object.values(slotsRef.current).forEach((el) => {
      if (el) io.observe(el);
    });

    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    syncStageWindow();

    return () => {
      cancelAnimationFrame(rafSync);
      io.disconnect();
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      syncStageWindowRef.current = null;
      scheduleSyncRef.current = null;
    };
  }, [prefersReducedMotion]);

  const registerSlot = useCallback((slotId: OrvynStageSlotId, el: HTMLElement | null) => {
    slotsRef.current[slotId] = el;
  }, []);

  const selectFinish = useCallback((finishId: OrvynFinishId) => {
    setSelectedFinish(finishId);
    selectFinishTriggerRef.current?.(finishId);
  }, []);

  const resetView = useCallback(() => {
    resetTriggerRef.current?.();
  }, []);

  const toggleAutoRotate = useCallback(() => {
    setIsAutoRotate((prev) => !prev);
  }, []);

  const toggleInspecting = useCallback(() => {
    setIsInspecting((prev) => !prev);
  }, []);

  const exitInspecting = useCallback(() => {
    setIsInspecting(false);
  }, []);

  const getEngineeringProgress = useCallback(() => engineeringProgressRef.current, []);

  const subscribeEngineeringProgress = useCallback(
    (listener: (progress: number) => void) => {
      engineeringListenersRef.current.add(listener);
      listener(engineeringProgressRef.current);
      return () => {
        engineeringListenersRef.current.delete(listener);
      };
    },
    []
  );

  const value = useMemo<OrvynStageContextValue>(
    () => ({
      selectedFinish,
      activeSlot,
      isAutoRotate,
      isTouchDevice,
      isInspecting,
      prefersReducedMotion,
      webglError,
      selectFinish,
      toggleAutoRotate,
      toggleInspecting,
      exitInspecting,
      resetView,
      registerSlot,
      getEngineeringProgress,
      subscribeEngineeringProgress,
    }),
    [
      selectedFinish,
      activeSlot,
      isAutoRotate,
      isTouchDevice,
      isInspecting,
      prefersReducedMotion,
      webglError,
      selectFinish,
      toggleAutoRotate,
      toggleInspecting,
      exitInspecting,
      resetView,
      registerSlot,
      getEngineeringProgress,
      subscribeEngineeringProgress,
    ]
  );

  return (
    <OrvynStageContext.Provider value={value}>
      {/* Fixed 100vw x 100dvh sizer for stable ResizeObserver measurements */}
      <div
        ref={viewportSizerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
      />

      {/* Single Persistent WebGL Stage Window (continuous corridor-masked studio viewport) */}
      <div
        ref={stageClipRef}
        aria-hidden="true"
        className="fixed left-0 top-0 overflow-hidden motion-reduce:transition-none"
        style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
      >
        <div
          ref={mountRef}
          className="absolute left-0 top-0"
        />
      </div>

      {children}
    </OrvynStageContext.Provider>
  );
};

export interface OrvynStageFallbackProps {
  className?: string;
}

export const OrvynStageFallback: React.FC<OrvynStageFallbackProps> = ({ className = '' }) => {
  const { webglError } = useOrvynStage();
  if (!webglError) return null;

  return (
    <div
      className={`absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#08090B] p-6 text-center ${className}`}
      role="alert"
    >
      <svg
        width="120"
        height="120"
        viewBox="0 0 140 140"
        fill="none"
        aria-hidden="true"
        className="mb-5 text-[#8C929E]"
      >
        <path
          d="M28 76C28 45 46 24 70 24C94 24 112 45 112 76"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <rect x="20" y="72" width="22" height="40" rx="11" stroke="currentColor" strokeWidth="4" />
        <rect x="98" y="72" width="22" height="40" rx="11" stroke="currentColor" strokeWidth="4" />
        <circle cx="31" cy="92" r="5" stroke="#C51F32" strokeWidth="2" />
        <circle cx="109" cy="92" r="5" stroke="#C51F32" strokeWidth="2" />
      </svg>
      <p className="font-display text-lg font-medium tracking-[0.14em] text-[#F2F3F5]">ORVYN ONE</p>
      <p className="mt-2 max-w-sm text-sm text-[#8C929E]">{webglError}</p>
    </div>
  );
};

export { ORVYN_FINISHES, ORVYN_FINISH_MAP };
export default OrvynStageProvider;
