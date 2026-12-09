# ORVYN ONE — *SILENCE, ENGINEERED.*

**ORVYN ONE** is an interactive 3D web experience presenting a fictional sculptural wireless over-ear headphone concept. Built with React, TypeScript, and procedural Three.js, the site pairs a nocturnal studio visual direction with a single persistent WebGL stage that transitions continuously across six scroll-driven editorial chapters.

> **Concept Notice:** ORVYN ONE is a fictional industrial design and creative frontend concept created solely for portfolio and technical demonstration purposes. It is not a commercial product, and no specifications, sales, or hardware claims are implied.

![ORVYN ONE sculptural wireless over-ear headphones concept render](public/renders/statement-profile.png)

---

## Technical Highlights

- **100% Procedural 3D Headphone Construction:** Built entirely in TypeScript with Three.js (`src/three/`) rather than external `.glb`/`.gltf` model files—combining custom lofted superellipse shells, Bishop (parallel-transport) swept curves, analytical facet normals, lathe-turned gimbals, and instanced micro-hardware (knurl ridges, louver blades, slider detents).
- **Procedural PBR Materials & Canvas2D Textures:** Synthesizes 14 procedural `CanvasTexture` maps (`src/three/textures.ts`) for brushed titanium grain, bead-blasted graphite, lambskin leather, hexagonal woven acoustic mesh, laser-etched `ORVYN / ONE` faceplates, channel markers, and contact shadows.
- **Single Persistent WebGL Stage:** One `THREE.WebGLRenderer` instance (`src/components/OrvynOneViewer.tsx`) is continuously positioned, clipped, and choreographed across all six sections (`01`–`06`) without mounting multiple WebGL contexts.
- **Scroll-Linked Camera Choreography:** Includes a `60dvh` sticky hold in *Scene 02 (The Object)*, a silhouette transition in *Scene 03 (The Silence)*, and a four-stop mechanical inspection sequence in *Scene 04 (The Engineering)* covering the titanium yokes, precision hinges, acoustic cavity, and outer signature.
- **Live Finish Switching:** Smooth exponential PBR damping across **Graphite**, **Titanium**, and **Crimson** finishes (`src/three/finishes.ts`, `src/three/materials.ts`) with WAI-ARIA roving-tabindex keyboard controls (`ArrowLeft`/`ArrowRight`/`Home`/`End`).
- **Responsive & Mobile-First Touch Handling:** On coarse-pointer touch devices, vertical document scrolling stays native outside explicit 3D inspection mode, toggled via an accessible `44×44 px` inspect button in interactive scenes.
- **Reduced Motion & Software-GL Fallbacks:** Honors `prefers-reduced-motion: reduce` by disabling auto-rotation, removing sweep transitions, and snapping engineering stops cleanly; includes a WebGL fallback view (`OrvynStageFallback`) and automatic DPR/shadow scaling when running under software WebGL renderers.

---

## Technology Stack

- **React** (`^19.0.1`) & **React DOM** (`^19.0.1`)
- **TypeScript** (`^7.0.2`)
- **Three.js** (`^0.187.0` with `OrbitControls`, `RoomEnvironment`, and `RectAreaLightUniformsLib`) & **WebGL**
- **Vite** (`^8.3.0`) with `@vitejs/plugin-react` (`^6.1.1`)
- **Tailwind CSS** (`^4.3.3`) via `@tailwindcss/vite`
- **Lucide React** (`^0.546.0`)

---

## Installation & Local Development

### Prerequisites

- **Node.js** `22+`
- **Bun** (lockfile `bun.lock` is maintained in this repository) or **npm**

### Setup

```bash
bun install
```

*(Alternatively, `npm install` can be used in Node-only environments.)*

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the Vite development server on `0.0.0.0:3000` |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Serves the built `dist/` bundle locally via Vite Preview |
| `npm run lint` | Runs TypeScript type validation (`tsc --noEmit`) |

---

## Project Structure

```text
.
├── index.html                          # Document entry, fonts, favicon, Open Graph & Twitter tags
├── package.json                        # Scripts and runtime/dev dependencies
├── bun.lock                            # Bun dependency lockfile
├── tsconfig.json                       # TypeScript configuration
├── vite.config.ts                      # Vite + Tailwind v4 configuration
├── metadata.json                       # Application metadata
├── public/
│   ├── favicon.svg                     # Brand split-ring SVG favicon
│   ├── og-image.png                    # 1200×630 social preview image
│   └── renders/
│       └── statement-profile.png       # Concept render used for documentation & social preview
└── src/
    ├── main.tsx                        # React root mount
    ├── App.tsx                         # Scene 01 (Awakening) & full 6-chapter page composition
    ├── index.css                       # Tailwind v4 import, design tokens, typography scale
    ├── components/
    │   ├── OrvynOneViewer.tsx          # Persistent WebGL stage, corridor sync, OrbitControls & camera loop
    │   ├── DesignPhilosophySection.tsx # Scene 02 — The Object (sticky hold & viewer controls)
    │   ├── SilenceSection.tsx          # Scene 03 — The Silence
    │   ├── EngineeringDetailsSection.tsx # Scene 04 — The Engineering (4 mechanical stops)
    │   ├── FrequencySection.tsx        # Scene 05 — Your Frequency (finish selector & viewer controls)
    │   ├── ProductStatementSection.tsx # Scene 06 — The Presence
    │   ├── OrvynBrandMark.tsx          # Split-ring SVG emblem
    │   └── SiteFooter.tsx              # Navigation, concept disclosure, copyright & author link
    └── three/
        ├── finishes.ts                 # Graphite, Titanium, and Crimson PBR/camera presets
        ├── geometryUtils.ts            # Superellipse lofting, tube, arc & Bishop-frame sweep utilities
        ├── materials.ts                # Shared MeshPhysical/Standard materials & damping helpers
        ├── textures.ts                 # Procedural Canvas2D texture generators & disposal
        ├── orvynOneModel.ts            # Complete bilateral headphone assembly
        └── components/
            ├── branding.ts             # Outer faceplate & L/R channel markings
            ├── decorativeRings.ts      # Bezel rings, shadow channel & crimson light blade
            ├── earCups.ts              # Monocoque chassis, driver baffle, crown, USB-C & louvers
            ├── earCushions.ts          # Lambskin cushions & mounting collars
            ├── headband.ts             # Crown monocoque, titanium rail & comfort cushion
            ├── hinges.ts               # Telescopic slider blades, detents & swivel gimbals
            └── titaniumYokes.ts        # Chamfered forked yoke arms, cross-brace & trunnions
```

---

## Credits & Licensing

- **Created by:** [Rafael Douglas](https://github.com/rafael-d-santos-dev)
- **License:** No open-source license has been specified for this repository. All rights are reserved by the author; reuse or redistribution permissions should not be assumed without explicit permission.
