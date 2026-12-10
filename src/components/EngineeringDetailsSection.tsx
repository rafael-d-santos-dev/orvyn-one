import React, { useEffect, useRef } from 'react';
import { OrvynStageFallback, useOrvynStage } from './OrvynOneViewer';

interface EngineeringStopCopy {
  index: string;
  title: string;
  subtitle: string;
  inStart: number;
  inEnd: number;
  outStart: number;
  outEnd: number;
}

const ENGINEERING_STOPS: EngineeringStopCopy[] = [
  {
    index: '04.1',
    title: 'TITANIUM YOKES',
    subtitle: 'Structural precision. Lightweight strength.',
    inStart: 0.108,
    inEnd: 0.152,
    outStart: 0.255,
    outEnd: 0.298,
  },
  {
    index: '04.2',
    title: 'PRECISION HINGES',
    subtitle: 'Movement engineered with mechanical intent.',
    inStart: 0.312,
    inEnd: 0.356,
    outStart: 0.460,
    outEnd: 0.502,
  },
  {
    index: '04.3',
    title: 'ACOUSTIC ARCHITECTURE',
    subtitle: 'An engineered space for a more considered listening experience.',
    inStart: 0.518,
    inEnd: 0.562,
    outStart: 0.665,
    outEnd: 0.708,
  },
  {
    index: '04.4',
    title: 'ORVYN SIGNATURE',
    subtitle: 'Identity expressed through precision and restraint.',
    inStart: 0.722,
    inEnd: 0.766,
    outStart: 0.870,
    outEnd: 0.935,
  },
];

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function evaluateStopVisibility(
  progress: number,
  stop: EngineeringStopCopy,
  idx: number,
  reducedMotion: boolean
): { opacity: number; offsetY: number } {
  if (reducedMotion) {
    const activeIdx =
      progress < 0.095
        ? -1
        : progress < 0.305
          ? 0
          : progress < 0.510
            ? 1
            : progress < 0.715
              ? 2
              : progress < 0.935
                ? 3
                : -1;
    return { opacity: activeIdx === idx ? 1 : 0, offsetY: 0 };
  }

  if (progress <= stop.inStart || progress >= stop.outEnd) {
    return { opacity: 0, offsetY: progress <= stop.inStart ? 10 : -10 };
  }
  if (progress < stop.inEnd) {
    const t = smoothstep((progress - stop.inStart) / (stop.inEnd - stop.inStart));
    return { opacity: t, offsetY: (1 - t) * 10 };
  }
  if (progress <= stop.outStart) {
    return { opacity: 1, offsetY: 0 };
  }
  const tOut = smoothstep((progress - stop.outStart) / (stop.outEnd - stop.outStart));
  return { opacity: 1 - tOut, offsetY: -tOut * 10 };
}

function evaluateOverviewVisibility(
  progress: number,
  reducedMotion: boolean
): { opacity: number; offsetY: number } {
  if (reducedMotion) {
    return { opacity: progress < 0.095 ? 1 : 0, offsetY: 0 };
  }
  if (progress <= 0.055) {
    return { opacity: 1, offsetY: 0 };
  }
  if (progress >= 0.098) {
    return { opacity: 0, offsetY: -10 };
  }
  const tOut = smoothstep((progress - 0.055) / (0.098 - 0.055));
  return { opacity: 1 - tOut, offsetY: -tOut * 10 };
}

