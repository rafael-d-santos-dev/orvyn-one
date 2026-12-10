import * as THREE from 'three';

export interface ProceduralTextureSet {
  titaniumBump: THREE.CanvasTexture;
  titaniumRoughness: THREE.CanvasTexture;
  graphiteBump: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  leatherRoughness: THREE.CanvasTexture;
  acousticColor: THREE.CanvasTexture;
  acousticBump: THREE.CanvasTexture;
  brandingColor: THREE.CanvasTexture;
  brandingEtch: THREE.CanvasTexture;
  brandingBump: THREE.CanvasTexture;
  brandingRoughness: THREE.CanvasTexture;
  leftMarker: THREE.CanvasTexture;
  rightMarker: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
}

function seededNoise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureRepeat(
  tex: THREE.CanvasTexture,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
  isColor: boolean
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createBrushedTitaniumMaps(anisotropy: number): {
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const rand = seededNoise(4091);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#424242';
  rCtx.fillRect(0, 0, size, size);

  // Fine directional CNC-brushed titanium lines
  for (let y = 0; y < size; y++) {
    const baseShade = 120 + Math.floor((rand() - 0.5) * 26);
    const roughShade = 58 + Math.floor((rand() - 0.5) * 22);
    bCtx.fillStyle = `rgb(${baseShade},${baseShade},${baseShade})`;
    bCtx.fillRect(0, y, size, 1);

    rCtx.fillStyle = `rgb(${roughShade},${roughShade},${roughShade})`;
    rCtx.fillRect(0, y, size, 1);
  }

  // Micro-streaks for metallic grain clarity
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 24 + rand() * 160;
    const alpha = 0.05 + rand() * 0.11;
    const bright = rand() > 0.5 ? 210 : 72;

    bCtx.fillStyle = `rgba(${bright},${bright},${bright},${alpha})`;
    bCtx.fillRect(x, y, len, 1);

    const rBright = rand() > 0.5 ? 88 : 36;
    rCtx.fillStyle = `rgba(${rBright},${rBright},${rBright},${alpha * 0.85})`;
    rCtx.fillRect(x, y, len, 1);
  }

  return {
    bump: configureRepeat(new THREE.CanvasTexture(bumpCanvas), 2, 2, anisotropy, false),
    roughness: configureRepeat(new THREE.CanvasTexture(roughCanvas), 2, 2, anisotropy, false),
  };
}

