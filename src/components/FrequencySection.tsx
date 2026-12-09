import React from 'react';
import { Orbit, Pause, Play, RotateCcw, X } from 'lucide-react';
import { ORVYN_FINISHES, ORVYN_FINISH_MAP, type OrvynFinishId } from '../three/finishes';
import { OrvynStageFallback, useOrvynStage } from './OrvynOneViewer';

const FINISH_AMBIENT_GLOW: Record<OrvynFinishId, string> = {
  graphite: 'rgba(34, 40, 52, 0.34)',
  titanium: 'rgba(134, 146, 166, 0.2)',
  crimson: 'rgba(130, 18, 30, 0.26)',
};

const FINISH_NOTES: Record<OrvynFinishId, string> = {
  graphite: 'Bead-blasted matte graphite shell · brushed titanium hardware',
  titanium: 'Directional brushed titanium exterior · dark structural collars',
  crimson: 'Anodized crimson chassis · gunmetal trim · luminous red arc',
};

export const FrequencySection: React.FC = () => {
  const {
    registerSlot,
    activeSlot,
    selectedFinish,
    selectFinish,
    isAutoRotate,
    isTouchDevice,
    isInspecting,
    prefersReducedMotion,
    toggleAutoRotate,
    toggleInspecting,
    resetView,
  } = useOrvynStage();

  const activeSpec = ORVYN_FINISH_MAP[selectedFinish];
  const isFrequencyInspecting =
    isTouchDevice && isInspecting && activeSlot === 'your-frequency';

  const handleRadioKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex = currentIndex;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % ORVYN_FINISHES.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + ORVYN_FINISHES.length) % ORVYN_FINISHES.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = ORVYN_FINISHES.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    const nextFinish = ORVYN_FINISHES[nextIndex];
    selectFinish(nextFinish.id);
    const parent = e.currentTarget.closest('[role="radiogroup"]');
    const radios = parent?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    radios?.[nextIndex]?.focus();
  };

  return (
    <section
      id="your-frequency"
      data-scene="05"
      aria-labelledby="your-frequency-heading"
      className="relative h-[100dvh] min-h-[600px] w-full overflow-hidden border-t border-white/[0.08] bg-[var(--orvyn-black)]"
    >
      {/* Subtle Finish-Responsive Studio Backlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-colors duration-500"
        style={{
          background: `radial-gradient(ellipse 68% 62% at 50% 48%, ${FINISH_AMBIENT_GLOW[selectedFinish]} 0%, rgba(8,9,11,0.92) 68%, #08090B 100%)`,
        }}
      />

      {/* Full-Scene Live Finish 3D Stage */}
      <div
        ref={(el) => registerSlot('your-frequency', el)}
        data-stage-slot="your-frequency"
        aria-label={
          isFrequencyInspecting
            ? '3D finish inspection active — drag to rotate, pinch to zoom'
            : 'Live finish preview of ORVYN ONE headphones'
        }
        className="absolute inset-x-0 top-[18dvh] h-[56dvh] md:inset-x-0 md:-top-[1.5dvh] md:h-[92dvh]"
      >
        <OrvynStageFallback />
      </div>

      {/* Restrained Top-Left Editorial Header & Live Finish Readout */}
      <div className="pointer-events-none absolute left-4 top-6 z-20 max-w-[196px] min-[380px]:max-w-[216px] sm:left-8 sm:top-10 sm:max-w-[280px] lg:left-14 lg:top-14">
        <div className="orvyn-micro-label gap-2! whitespace-nowrap text-[11px] tracking-[0.17em]! sm:gap-3! sm:text-xs sm:tracking-[0.22em]!">
          <span className="font-display text-[var(--orvyn-red)] tabular-nums">05</span>
          <span className="text-white/25" aria-hidden="true">
            /
          </span>
          <span>YOUR FREQUENCY</span>
        </div>

        <div aria-live="polite" className="mt-2">
          <h2
            id="your-frequency-heading"
            key={activeSpec.id}
            className="finish-label-enter font-display text-base font-medium tracking-[0.04em] text-[var(--orvyn-white)] tabular-nums sm:text-2xl"
          >
            {activeSpec.editorialTitle}
          </h2>
          <p className="mt-1.5 hidden text-xs leading-relaxed text-[var(--orvyn-muted)] sm:block sm:text-sm">
            {FINISH_NOTES[activeSpec.id]}
          </p>
          {isFrequencyInspecting && (
            <p className="mt-1 font-display text-[10px] font-medium tracking-[0.18em] uppercase text-[var(--orvyn-red)]">
              3D Inspect · Drag &amp; Pinch
            </p>
          )}
        </div>
      </div>

      {/* Discreet Icon-Only Viewer Controls (2+1 tidy wrap at 320px, single row >= 380px, bottom-right on sm+) */}
      <div
        role="group"
        aria-label="3D viewer controls"
        className="absolute right-4 top-5 z-20 flex w-[94px] flex-wrap justify-end gap-1.5 min-[380px]:w-auto min-[380px]:flex-nowrap sm:bottom-7 sm:right-8 sm:top-auto sm:gap-2 lg:bottom-8 lg:right-14"
      >
        {isTouchDevice && (
          <button
            type="button"
            onClick={toggleInspecting}
            aria-pressed={isFrequencyInspecting}
            aria-label={isFrequencyInspecting ? 'Exit 3D inspection mode' : 'Inspect 3D product'}
            title={isFrequencyInspecting ? 'Exit 3D Inspection' : 'Inspect 3D Product'}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-xs transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--orvyn-red)] ${
              isFrequencyInspecting
                ? 'border-[var(--orvyn-red)]/80 bg-[#171A20]/90 text-[var(--orvyn-white)]'
                : 'border-white/15 bg-[#0C0E12]/70 text-[var(--orvyn-silver)] hover:border-white/30 hover:text-[var(--orvyn-white)]'
            }`}
          >
            {isFrequencyInspecting ? (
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

      {/* Integrated Compact Finish Selector inside the Product Scene */}
      <div className="absolute bottom-5 left-1/2 z-20 max-w-[calc(100vw-2rem)] -translate-x-1/2 sm:bottom-6 md:left-8 md:translate-x-0 lg:bottom-6 lg:left-14">
        <div
          role="radiogroup"
          aria-label="ORVYN ONE Finish Selection"
          className="inline-flex items-center gap-0.5 border border-white/10 bg-[#0C0E12]/75 px-1 backdrop-blur-xs sm:gap-1 sm:px-2"
        >
          {ORVYN_FINISHES.map((finish, index) => {
            const isSelected = finish.id === selectedFinish;
            return (
              <button
                key={finish.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => selectFinish(finish.id)}
                onKeyDown={(e) => handleRadioKeyDown(e, index)}
                className={`relative inline-flex min-h-[44px] items-center gap-1.5 px-2 font-display text-[10px] font-medium tracking-[0.11em] uppercase whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--orvyn-red)] sm:gap-2 sm:px-2.5 sm:text-xs sm:tracking-[0.14em] ${
                  isSelected
                    ? 'text-[var(--orvyn-white)]'
                    : 'text-[var(--orvyn-muted)] hover:text-[var(--orvyn-silver)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  style={{ background: finish.swatchGradient }}
                  className={`block h-3 w-3 shrink-0 rounded-full border transition-transform duration-200 sm:h-4 sm:w-4 ${
                    isSelected ? 'scale-110 border-white/80' : 'border-white/25'
                  }`}
                />
                <span>{finish.name}</span>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1.5 bottom-0 h-[2px] bg-[var(--orvyn-red)] sm:inset-x-2"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FrequencySection;
