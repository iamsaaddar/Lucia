import * as THREE from 'three';
import type { FabricType, GarmentSpec } from '@/lib/wardrobe';

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  {
    isColor = true,
    repeatX = 1,
    repeatY = 1,
    anisotropy = 4,
    wrap = THREE.RepeatWrapping,
  }: {
    isColor?: boolean;
    repeatX?: number;
    repeatY?: number;
    anisotropy?: number;
    wrap?: THREE.Wrapping;
  } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 6 ? clean : 'CCCCCC', 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(ca.r + (cb.r - ca.r) * t);
  const g = Math.round(ca.g + (cb.g - ca.g) * t);
  const bl = Math.round(ca.b + (cb.b - ca.b) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

export interface FabricTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createFabricTextures(
  spec: Pick<
    GarmentSpec,
    'primaryColor' | 'secondaryColor' | 'accentColor' | 'fabric' | 'pattern' | 'graphicText'
  >,
  anisotropy = 4,
  repeatX = 1,
  repeatY = 1
): FabricTextureSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  const rand = seededRandom(42);

  // Base fill
  ctx.fillStyle = spec.primaryColor;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, size, size);

  // Pattern rendering
  switch (spec.pattern) {
    case 'sunset-stripe': {
      // Iconic Vice City retro diagonal/horizontal sunset bands
      const bandTop = size * 0.28;
      ctx.fillStyle = spec.secondaryColor;
      ctx.fillRect(0, bandTop, size, size * 0.13);
      ctx.fillStyle = spec.accentColor;
      ctx.fillRect(0, bandTop + size * 0.16, size, size * 0.08);
      ctx.fillStyle = mixHex(spec.secondaryColor, spec.accentColor, 0.5);
      ctx.fillRect(0, bandTop + size * 0.27, size, size * 0.045);

      // Subtle collar/hem accent trims
      ctx.fillStyle = spec.secondaryColor;
      ctx.fillRect(0, 0, size, size * 0.055);
      ctx.fillRect(0, size * 0.945, size, size * 0.055);
      break;
    }
    case 'denim-wash': {
      // Authentic indigo/colored denim vertical fading & thigh whiskers
      const grad = ctx.createLinearGradient(0, 0, size, 0);
      grad.addColorStop(0, mixHex(spec.primaryColor, '#0e141c', 0.22));
      grad.addColorStop(0.24, spec.primaryColor);
      grad.addColorStop(0.5, mixHex(spec.primaryColor, spec.secondaryColor, 0.58));
      grad.addColorStop(0.76, spec.primaryColor);
      grad.addColorStop(1, mixHex(spec.primaryColor, '#0e141c', 0.22));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Soft whiskering creases near upper waist
      ctx.strokeStyle = mixHex(spec.secondaryColor, '#ffffff', 0.28);
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 3;
      for (let i = 0; i < 14; i++) {
        const y = size * 0.18 + i * 16;
        ctx.beginPath();
        ctx.moveTo(0, y + (rand() - 0.5) * 10);
        ctx.quadraticCurveTo(size * 0.5, y + (rand() - 0.5) * 18, size, y + (rand() - 0.5) * 10);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Subtle topstitching lines
      ctx.strokeStyle = spec.accentColor;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.lineTo(size, 26);
      ctx.moveTo(0, size - 24);
      ctx.lineTo(size, size - 24);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'palm-print': {
      ctx.fillStyle = spec.primaryColor;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 16; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        const scale = 0.65 + rand() * 0.7;
        const rot = rand() * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.scale(scale, scale);
        ctx.fillStyle = i % 3 === 0 ? spec.accentColor : spec.secondaryColor;
        ctx.globalAlpha = 0.72;
        // Stem
        ctx.fillRect(-2, -62, 4, 124);
        // Frond leaflets
        for (let l = -50; l <= 44; l += 14) {
          const len = 34 - Math.abs(l) * 0.42;
          ctx.beginPath();
          ctx.ellipse(-len * 0.5, l, len * 0.55, 5, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(len * 0.5, l, len * 0.55, 5, 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'tie-dye': {
      const baseGrad = ctx.createRadialGradient(
        size * 0.5,
        size * 0.45,
        20,
        size * 0.5,
        size * 0.45,
        size * 0.68
      );
      baseGrad.addColorStop(0, spec.secondaryColor);
      baseGrad.addColorStop(0.45, spec.primaryColor);
      baseGrad.addColorStop(1, spec.accentColor);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 20; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 45 + rand() * 110;
        const g = ctx.createRadialGradient(x, y, 4, x, y, r);
        const col = i % 3 === 0 ? spec.secondaryColor : i % 3 === 1 ? spec.accentColor : spec.primaryColor;
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'camo': {
      ctx.fillStyle = spec.primaryColor;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 38; i++) {
        ctx.fillStyle = i % 2 === 0 ? spec.secondaryColor : spec.accentColor;
        ctx.globalAlpha = i % 2 === 0 ? 0.72 : 0.4;
        const x = rand() * size;
        const y = rand() * size;
        const rx = 28 + rand() * 58;
        const ry = 18 + rand() * 40;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'leopard': {
      ctx.fillStyle = spec.primaryColor;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 65; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 10 + rand() * 12;
        ctx.fillStyle = spec.accentColor;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = spec.secondaryColor;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(x, y, r, rand() * 0.5, rand() * 0.5 + Math.PI * 1.45);
        ctx.stroke();
      }
      break;
    }
    case 'checkered': {
      const cells = 12;
      const cell = size / cells;
      for (let y = 0; y < cells; y++) {
        for (let x = 0; x < cells; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? spec.primaryColor : spec.secondaryColor;
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
      ctx.strokeStyle = spec.accentColor;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.4;
      for (let i = 0; i <= cells; i += 2) {
        ctx.beginPath();
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, size);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'geometric': {
      ctx.fillStyle = spec.primaryColor;
      ctx.fillRect(0, 0, size, size);
      const step = 64;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          ctx.fillStyle = spec.secondaryColor;
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.moveTo(x, y + step);
          ctx.lineTo(x + step * 0.5, y);
          ctx.lineTo(x + step, y + step);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = spec.accentColor;
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.moveTo(x, y + step * 0.5);
          ctx.lineTo(x + step, y + step * 0.5);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'solid':
    default:
      break;
  }

  // Optional crisp chest graphic print (e.g. "VICE" or "LCD")
  if (spec.graphicText && spec.graphicText.trim().length > 0) {
    const label = spec.graphicText.trim().toUpperCase().slice(0, 8);
    ctx.save();
    ctx.font = '700 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Subtle dark backing for legibility
    ctx.fillStyle = spec.accentColor;
    ctx.fillText(label, size * 0.5 + 2, size * 0.34 + 2);
    ctx.fillStyle = spec.pattern === 'sunset-stripe' ? '#FFFFFF' : spec.secondaryColor;
    ctx.fillText(label, size * 0.5, size * 0.34);
    ctx.restore();
  }

  // Fabric surface microstructure (bump + roughness)
  const applyFabricWeave = (fabric: FabricType) => {
    if (fabric === 'denim') {
      // Diagonal twill weave
      bctx.strokeStyle = 'rgba(220,220,220,0.45)';
      bctx.lineWidth = 1.5;
      for (let i = -size; i < size * 2; i += 5) {
        bctx.beginPath();
        bctx.moveTo(i, 0);
        bctx.lineTo(i + size, size);
        bctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      for (let i = -size; i < size * 2; i += 6) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size, size);
        ctx.stroke();
      }
      rctx.fillStyle = '#e4e4e4';
      rctx.fillRect(0, 0, size, size);
    } else if (fabric === 'knit') {
      // Vertical ribbed knit channels
      for (let x = 0; x < size; x += 8) {
        bctx.fillStyle = x % 16 === 0 ? '#a8a8a8' : '#585858';
        bctx.fillRect(x, 0, 4, size);
        ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(x, 0, 4, size);
      }
      rctx.fillStyle = '#ededed';
      rctx.fillRect(0, 0, size, size);
    } else if (fabric === 'silk') {
      // Fine silky directional sheen lines
      for (let y = 0; y < size; y += 3) {
        bctx.fillStyle = y % 6 === 0 ? '#8a8a8a' : '#767676';
        bctx.fillRect(0, y, size, 1.5);
      }
      rctx.fillStyle = '#525252';
      rctx.fillRect(0, 0, size, size);
      // Soft diagonal highlight variation
      const sg = rctx.createLinearGradient(0, 0, size, size);
      sg.addColorStop(0, 'rgba(255,255,255,0.15)');
      sg.addColorStop(0.5, 'rgba(0,0,0,0.12)');
      sg.addColorStop(1, 'rgba(255,255,255,0.12)');
      rctx.fillStyle = sg;
      rctx.fillRect(0, 0, size, size);
    } else if (fabric === 'leather') {
      // Pebbled leather grain
      rctx.fillStyle = '#707070';
      rctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 1600; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const rad = 2 + rand() * 3.5;
        bctx.fillStyle = rand() > 0.5 ? 'rgba(215,215,215,0.35)' : 'rgba(60,60,60,0.35)';
        bctx.beginPath();
        bctx.arc(x, y, rad, 0, Math.PI * 2);
        bctx.fill();
        rctx.fillStyle = rand() > 0.5 ? 'rgba(130,130,130,0.3)' : 'rgba(70,70,70,0.3)';
        rctx.beginPath();
        rctx.arc(x, y, rad, 0, Math.PI * 2);
        rctx.fill();
      }
    } else if (fabric === 'metallic') {
      // Fine sequin / shimmer micro-facets
      rctx.fillStyle = '#404040';
      rctx.fillRect(0, 0, size, size);
      const cell = 8;
      for (let y = 0; y < size; y += cell) {
        for (let x = 0; x < size; x += cell) {
          const v = 100 + Math.floor(rand() * 145);
          bctx.fillStyle = `rgb(${v},${v},${v})`;
          bctx.beginPath();
          bctx.arc(x + cell * 0.5, y + cell * 0.5, cell * 0.42, 0, Math.PI * 2);
          bctx.fill();

          const rv = 35 + Math.floor(rand() * 90);
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.beginPath();
          rctx.arc(x + cell * 0.5, y + cell * 0.5, cell * 0.42, 0, Math.PI * 2);
          rctx.fill();
        }
      }
    } else {
      // Cotton subtle cross-weave
      for (let i = 0; i < size; i += 4) {
        bctx.fillStyle = 'rgba(255,255,255,0.08)';
        bctx.fillRect(i, 0, 1, size);
        bctx.fillRect(0, i, size, 1);
      }
      rctx.fillStyle = '#d8d8d8';
      rctx.fillRect(0, 0, size, size);
    }
  };

  applyFabricWeave(spec.fabric);

  const map = finalizeTexture(colorCanvas, { isColor: true, repeatX, repeatY, anisotropy });
  const bumpMap = finalizeTexture(bumpCanvas, { isColor: false, repeatX, repeatY, anisotropy });
  const roughnessMap = finalizeTexture(roughCanvas, { isColor: false, repeatX, repeatY, anisotropy });

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createSkinTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm sun-kissed Latina/Mediterranean undertone inspired by Lucia Caminos
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#C88D6B');
  grad.addColorStop(0.5, '#C18461');
  grad.addColorStop(1, '#B47654');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(17);
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,215,185,0.035)' : 'rgba(120,62,40,0.03)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, { isColor: true, anisotropy });
}

export function createIrisTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size * 0.5;
  const cy = size * 0.5;

  ctx.fillStyle = '#F6F2EE';
  ctx.fillRect(0, 0, size, size);

  // Outer limbal ring
  ctx.fillStyle = '#1E110B';
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();

  // Warm dark brown-hazel iris
  const irisGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 39);
  irisGrad.addColorStop(0, '#6B4226');
  irisGrad.addColorStop(0.55, '#4A2B18');
  irisGrad.addColorStop(1, '#22120B');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fill();

  // Radial fiber lines
  const rand = seededRandom(99);
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(155,102,62,0.4)' : 'rgba(30,16,8,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
    ctx.lineTo(cx + Math.cos(a) * 35, cy + Math.sin(a) * 35);
    ctx.stroke();
  }

  // Pupil
  ctx.fillStyle = '#080607';
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();

  // Crisp studio catchlight
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx - 11, cy - 11, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.arc(cx + 12, cy + 10, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  return finalizeTexture(canvas, { isColor: true, anisotropy, wrap: THREE.ClampToEdgeWrapping });
}

export function createHairTexture(
  baseColor: string,
  highlightColor: string,
  anisotropy = 4
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(71);
  for (let x = 0; x < size; x += 2) {
    const isHighlight = rand() > 0.78;
    ctx.strokeStyle = isHighlight ? highlightColor : mixHex(baseColor, '#000000', rand() * 0.25);
    ctx.globalAlpha = isHighlight ? 0.55 : 0.35;
    ctx.lineWidth = isHighlight ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 6, size * 0.5, x + (rand() - 0.5) * 4, size);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  return finalizeTexture(canvas, { isColor: true, anisotropy, repeatX: 2, repeatY: 1 });
}

export function createTravertineTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#D8CBC0';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(303);
  for (let y = 0; y < size; y += 3) {
    const bandAlpha = 0.04 + rand() * 0.08;
    ctx.fillStyle = rand() > 0.45 ? `rgba(176,154,136,${bandAlpha})` : `rgba(244,235,226,${bandAlpha})`;
    ctx.fillRect(0, y, size, 2 + rand() * 5);
  }
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(130,108,92,${0.05 + rand() * 0.08})`;
    ctx.fillRect(rand() * size, rand() * size, 8 + rand() * 28, 1.5);
  }

  return finalizeTexture(canvas, { isColor: true, anisotropy, repeatX: 1, repeatY: 1 });
}

export function createTerrazzoTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2B2225';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(512);
  const chipColors = ['#4B3C3D', '#6E554E', '#B7937E', '#3D3135', '#D2B9A5'];
  for (let i = 0; i < 480; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sides = 3 + Math.floor(rand() * 3);
    const rad = 2.5 + rand() * 9.5;
    ctx.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
    ctx.globalAlpha = 0.42 + rand() * 0.36;
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * Math.PI * 2 + rand() * 0.4;
      const r = rad * (0.65 + rand() * 0.45);
      const px = x + Math.cos(ang) * r;
      const py = y + Math.sin(ang) * r;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Subtle architectural tile seams
  ctx.strokeStyle = 'rgba(20, 14, 16, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size * 0.5, size * 0.5);
  ctx.strokeRect(size * 0.5, 0, size * 0.5, size * 0.5);
  ctx.strokeRect(0, size * 0.5, size * 0.5, size * 0.5);
  ctx.strokeRect(size * 0.5, size * 0.5, size * 0.5, size * 0.5);

  return finalizeTexture(canvas, { isColor: true, anisotropy, repeatX: 6, repeatY: 6 });
}