function createGraphiteMicroMap(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rand = seededNoise(7723);

  // Fine bead-blasted anodized graphite texture
  for (let i = 0; i < img.data.length; i += 4) {
    const grain = 124 + Math.floor((rand() - 0.5) * 22);
    img.data[i] = grain;
    img.data[i + 1] = grain;
    img.data[i + 2] = grain;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  return configureRepeat(new THREE.CanvasTexture(canvas), 5, 5, anisotropy, false);
}

function createLeatherMaps(anisotropy: number): {
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const mask = size - 1;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bumpImage = bCtx.createImageData(size, size);
  const bData = bumpImage.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const roughImage = rCtx.createImageData(size, size);
  const rData = roughImage.data;

  // Base fill: bump #7b7b7b (123), roughness #bcbcbc (188)
  for (let i = 0; i < bData.length; i += 4) {
    bData[i] = 123;
    bData[i + 1] = 123;
    bData[i + 2] = 123;
    bData[i + 3] = 255;

    rData[i] = 188;
    rData[i + 1] = 188;
    rData[i + 2] = 188;
    rData[i + 3] = 255;
  }

  const rand = seededNoise(9917);

  // Fine supple lambskin grain (periodically wrapped across tile edges via bitmask)
  for (let i = 0; i < 7500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 1.0 + rand() * 2.6;
    const ry = 0.8 + rand() * 2.2;
    const rot = rand() * Math.PI;
    const shade = 114 + Math.floor(rand() * 40);
    const alpha = 0.2 + rand() * 0.24;
    const rShade = 172 + Math.floor(rand() * 52);
    const rAlpha = alpha * 0.78;

    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const invRx2 = 1 / (rx * rx);
    const invRy2 = 1 / (ry * ry);
    const halfW = Math.sqrt(rx * rx * cos * cos + ry * ry * sin * sin) + 0.6;
    const halfH = Math.sqrt(rx * rx * sin * sin + ry * ry * cos * cos) + 0.6;

    const x0 = Math.floor(x - halfW);
    const x1 = Math.floor(x + halfW);
    const y0 = Math.floor(y - halfH);
    const y1 = Math.floor(y + halfH);

    for (let py = y0; py <= y1; py++) {
      const dy = py + 0.5 - y;
      const rowOffset = (py & mask) << 9;
      const dx0 = x0 + 0.5 - x;
      let u = dx0 * cos + dy * sin;
      let v = -dx0 * sin + dy * cos;

      for (let px = x0; px <= x1; px++, u += cos, v -= sin) {
        const d2 = u * u * invRx2 + v * v * invRy2;
        if (d2 >= 1.9) continue;

        let coverage: number;
        if (d2 === 0) {
          coverage = Math.min(1, Math.min(rx, ry) + 0.5);
        } else {
          const d = Math.sqrt(d2);
          const gx = u * invRx2;
          const gy = v * invRy2;
          const gradF = Math.sqrt(gx * gx + gy * gy);
          const sdf = gradF > 1e-6 ? ((d - 1.0) * d) / gradF : d - 1.0;
          if (sdf >= 0.5) continue;
          coverage = sdf <= -0.5 ? 1.0 : 0.5 - sdf;
        }

        const p = (rowOffset + (px & mask)) << 2;
        const aB = alpha * coverage;
        const bv = (bData[p] * (1 - aB) + shade * aB + 0.5) | 0;
        bData[p] = bv;
        bData[p + 1] = bv;
        bData[p + 2] = bv;

        const aR = rAlpha * coverage;
        const rv = (rData[p] * (1 - aR) + rShade * aR + 0.5) | 0;
        rData[p] = rv;
        rData[p + 1] = rv;
        rData[p + 2] = rv;
      }
    }
  }

  bCtx.putImageData(bumpImage, 0, 0);
  rCtx.putImageData(roughImage, 0, 0);

  // Subtle natural leather micro-creases (periodically wrapped across tile edges)
  bCtx.strokeStyle = 'rgba(52, 52, 52, 0.18)';
  bCtx.lineWidth = 0.7;
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 20;
    const ang = rand() * Math.PI * 2;
    const cx = x + Math.cos(ang + 0.25) * len * 0.5;
    const cy = y + Math.sin(ang + 0.25) * len * 0.5;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;

    const pad = 2;
    const minX = Math.min(x, cx, ex) - pad;
    const maxX = Math.max(x, cx, ex) + pad;
    const minY = Math.min(y, cy, ey) - pad;
    const maxY = Math.max(y, cy, ey) + pad;

    const xOffsets = [0];
    if (minX < 0) xOffsets.push(size);
    if (maxX > size) xOffsets.push(-size);

    const yOffsets = [0];
    if (minY < 0) yOffsets.push(size);
    if (maxY > size) yOffsets.push(-size);

    for (let xi = 0; xi < xOffsets.length; xi++) {
      const ox = xOffsets[xi];
      for (let yi = 0; yi < yOffsets.length; yi++) {
        const oy = yOffsets[yi];
        bCtx.beginPath();
        bCtx.moveTo(x + ox, y + oy);
        bCtx.quadraticCurveTo(cx + ox, cy + oy, ex + ox, ey + oy);
        bCtx.stroke();
      }
    }
  }

  return {
    bump: configureRepeat(new THREE.CanvasTexture(bumpCanvas), 3, 2, anisotropy, false),
    roughness: configureRepeat(new THREE.CanvasTexture(roughCanvas), 3, 2, anisotropy, false),
  };
}

function createAcousticMeshMaps(anisotropy: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Radial depth shading suggesting an acoustic driver baffle beneath the weave
  const cx = size / 2;
  const cy = size / 2;
  const bgGrad = cCtx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.48);
  bgGrad.addColorStop(0, '#181b22');
  bgGrad.addColorStop(0.52, '#101217');
  bgGrad.addColorStop(0.75, '#0c0e12');
  bgGrad.addColorStop(1, '#08090c');
  cCtx.fillStyle = bgGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, size, size);

  // Subtle concentric driver ring silhouette underneath fabric
  cCtx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  cCtx.lineWidth = 2;
  cCtx.beginPath();
  cCtx.arc(cx, cy, size * 0.26, 0, Math.PI * 2);
  cCtx.stroke();
  cCtx.beginPath();
  cCtx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
  cCtx.stroke();

  // Precision hexagonal acoustic mesh weave
  const step = 10;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const offset = (y / step) % 2 === 0 ? 0 : step * 0.5;
      const px = (x + offset) % size;
      const py = y + step * 0.5;

      cCtx.fillStyle = 'rgba(7, 8, 11, 0.72)';
      cCtx.beginPath();
      cCtx.arc(px, py, step * 0.24, 0, Math.PI * 2);
      cCtx.fill();

      cCtx.strokeStyle = 'rgba(38, 42, 50, 0.35)';
      cCtx.lineWidth = 0.8;
      cCtx.stroke();

      bCtx.fillStyle = '#bdbdbd';
      bCtx.beginPath();
      bCtx.arc(px, py, step * 0.26, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const color = new THREE.CanvasTexture(colorCanvas);
  color.colorSpace = THREE.SRGBColorSpace;
  color.anisotropy = anisotropy;
  color.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.anisotropy = anisotropy;
  bump.needsUpdate = true;

  return { color, bump };
}

