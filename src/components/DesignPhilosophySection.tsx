import React from 'react';
import { Orbit, Pause, Play, RotateCcw, X } from 'lucide-react';
import { OrvynStageFallback, useOrvynStage } from './OrvynOneViewer';

export const DesignPhilosophySection: React.FC = () => {
  const {
    registerSlot,
    activeSlot,
    isAutoRotate,
    isTouchDevice,
    isInspecting,
    prefersReducedMotion,
    toggleAutoRotate,
    toggleInspecting,
    resetView,
  } = useOrvynStage();

  const isObjectInspecting = isTouchDevice && isInspecting && activeSlot === 'the-object';

  return (
    <section
      id="the-object"
      data-scene="02"
      aria-labelledby="the-object-heading"
      className="relative h-[210dvh] min-h-[1136px] w-full bg-[var(--orvyn-black)]"
    >
      <div className="sticky top-0 h-[100dvh] min-h-[560px] w-full overflow-hidden">
        {/* Intimate Nocturnal Sculptural Spotlight (tighter falloff than Hero for quieter silhouette framing) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_48%_54%_at_50%_50%,rgba(30,33,40,0.34)_0%,rgba(11,13,17,0.88)_56%,#08090B_82%)]"
        />

        {/* Full-Scene 3D Product Stage (bounded vertically on mobile for native scroll) */}
        <div
          ref={(el) => registerSlot('the-object', el)}
          data-stage-slot="the-object"
          aria-label={
            isObjectInspecting
              ? '3D inspection active — drag to rotate, pinch to zoom'
              : 'ORVYN ONE 3D object showcase'
          }
          className="absolute inset-x-0 top-[21dvh] h-[57dvh] md:inset-0 md:h-full"
        >
          <OrvynStageFallback />
        </div>

        {/* Restrained Secondary Editorial Anchor (non-blocking) */}
        <div className="pointer-events-none absolute left-5 right-5 top-7 z-20 sm:left-8 sm:right-auto sm:top-10 md:max-w-[270px] lg:left-14 lg:top-14">
          <div className="orvyn-micro-label text-[11px] sm:text-xs">
            <span className="font-display text-[var(--orvyn-red)] tabular-nums">02</span>
            <span className="text-white/25" aria-hidden="true">
              /
            </span>
            <span>THE OBJECT</span>
          </div>

          <h2
            id="the-object-heading"
            className="mt-2 font-display text-xl font-medium leading-[1.15] tracking-[-0.01em] text-[var(--orvyn-white)] sm:text-2xl text-balance"
          >
            Sculpted with intent.
          </h2>

          <p className="mt-2 max-w-[32ch] text-xs leading-relaxed text-[var(--orvyn-muted)] sm:text-sm">
            Continuous monocoque geometry balanced with brushed titanium hardware and restrained optical tension.
          </p>
        </div>

        {/* Subtle Interaction Hint: Desktop drag hint OR Mobile active inspection cue */}
        {!isTouchDevice ? (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute bottom-7 left-5 z-20 hidden font-display text-[10px] font-medium tracking-[0.22em] uppercase text-[var(--orvyn-muted)]/70 sm:block sm:left-8 lg:left-14 lg:bottom-8"
          >
            Drag to orbit
          </p>
        ) : isObjectInspecting ? (
          <p
            aria-live="polite"
            className="pointer-events-none absolute bottom-7 left-5 z-20 font-display text-[10px] font-medium tracking-[0.2em] uppercase text-[var(--orvyn-red)] sm:left-8"
          >
            3D Inspect · Drag &amp; Pinch
          </p>
        ) : null}

        {/* Discreet Icon-Only Viewer Controls */}
        <div
          role="group"
          aria-label="3D viewer controls"
          className="absolute bottom-5 right-5 z-20 flex items-center gap-2 sm:bottom-7 sm:right-8 lg:bottom-8 lg:right-14"
        >
          {isTouchDevice && (
            <button
              type="button"
              onClick={toggleInspecting}
              aria-pressed={isObjectInspecting}
              aria-label={isObjectInspecting ? 'Exit 3D inspection mode' : 'Inspect 3D product'}
              title={isObjectInspecting ? 'Exit 3D Inspection' : 'Inspect 3D Product'}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-xs transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--orvyn-red)] ${
                isObjectInspecting
                  ? 'border-[var(--orvyn-red)]/80 bg-[#171A20]/90 text-[var(--orvyn-white)]'
                  : 'border-white/15 bg-[#0C0E12]/70 text-[var(--orvyn-silver)] hover:border-white/30 hover:text-[var(--orvyn-white)]'
              }`}
            >
              {isObjectInspecting ? (
                <X className="h-4 w-4 text-[var(--orvyn-red)]" aria-hidden="true" />
              ) : (
                <Orbit className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={toggleAutoRotate}
            disabled={prefersReducedMotion}
            aria-pressed={isAutoRotate && !prefersReducedMotion}
            aria-label={isAutoRotate && !prefersReducedMotion ? 'Pause auto-rotation' : 'Resume auto-rotation'}
            title={isAutoRotate && !prefersReducedMotion ? 'Pause Auto-Rotate' : 'Resume Auto-Rotate'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#0C0E12]/70 text-[var(--orvyn-silver)] backdrop-blur-xs transition-colors duration-200 hover:border-white/30 hover:text-[var(--orvyn-white)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--orvyn-red)]"
          >
            {isAutoRotate && !prefersReducedMotion ? (
              <Pause className="h-4 w-4 text-[var(--orvyn-red)]" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 text-[var(--orvyn-silver)]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={resetView}
            aria-label="Reset 3D view"
            title="Reset View"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#0C0E12]/70 text-[var(--orvyn-silver)] backdrop-blur-xs transition-colors duration-200 hover:border-white/30 hover:text-[var(--orvyn-white)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--orvyn-red)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default DesignPhilosophySection;