export const EngineeringDetailsSection: React.FC = () => {
  const { registerSlot, subscribeEngineeringProgress, prefersReducedMotion } = useOrvynStage();
  const overviewRef = useRef<HTMLDivElement | null>(null);
  const overviewBackdropRef = useRef<HTMLDivElement | null>(null);
  const stopRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mobileVignetteRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const applyProgress = (progress: number) => {
      const ov = evaluateOverviewVisibility(progress, prefersReducedMotion);
      const ovEl = overviewRef.current;
      if (ovEl) {
        ovEl.style.opacity = ov.opacity.toFixed(3);
        ovEl.style.transform = `translate3d(0, ${ov.offsetY.toFixed(2)}px, 0)`;
        ovEl.style.visibility = ov.opacity > 0.01 ? 'visible' : 'hidden';
      }

      const ovBgEl = overviewBackdropRef.current;
      if (ovBgEl) {
        ovBgEl.style.opacity = ov.opacity.toFixed(3);
      }

      ENGINEERING_STOPS.forEach((stop, idx) => {
        const el = stopRefs.current[idx];
        if (!el) return;
        const vis = evaluateStopVisibility(progress, stop, idx, prefersReducedMotion);
        el.style.opacity = vis.opacity.toFixed(3);
        el.style.transform = `translate3d(0, ${vis.offsetY.toFixed(2)}px, 0)`;
        el.style.visibility = vis.opacity > 0.01 ? 'visible' : 'hidden';
      });

      const vignetteEl = mobileVignetteRef.current;
      if (vignetteEl) {
        const vignetteOpacity =
          progress <= 0.94 ? 1 : 1 - smoothstep((progress - 0.94) / 0.05);
        vignetteEl.style.opacity = vignetteOpacity.toFixed(3);
      }
    };

    return subscribeEngineeringProgress(applyProgress);
  }, [subscribeEngineeringProgress, prefersReducedMotion]);

  return (
    <section
      id="engineering"
      data-scene="04"
      aria-labelledby="engineering-heading"
      className="relative z-auto h-[360dvh] min-h-[2240px] bg-[var(--orvyn-black)] lg:h-[400vh] lg:min-h-[2700px]"
    >
      {/* Layer A (z-0): Sticky Studio Radial Backlight & 3D Stage Slot (strictly below WebGL z-5) */}
      <div className="sticky top-0 z-0 h-[100dvh] w-full overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 60% at 56% 48%, rgba(28, 33, 44, 0.28) 0%, rgba(8,9,11,0.92) 68%, #08090B 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 14%, black 28%, black 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 14%, black 28%, black 100%)',
          }}
        />

        {/* Overview-only (04.0) Precision Studio Axis & Cool Slate Lift (fades out cleanly before 04.1) */}
        <div
          ref={overviewBackdropRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [--ov-x:50%] [--ov-y:31%] lg:[--ov-x:63%] lg:[--ov-y:49%] xl:[--ov-x:59%]"
          style={{
            opacity: 1,
            maskImage:
              'radial-gradient(ellipse 66% 64% at var(--ov-x) var(--ov-y), black 14%, rgba(0,0,0,0.42) 52%, transparent 82%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 66% 64% at var(--ov-x) var(--ov-y), black 14%, rgba(0,0,0,0.42) 52%, transparent 82%)',
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 54% 56% at var(--ov-x) var(--ov-y), rgba(44, 56, 74, 0.24) 0%, transparent 72%)',
            }}
          />
          <div className="absolute inset-x-0 top-[31dvh] h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent lg:top-[49%]" />
          <div className="absolute inset-y-0 left-1/2 w-px bg-gradient-to-b from-transparent via-white/[0.055] to-transparent lg:left-[63%] xl:left-[59%]" />
        </div>

        <div
          ref={(el) => registerSlot('engineering', el)}
          data-stage-slot="engineering"
          aria-label="Continuous 3D mechanical exploration of ORVYN ONE engineering details"
          className="pointer-events-none absolute inset-x-0 top-[7dvh] h-[48dvh] lg:inset-0 lg:h-full"
        >
          <OrvynStageFallback />
        </div>
      </div>

      {/* Mobile-only Stage Edge Vignette (z-10: strictly above WebGL z-5 and below z-20 editorial text) */}
      <div
        ref={mobileVignetteRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 lg:hidden"
      >
        <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
          <div className="absolute inset-x-0 top-[7dvh] h-[48dvh]">
            <div
              className="absolute inset-x-0 -top-[8px] h-[32px]"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(8, 9, 11, 0) 0%, rgba(8, 9, 11, 0.92) 20%, #08090B 24%, #08090B 30%, rgba(8, 9, 11, 0.8) 48%, rgba(8, 9, 11, 0.44) 68%, rgba(8, 9, 11, 0.14) 85%, rgba(8, 9, 11, 0) 100%)',
              }}
            />
            <div
              className="absolute inset-x-0 -bottom-[8px] h-[32px]"
              style={{
                background:
                  'linear-gradient(to top, rgba(8, 9, 11, 0) 0%, rgba(8, 9, 11, 0.92) 20%, #08090B 24%, #08090B 30%, rgba(8, 9, 11, 0.8) 48%, rgba(8, 9, 11, 0.44) 68%, rgba(8, 9, 11, 0.14) 85%, rgba(8, 9, 11, 0) 100%)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Layer B (z-20): Sticky Editorial Overlay (strictly above WebGL z-5, zero cards or borders) */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
          <div className="absolute left-4 top-4 sm:left-8 sm:top-8 lg:left-14 lg:top-14">
            <div className="orvyn-micro-label text-[11px] sm:text-xs">
              <span className="font-display text-[#E04A5B] tabular-nums">04</span>
              <span className="text-white/25" aria-hidden="true">
                /
              </span>
              <span>THE ENGINEERING</span>
            </div>
          </div>

          <div className="absolute inset-x-5 top-[56dvh] sm:top-[58dvh] lg:inset-x-auto lg:left-10 lg:top-1/2 lg:w-full lg:max-w-[290px] lg:-translate-y-1/2 xl:left-14 xl:max-w-[370px]">
            <div className="relative min-h-[168px] text-center lg:min-h-[210px] lg:text-left">
              {/* 04.0 Overview Entry Heading */}
              <div
                ref={overviewRef}
                className="absolute inset-x-0 top-0"
                style={{ opacity: 1, transform: 'translate3d(0, 0px, 0)', visibility: 'visible' }}
              >
                <div className="flex items-center justify-center gap-2.5 lg:justify-start">
                  <span className="h-px w-4 bg-[var(--orvyn-red)]/65" aria-hidden="true" />
                  <span className="font-display text-[11px] font-medium tracking-[0.24em] text-[var(--orvyn-muted)] tabular-nums">
                    04.0
                  </span>
                </div>

                <h2
                  id="engineering-heading"
                  className="mt-2.5 font-display text-[clamp(1.42rem,3.4vw,2.65rem)] font-medium leading-[1.06] tracking-[-0.02em] text-[var(--orvyn-white)] text-balance sm:mt-3 sm:text-[clamp(1.55rem,3.4vw,2.65rem)]"
                >
                  PRECISION IN EVERY DETAIL.
                </h2>

                <p className="mx-auto mt-2.5 max-w-[34ch] text-[13.5px] leading-[1.58] text-[var(--orvyn-silver)] sm:mt-3.5 sm:text-[15px] sm:leading-[1.68] lg:mx-0">
                  Four mechanical studies across titanium, motion, acoustic volume, and signature restraint.
                </p>

                <ol
                  aria-label="Engineering study index"
                  className="mx-auto mt-3.5 grid max-w-[290px] grid-cols-2 gap-x-5 gap-y-2 border-t border-white/[0.08] pt-3 text-left sm:mt-5 sm:pt-4 lg:mx-0 lg:max-w-[320px]"
                >
                  {ENGINEERING_STOPS.map((stop) => (
                    <li
                      key={stop.index}
                      className="flex items-baseline gap-2 font-display text-[10px] tracking-[0.16em] text-[var(--orvyn-muted)] uppercase"
                    >
                      <span className="text-[#E04A5B] tabular-nums">{stop.index}</span>
                      <span className="truncate text-[var(--orvyn-silver)]/85">
                        {stop.title.split(' ').slice(-1)[0]}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* 04.1 – 04.4 Synchronized Mechanical Stops */}
              {ENGINEERING_STOPS.map((stop, idx) => (
                <div
                  key={stop.index}
                  ref={(el) => {
                    stopRefs.current[idx] = el;
                  }}
                  className="absolute inset-x-0 top-0"
                  style={{ opacity: 0, transform: 'translate3d(0, 10px, 0)', visibility: 'hidden' }}
                >
                  <div className="flex items-center justify-center gap-2.5 lg:justify-start">
                    <span className="h-px w-4 bg-[var(--orvyn-red)]/65" aria-hidden="true" />
                    <span className="font-display text-[11px] font-medium tracking-[0.24em] text-[#E04A5B] tabular-nums">
                      {stop.index}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-[clamp(1.45rem,2.7vw,2.25rem)] font-semibold leading-[1.08] tracking-[-0.01em] text-[var(--orvyn-white)] text-balance">
                    {stop.title}
                  </h3>

                  <p className="mx-auto mt-3.5 max-w-[34ch] text-sm leading-[1.7] text-[var(--orvyn-silver)] lg:mx-0 sm:text-[15px]">
                    {stop.subtitle}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EngineeringDetailsSection;