function createOrvynBrandingMaps(anisotropy: number): {
  color: THREE.CanvasTexture;
  etch: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 1024;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = size;
  eCanvas.height = size;
  const eCtx = eCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Neutral near-white radial brushed base so material.color drives exact finish albedo
  const discGrad = cCtx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.52);
  discGrad.addColorStop(0, '#f4f5f7');
  discGrad.addColorStop(0.75, '#eaecf0');
  discGrad.addColorStop(1, '#dcdfe6');
  cCtx.fillStyle = discGrad;
  cCtx.fillRect(0, 0, size, size);

  eCtx.clearRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#848484';
  rCtx.fillRect(0, 0, size, size);

  // Ultra-fine concentric CNC-turned lathe micro-grooves on outer faceplate
  const rand = seededNoise(3137);
  for (let i = 0; i < 420; i++) {
    const r = 36 + rand() * 460;
    const shade = 224 + Math.floor(rand() * 26);
    cCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.28)`;
    cCtx.lineWidth = 1;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.stroke();

    const rTone = 114 + Math.floor(rand() * 24);
    rCtx.strokeStyle = `rgba(${rTone},${rTone},${rTone},0.16)`;
    rCtx.beginPath();
    rCtx.arc(cx, cy, r, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Subtle recessed laser-etched ORVYN wordmark & architectural emblem
  const drawMark = (
    ctx: CanvasRenderingContext2D,
    strokeColor: string,
    fillColor: string,
    subFillColor: string
  ) => {
    ctx.save();
    ctx.translate(cx, cy);

    // Split precision acoustic ring emblem
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -48, 19, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -48, 19, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();

    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.arc(0, -48, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Tracked laser-etched ORVYN wordmark
    ctx.font = '500 46px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const letters = ['O', 'R', 'V', 'Y', 'N'];
    const spacing = 48;
    const startX = -((letters.length - 1) * spacing) / 2;
    letters.forEach((char, idx) => {
      ctx.fillText(char, startX + idx * spacing, 20);
    });

    // Subtle micro-engraved model code near bottom of faceplate
    ctx.fillStyle = subFillColor;
    ctx.font = '500 18px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif';
    const subLetters = ['O', 'N', 'E'];
    const subSpacing = 22;
    const subStartX = -((subLetters.length - 1) * subSpacing) / 2;
    subLetters.forEach((char, idx) => {
      ctx.fillText(char, subStartX + idx * subSpacing, 265);
    });

    ctx.restore();
  };

  drawMark(
    eCtx,
    'rgba(255, 255, 255, 0.90)',
    'rgba(255, 255, 255, 0.95)',
    'rgba(255, 255, 255, 0.72)'
  );
  drawMark(bCtx, '#525252', '#4c4c4c', '#626262');
  drawMark(rCtx, '#424242', '#3c3c3c', '#505050');

  const color = new THREE.CanvasTexture(cCanvas);
  color.colorSpace = THREE.SRGBColorSpace;
  color.anisotropy = anisotropy;
  color.needsUpdate = true;

  const etch = new THREE.CanvasTexture(eCanvas);
  etch.colorSpace = THREE.SRGBColorSpace;
  etch.anisotropy = anisotropy;
  etch.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.anisotropy = anisotropy;
  bump.needsUpdate = true;

  const roughness = new THREE.CanvasTexture(rCanvas);
  roughness.anisotropy = anisotropy;
  roughness.needsUpdate = true;

  return { color, etch, bump, roughness };
}

function createChannelMarkerTexture(
  label: 'L' | 'R',
  anisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(180, 186, 198, 0.20)';
  ctx.font = '500 120px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, size / 2, size / 2 + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(0.78, 'rgba(0, 0, 0, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(anisotropy: number): ProceduralTextureSet {
  const titanium = createBrushedTitaniumMaps(anisotropy);
  const graphiteBump = createGraphiteMicroMap(anisotropy);
  const leather = createLeatherMaps(anisotropy);
  const acoustic = createAcousticMeshMaps(anisotropy);
  const branding = createOrvynBrandingMaps(anisotropy);

  return {
    titaniumBump: titanium.bump,
    titaniumRoughness: titanium.roughness,
    graphiteBump,
    leatherBump: leather.bump,
    leatherRoughness: leather.roughness,
    acousticColor: acoustic.color,
    acousticBump: acoustic.bump,
    brandingColor: branding.color,
    brandingEtch: branding.etch,
    brandingBump: branding.bump,
    brandingRoughness: branding.roughness,
    leftMarker: createChannelMarkerTexture('L', anisotropy),
    rightMarker: createChannelMarkerTexture('R', anisotropy),
    contactShadow: createContactShadowTexture(),
  };
}

export function disposeProceduralTextures(textures: ProceduralTextureSet): void {
  Object.values(textures).forEach((tex) => tex.dispose());
}
