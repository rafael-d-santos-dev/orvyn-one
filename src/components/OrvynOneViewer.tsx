import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Pause, Play, RotateCcw } from 'lucide-react';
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

export interface OrvynOneViewerProps {
  className?: string;
}

// Module-scope reusable math objects for zero per-frame allocations
const _offset = new THREE.Vector3();
const _sphCurrent = new THREE.Spherical();
const _targetCenter = new THREE.Vector3();

function computeDefaultTarget(width: number, height: number): THREE.Vector3 {
  const aspect = width / Math.max(1, height);
  // Shift target slightly downward on narrow portrait viewports so product sits cleanly above bottom selector
  const y = aspect < 0.85 ? -0.08 : 0.02;
  return new THREE.Vector3(0, y, 0);
}

function computeDefaultCameraPos(width: number, height: number): THREE.Vector3 {
  const aspect = width / Math.max(1, height);
  const distanceScale = aspect < 0.85 ? THREE.MathUtils.clamp(1.02 / aspect, 1.12, 1.62) : 1.0;
  const spec = ORVYN_FINISH_MAP.graphite;
  const radius = 4.17 * distanceScale;
  const target = computeDefaultTarget(width, height);
  const pos = new THREE.Vector3().setFromSphericalCoords(
    radius,
    spec.cameraPolar,
    spec.cameraAzimuth
  );
  return pos.add(target);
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

export const OrvynOneViewer: React.FC<OrvynOneViewerProps> = ({ className = '' }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [selectedFinish, setSelectedFinish] = useState<OrvynFinishId>('graphite');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  // Mutable refs for stable WebGL lifecycle without re-mounting canvas
  const finishRef = useRef<OrvynFinishId>('graphite');
  const autoRotateRef = useRef<boolean>(isAutoRotate);
  const reducedMotionRef = useRef<boolean>(prefersReducedMotion);
  const selectFinishTriggerRef = useRef<((finishId: OrvynFinishId) => void) | null>(null);
  const resetTriggerRef = useRef<(() => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    autoRotateRef.current = isAutoRotate;
    requestRenderRef.current?.();
  }, [isAutoRotate]);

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

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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
        alpha: false,
      });
    } catch {
      setWebglError('Unable to initialize the 3D graphics context.');
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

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
    const bgColor = new THREE.Color('#0b0c0e');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#0b0c0e', 0.055);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(34, width / Math.max(1, height), 0.1, 40);
    const defaultTarget = computeDefaultTarget(width, height);
    camera.position.copy(computeDefaultCameraPos(width, height));

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.75;
    controls.minDistance = 2.25;
    controls.maxDistance = 6.4;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI - 0.28;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 0.85;
    controls.update();

    // Studio 3-Point Lighting + Softbox Area Lights
    const hemiLight = new THREE.HemisphereLight(0xd2dcf0, 0x12141a, 0.58);
    scene.add(hemiLight);

    // Warm Key Light (only shadow caster)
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

    // Cool Fill Light
    const fillLight = new THREE.DirectionalLight(0xd2e1ff, 1.05);
    fillLight.position.set(-3.8, 1.8, 2.4);
    scene.add(fillLight);

    // Crisp Studio Rim Light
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

    // Loop & Animation State
    let frameId = 0;
    let isDisposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let isUserInteracting = false;
    let resumeIdleTimeout = 0;

    // Camera presentation / reset transition state (spherical coordinates around target)
    let isCameraTransitioning = false;
    let targetSphericalRadius = camera.position.distanceTo(controls.target);
    let targetSphericalPolar = ORVYN_FINISH_MAP[finishRef.current].cameraPolar;
    let targetSphericalAzimuth = ORVYN_FINISH_MAP[finishRef.current].cameraAzimuth;
    _targetCenter.copy(defaultTarget);

    // Finish material transition state
    let isMaterialTransitioning = false;

    let lastTime = performance.now();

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

    function stepFrame(now: number) {
      const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // 1. Smoothly transition shared PBR materials toward active finish preset
      if (isMaterialTransitioning) {
        const targetMat = ORVYN_FINISH_MAP[finishRef.current].materials;
        if (reducedMotionRef.current || isSoftwareGl) {
          applyFinishImmediate(materials, targetMat);
          isMaterialTransitioning = false;
        } else {
          isMaterialTransitioning = dampFinishMaterials(materials, targetMat, 8.5, delta);
        }
      }

      // 2. Update OrbitControls auto-rotate state cleanly
      controls.autoRotate =
        !isSoftwareGl &&
        !reducedMotionRef.current &&
        autoRotateRef.current &&
        !isUserInteracting &&
        !isCameraTransitioning;

      // 3. Smooth spherical presentation camera transition (finish presentation or Reset View)
      if (isCameraTransitioning) {
        if (reducedMotionRef.current || isSoftwareGl) {
          controls.target.copy(_targetCenter);
          camera.position
            .setFromSphericalCoords(
              targetSphericalRadius,
              targetSphericalPolar,
              targetSphericalAzimuth
            )
            .add(controls.target);
          isCameraTransitioning = false;
        } else {
          const lambda = 5.2;

          // Smoothly center OrbitControls target
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetCenter.x, lambda, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetCenter.y, lambda, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetCenter.z, lambda, delta);

          // Convert current camera offset to spherical coordinates
          _offset.copy(camera.position).sub(controls.target);
          _sphCurrent.setFromVector3(_offset);

          // Shortest-path angular delta for azimuth so rapid finish clicks never spin backwards
          const dTheta = Math.atan2(
            Math.sin(targetSphericalAzimuth - _sphCurrent.theta),
            Math.cos(targetSphericalAzimuth - _sphCurrent.theta)
          );
          const nextTheta = _sphCurrent.theta + dTheta * (1 - Math.exp(-lambda * delta));
          const nextPhi = THREE.MathUtils.damp(
            _sphCurrent.phi,
            targetSphericalPolar,
            lambda,
            delta
          );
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
            Math.abs(dTheta) < 0.002 &&
            Math.abs(targetSphericalPolar - nextPhi) < 0.002 &&
            Math.abs(targetSphericalRadius - nextRadius) < 0.003 &&
            controls.target.distanceToSquared(_targetCenter) < 0.0002
          ) {
            controls.target.copy(_targetCenter);
            camera.position
              .setFromSphericalCoords(
                targetSphericalRadius,
                targetSphericalPolar,
                targetSphericalAzimuth
              )
              .add(controls.target);
            isCameraTransitioning = false;
          }
        }
      }

      const controlsChanged = controls.update();
      renderer.render(scene, camera);

      const needsContinuousLoop =
        isMaterialTransitioning ||
        isCameraTransitioning ||
        controlsChanged ||
        (!isSoftwareGl &&
          !reducedMotionRef.current &&
          autoRotateRef.current &&
          !isUserInteracting);

      if (needsContinuousLoop) {
        renderDirty = true;
      }
    }

    function requestRender() {
      if (isDisposed) return;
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
          if (!isDisposed && renderDirty) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;

    selectFinishTriggerRef.current = (finishId: OrvynFinishId) => {
      finishRef.current = finishId;
      isMaterialTransitioning = true;

      const spec = ORVYN_FINISH_MAP[finishId];
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      _targetCenter.copy(computeDefaultTarget(w, h));

      if (!reducedMotionRef.current && !isSoftwareGl) {
        // Keep current zoom radius comfortably framed during finish presentation rotation
        const currentDist = camera.position.distanceTo(controls.target);
        const aspect = w / Math.max(1, h);
        const minFitRadius = aspect < 0.85 ? 4.4 : 3.55;
        targetSphericalRadius = THREE.MathUtils.clamp(currentDist, minFitRadius, 5.2);
        targetSphericalPolar = spec.cameraPolar;
        targetSphericalAzimuth = spec.cameraAzimuth;
        isCameraTransitioning = true;
      }

      requestRender();
    };

    resetTriggerRef.current = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const resetPos = computeDefaultCameraPos(w, h);
      const target = computeDefaultTarget(w, h);
      _targetCenter.copy(target);

      const spec = ORVYN_FINISH_MAP[finishRef.current];
      targetSphericalRadius = resetPos.distanceTo(target);
      targetSphericalPolar = spec.cameraPolar;
      targetSphericalAzimuth = spec.cameraAzimuth;
      isCameraTransitioning = true;
      requestRender();
    };

    const onControlsStart = () => {
      isUserInteracting = true;
      // Cancel scripted camera motion immediately so manual drag never fights transition
      isCameraTransitioning = false;
      window.clearTimeout(resumeIdleTimeout);
      requestRender();
    };

    const onControlsEnd = () => {
      window.clearTimeout(resumeIdleTimeout);
      resumeIdleTimeout = window.setTimeout(() => {
        isUserInteracting = false;
        requestRender();
      }, 1500);
    };

    const onControlsChange = () => {
      requestRender();
    };

    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('end', onControlsEnd);
    controls.addEventListener('change', onControlsChange);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || isDisposed) return;
      const w = Math.max(1, entry.contentRect.width);
      const h = Math.max(1, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      requestRender();
    });
    resizeObserver.observe(container);

    // Initial render
    requestRender();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.clearTimeout(resumeIdleTimeout);
      resizeObserver.disconnect();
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
    };
  }, []);

  const swatchButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleSelectFinish = useCallback((finishId: OrvynFinishId) => {
    setSelectedFinish(finishId);
    selectFinishTriggerRef.current?.(finishId);
  }, []);

  const handleSwatchKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      let nextIndex: number | null = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        nextIndex = (index + 1) % ORVYN_FINISHES.length;
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        nextIndex = (index - 1 + ORVYN_FINISHES.length) % ORVYN_FINISHES.length;
      }
      if (nextIndex !== null) {
        event.preventDefault();
        const nextFinish = ORVYN_FINISHES[nextIndex];
        handleSelectFinish(nextFinish.id);
        swatchButtonRefs.current[nextIndex]?.focus();
      }
    },
    [handleSelectFinish]
  );

  const handleResetView = useCallback(() => {
    resetTriggerRef.current?.();
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setIsAutoRotate((prev) => !prev);
  }, []);

  const activeFinishSpec = ORVYN_FINISH_MAP[selectedFinish];

  return (
    <section
      className={`relative w-full h-full overflow-hidden bg-[#0b0c0e] select-none ${className}`}
      aria-label="ORVYN ONE interactive 3D product hero"
    >
      {/* Dedicated WebGL Mount Container (isolated from React HUD siblings) */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Graceful Fallback if WebGL is Unavailable */}
      {webglError && (
        <div
          className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-[#0b0c0e]"
          role="alert"
        >
          <svg
            width="140"
            height="140"
            viewBox="0 0 140 140"
            fill="none"
            aria-hidden="true"
            className="mb-6 text-[#777d88]"
          >
            <path
              d="M28 76C28 45 46 24 70 24C94 24 112 45 112 76"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <rect x="20" y="72" width="22" height="40" rx="11" stroke="currentColor" strokeWidth="4" />
            <rect x="98" y="72" width="22" height="40" rx="11" stroke="currentColor" strokeWidth="4" />
            <circle cx="31" cy="92" r="5" stroke="#e11d2a" strokeWidth="2" />
            <circle cx="109" cy="92" r="5" stroke="#e11d2a" strokeWidth="2" />
          </svg>
          <h2 className="font-display text-xl font-medium tracking-tight text-[#f3f4f6]">
            ORVYN ONE
          </h2>
          <p className="mt-2 max-w-sm text-sm text-[#9ca3af]">{webglError}</p>
        </div>
      )}

      {/* Minimal Top-Left Hero Title */}
      <header className="pointer-events-none absolute top-5 left-5 sm:top-7 sm:left-8 z-10">
        <h1 className="font-display text-lg sm:text-xl font-medium tracking-[0.14em] text-[#f3f4f6]">
          ORVYN ONE
        </h1>
        <p className="mt-0.5 text-xs tracking-wide text-[#9ca3af]">
          3D Product Visualization
        </p>
      </header>

      {/* Bottom Hero Finish Selector & Minimal Viewport Controls (No backdrop-filter over WebGL) */}
      {!webglError && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3.5 sm:bottom-6 z-10 flex flex-col items-center gap-2.5 px-4">
          {/* Interactive Product Finish Selector */}
          <div className="pointer-events-auto flex flex-col items-center gap-2">
            <div className="h-5 flex items-center justify-center overflow-hidden">
              <span
                key={activeFinishSpec.id}
                aria-live="polite"
                className="finish-label-enter font-display text-[11px] sm:text-xs font-medium tracking-[0.2em] text-[#d1d5db] tabular-nums"
              >
                {activeFinishSpec.editorialTitle}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Select ORVYN ONE finish"
              className="flex items-center gap-2.5 sm:gap-3"
            >
              {ORVYN_FINISHES.map((finish, index) => {
                const isSelected = finish.id === selectedFinish;
                return (
                  <button
                    key={finish.id}
                    ref={(el) => {
                      swatchButtonRefs.current[index] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    aria-label={`${finish.indexLabel} — ${finish.name} finish`}
                    title={finish.name}
                    onClick={() => handleSelectFinish(finish.id)}
                    onKeyDown={(event) => handleSwatchKeyDown(event, index)}
                    className="group relative flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d2a]"
                  >
                    <span
                      aria-hidden="true"
                      style={{ background: finish.swatchGradient }}
                      className={`block h-7 w-7 rounded-full border transition-all duration-200 ease-out ${
                        isSelected
                          ? 'scale-105 border-white/40 ring-1 ring-white/90 ring-offset-[3px] ring-offset-[#0b0c0e]'
                          : 'border-white/20 opacity-80 group-hover:scale-105 group-hover:opacity-100 group-hover:border-white/40'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Minimal Orbit / Reset Controls */}
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-[#13151a]/95 border border-white/10 p-1 shadow-2xl">
            <button
              type="button"
              onClick={handleToggleAutoRotate}
              aria-pressed={isAutoRotate}
              disabled={prefersReducedMotion}
              title={
                prefersReducedMotion
                  ? 'Auto-rotate disabled by reduced-motion preference'
                  : isAutoRotate
                    ? 'Pause automatic rotation'
                    : 'Resume automatic rotation'
              }
              className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d2a] ${
                prefersReducedMotion
                  ? 'cursor-not-allowed text-[#6b7280] opacity-60'
                  : isAutoRotate
                    ? 'bg-white/12 text-white hover:bg-white/16'
                    : 'text-[#d1d5db] hover:bg-white/8 hover:text-white'
              }`}
            >
              {isAutoRotate ? (
                <Pause className="h-3.5 w-3.5 text-[#e11d2a]" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isAutoRotate ? 'Auto-Rotate On' : 'Auto-Rotate Off'}</span>
            </button>

            <div className="h-4 w-px bg-white/10" aria-hidden="true" />

            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-[#d1d5db] whitespace-nowrap shrink-0 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d2a]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset View</span>
            </button>
          </div>

          <p className="hidden sm:block text-[11px] tracking-wide text-[#7a818f]">
            Drag to orbit · Scroll or pinch to zoom
          </p>
        </div>
      )}
    </section>
  );
};

export default OrvynOneViewer;
