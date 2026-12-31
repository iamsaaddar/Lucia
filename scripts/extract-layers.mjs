import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = 'public/layers';
fs.mkdirSync(OUT_DIR, { recursive: true });

const SRC_W = 896;
const SRC_H = 1200;
const CANVAS = 1024;
const FIT_W = Math.round((SRC_W * CANVAS) / SRC_H); // 765
const OFFSET_X = Math.floor((CANVAS - FIT_W) / 2); // 129

function colorDist(r1, g1, b1, r2, g2, b2) {
  return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
}

function isWarmSkin(r, g, b) {
  // Lucia's tanned peach-bronze skin tone heuristic (safe against white/black/olive/denim/grey)
  return (
    r > 105 &&
    g > 60 &&
    r - b > 28 &&
    r - g > 14 &&
    g - b > 8 &&
    !(r > 230 && g > 220 && b > 205)
  );
}

function computeBgMask(rgba, w, h, threshold = 44, extraSeeds = []) {
  const bg = new Uint8Array(w * h);
  const corners = [
    [12, 12],
    [w - 12, 12],
    [12, h - 12],
    [w - 12, h - 12],
  ];
  let br = 0,
    bgc = 0,
    bb = 0;
  for (const [cx, cy] of corners) {
    const idx = (cy * w + cx) * 4;
    br += rgba[idx];
    bgc += rgba[idx + 1];
    bb += rgba[idx + 2];
  }
  br = Math.round(br / 4);
  bgc = Math.round(bgc / 4);
  bb = Math.round(bb / 4);

  const stack = [];
  const push = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const p = y * w + x;
    if (bg[p]) return;
    const idx = p * 4;
    if (colorDist(rgba[idx], rgba[idx + 1], rgba[idx + 2], br, bgc, bb) <= threshold) {
      bg[p] = 1;
      stack.push(p);
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  for (const [sx, sy] of extraSeeds) {
    push(sx, sy);
  }

  while (stack.length > 0) {
    const p = stack.pop();
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Strip faint contact shadows under bare feet
  for (let y = 1095; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (bg[p]) continue;
      const idx = p * 4;
      const r = rgba[idx],
        g = rgba[idx + 1],
        b = rgba[idx + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const lum = (r + g + b) / 3;
      if (lum > 175 && sat < 28) bg[p] = 1;
    }
  }
  return bg;
}

function removeSpecks(mask, w, h, passes = 1, minNeighbors = 3) {
  const out = new Uint8Array(mask);
  for (let pass = 0; pass < passes; pass++) {
    const src = new Uint8Array(out);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (src[p] === 0) continue;
        let nb = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (src[(y + dy) * w + (x + dx)] > 0) nb++;
          }
        }
        if (nb < minNeighbors) out[p] = 0;
      }
    }
  }
  return out;
}

function fillInteriorHoles(mask, w, h) {
  const outside = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const p = y * w + x;
    if (outside[p] || mask[p] > 0) return;
    outside[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (stack.length > 0) {
    const p = stack.pop();
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  const filled = new Uint8Array(mask);
  for (let p = 0; p < w * h; p++) {
    if (!outside[p] && filled[p] === 0) filled[p] = 255;
  }
  return filled;
}

function keepLargeComponents(mask, w, h, minArea = 250) {
  const visited = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (mask[start] === 0 || visited[start]) continue;
    const comp = [];
    const stack = [start];
    visited[start] = 1;
    while (stack.length > 0) {
      const p = stack.pop();
      comp.push(p);
      const x = p % w;
      const y = (p - x) / w;
      const nb = [p - 1, p + 1, p - w, p + w];
      for (const n of nb) {
        if (n < 0 || n >= w * h || visited[n] || mask[n] === 0) continue;
        const nx = n % w;
        if (Math.abs(nx - x) > 1) continue;
        visited[n] = 1;
        stack.push(n);
      }
    }
    if (comp.length >= minArea) {
      for (const p of comp) out[p] = mask[p];
    }
  }
  return out;
}

function featherEdge(mask, w, h, edgeAlpha = 205) {
  const out = new Uint8Array(mask);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (mask[p] === 255) {
        if (
          mask[p - 1] === 0 ||
          mask[p + 1] === 0 ||
          mask[p - w] === 0 ||
          mask[p + w] === 0
        ) {
          out[p] = edgeAlpha;
        }
      }
    }
  }
  return out;
}

function saveLayer(rgba, alpha, outFile) {
  const buf = Buffer.alloc(SRC_W * SRC_H * 4);
  for (let p = 0; p < SRC_W * SRC_H; p++) {
    const i = p * 4;
    buf[i] = rgba[i];
    buf[i + 1] = rgba[i + 1];
    buf[i + 2] = rgba[i + 2];
    buf[i + 3] = alpha[p];
  }
  return sharp(buf, { raw: { width: SRC_W, height: SRC_H, channels: 4 } })
    .resize(FIT_W, CANVAS, { kernel: 'lanczos3' })
    .extend({
      top: 0,
      bottom: 0,
      left: OFFSET_X,
      right: CANVAS - FIT_W - OFFSET_X,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT_DIR, outFile));
}

async function loadRgba(filePath, dx = 0, dy = 0) {
  const raw = await sharp(filePath)
    .resize(SRC_W, SRC_H)
    .ensureAlpha()
    .raw()
    .toBuffer();

  if (dx === 0 && dy === 0) return new Uint8ClampedArray(raw);
  const br = raw[40],
    bg = raw[41],
    bb = raw[42];
  const out = new Uint8ClampedArray(SRC_W * SRC_H * 4);
  for (let y = 0; y < SRC_H; y++) {
    const sy = y - dy;
    for (let x = 0; x < SRC_W; x++) {
      const sx = x - dx;
      const di = (y * SRC_W + x) * 4;
      if (sx >= 0 && sx < SRC_W && sy >= 0 && sy < SRC_H) {
        const si = (sy * SRC_W + sx) * 4;
        out[di] = raw[si];
        out[di + 1] = raw[si + 1];
        out[di + 2] = raw[si + 2];
        out[di + 3] = 255;
      } else {
        out[di] = br;
        out[di + 1] = bg;
        out[di + 2] = bb;
        out[di + 3] = 255;
      }
    }
  }
  return out;
}

function run() {
  return (async () => {
    const base = await loadRgba('public/character/tops/base-default.jpg');
    const bodySeeds = [
      [448, 820],
      [448, 1020],
      [342, 470],
      [552, 470],
    ];
    const baseBg = computeBgMask(base, SRC_W, SRC_H, 44, bodySeeds);
    const baseAlphaRaw = new Uint8Array(SRC_W * SRC_H);
    for (let p = 0; p < SRC_W * SRC_H; p++) baseAlphaRaw[p] = baseBg[p] ? 0 : 255;
    const baseAlpha = removeSpecks(baseAlphaRaw, SRC_W, SRC_H, 1, 2);
    await saveLayer(base, featherEdge(baseAlpha, SRC_W, SRC_H, 215), 'base-body.png');
    console.log('✓ base-body.png');

    // 1. Base Body (capped variant — ponytail cleanly tucked under cap)
    const capImg = await loadRgba('src/assets/images/layer_black_cap_1798725022352.jpg');
    const capBg = computeBgMask(capImg, SRC_W, SRC_H, 44, bodySeeds);
    const cappedAlpha = new Uint8Array(baseAlpha);
    const cappedRgba = new Uint8ClampedArray(base);
    for (let y = 0; y <= 235; y++) {
      for (let x = 290; x <= 600; x++) {
        const p = y * SRC_W + x;
        const i = p * 4;
        cappedAlpha[p] = capBg[p] ? 0 : 255;
        cappedRgba[i] = capImg[i];
        cappedRgba[i + 1] = capImg[i + 1];
        cappedRgba[i + 2] = capImg[i + 2];
      }
    }
    await saveLayer(
      cappedRgba,
      featherEdge(removeSpecks(cappedAlpha, SRC_W, SRC_H, 1, 2), SRC_W, SRC_H, 215),
      'base-body-capped.png'
    );
    console.log('✓ base-body-capped.png');

    // Standalone cap layer thumbnail/overlay (for UI preview & layering)
    const capOnly = new Uint8Array(SRC_W * SRC_H);
    for (let y = 78; y <= 202; y++) {
      for (let x = 355; x <= 535; x++) {
        const p = y * SRC_W + x;
        if (capBg[p]) continue;
        const i = p * 4;
        const r = capImg[i],
          g = capImg[i + 1],
          b = capImg[i + 2];
        const lum = (r + g + b) / 3;
        if (lum < 135 && !isWarmSkin(r, g, b)) capOnly[p] = 255;
      }
    }
    await saveLayer(
      capImg,
      featherEdge(keepLargeComponents(fillInteriorHoles(removeSpecks(capOnly, SRC_W, SRC_H, 1, 3), SRC_W, SRC_H), SRC_W, SRC_H, 600), SRC_W, SRC_H, 220),
      'headwear-black-cap.png'
    );
    console.log('✓ headwear-black-cap.png');

    // 2. Back Hair (z0 — sits strictly BEHIND base-body)
    const hairImg = await loadRgba('src/assets/images/layer_back_hair_cape_1798725023490.jpg');
    const hairBg = computeBgMask(hairImg, SRC_W, SRC_H, 44, [
      [448, 820],
      [448, 1020],
    ]);
    const hairMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 85; y <= 650; y++) {
      for (let x = 145; x <= 755; x++) {
        const p = y * SRC_W + x;
        if (hairBg[p]) continue;
        // Include outer hair OR expand slightly behind torso silhouette so zero seam shows
        if (baseBg[p]) {
          hairMask[p] = 255;
        }
      }
    }
    // Dilate hair mask by 4px inward behind base-body edges so zero light gap shows
    const hairDilated = new Uint8Array(hairMask);
    for (let step = 0; step < 3; step++) {
      const prev = new Uint8Array(hairDilated);
      for (let y = 1; y < SRC_H - 1; y++) {
        for (let x = 1; x < SRC_W - 1; x++) {
          const p = y * SRC_W + x;
          if (prev[p] === 255) continue;
          if (
            (prev[p - 1] || prev[p + 1] || prev[p - SRC_W] || prev[p + SRC_W]) &&
            !hairBg[p]
          ) {
            hairDilated[p] = 255;
          }
        }
      }
    }
    await saveLayer(
      hairImg,
      featherEdge(keepLargeComponents(hairDilated, SRC_W, SRC_H, 500), SRC_W, SRC_H, 210),
      'back-hair-wavy.png'
    );
    console.log('✓ back-hair-wavy.png');

    // 3. Underwear (z2) — 3 matte colorways
    const uwMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 268; y <= 670; y++) {
      for (let x = 342; x <= 552; x++) {
        if (baseAlpha[y * SRC_W + x] === 0) continue;
        if (!((y >= 268 && y <= 466) || (y >= 542 && y <= 670))) continue;
        const i = (y * SRC_W + x) * 4;
        const r = base[i],
          g = base[i + 1],
          b = base[i + 2];
        const lum = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (lum < 98 && sat < 28) uwMask[y * SRC_W + x] = 255;
      }
    }
    const cleanUw = keepLargeComponents(
      fillInteriorHoles(removeSpecks(uwMask, SRC_W, SRC_H, 1, 3), SRC_W, SRC_H),
      SRC_W,
      SRC_H,
      400
    );
    await saveLayer(base, featherEdge(cleanUw, SRC_W, SRC_H, 225), 'underwear-black.png');
    for (const [name, tr, tg, tb] of [
      ['underwear-grey.png', 132, 136, 144],
      ['underwear-burgundy.png', 124, 40, 52],
    ]) {
      const tinted = new Uint8ClampedArray(base);
      for (let p = 0; p < SRC_W * SRC_H; p++) {
        if (!cleanUw[p]) continue;
        const i = p * 4;
        const lum = (base[i] + base[i + 1] + base[i + 2]) / (3 * 52);
        const f = Math.max(0.45, Math.min(1.45, lum));
        tinted[i] = Math.min(255, Math.round(tr * f));
        tinted[i + 1] = Math.min(255, Math.round(tg * f));
        tinted[i + 2] = Math.min(255, Math.round(tb * f));
      }
      await saveLayer(tinted, featherEdge(cleanUw, SRC_W, SRC_H, 225), name);
    }
    console.log('✓ underwear-black / grey / burgundy');

    // 4. Bottoms: Denim Shorts (z3) — exact blue denim + dark belt + white frayed hem, ZERO skin!
    const shortsImg = await loadRgba('src/assets/images/layer_denim_shorts_1798725022158.jpg');
    const shortsBg = computeBgMask(shortsImg, SRC_W, SRC_H, 44, bodySeeds);
    const shortsMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 510; y <= 735; y++) {
      for (let x = 328; x <= 570; x++) {
        const p = y * SRC_W + x;
        if (shortsBg[p]) continue;
        const i = p * 4;
        const r = shortsImg[i],
          g = shortsImg[i + 1],
          b = shortsImg[i + 2];
        const lum = (r + g + b) / 3;
        const dBase = colorDist(r, g, b, base[i], base[i + 1], base[i + 2]);
        // Keep blue denim, dark brown belt, silver buckle, dark outline, frayed hem — reject unchanged thigh skin!
        const isDenimOrBelt = b >= r - 12 || lum < 92 || dBase > 52;
        if (isDenimOrBelt && !(dBase < 38 && isWarmSkin(r, g, b))) {
          shortsMask[p] = 255;
        }
      }
    }
    const cleanShorts = featherEdge(
      keepLargeComponents(
        fillInteriorHoles(removeSpecks(shortsMask, SRC_W, SRC_H, 2, 4), SRC_W, SRC_H),
        SRC_W,
        SRC_H,
        5000
      ),
      SRC_W,
      SRC_H,
      225
    );
    await saveLayer(shortsImg, cleanShorts, 'bottom-denim-shorts.png');
    console.log('✓ bottom-denim-shorts.png');

    // 5. Bottoms: Charcoal Cargo Pants (z3) — exact low-saturation grey/olive utility cloth + hole-fill
    const cargoImg = await loadRgba('src/assets/images/layer_cargo_pants_1798725022041.jpg');
    const cargoBg = computeBgMask(cargoImg, SRC_W, SRC_H, 44, bodySeeds);
    const cargoMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 505; y <= 1070; y++) {
      for (let x = 315; x <= 582; x++) {
        const p = y * SRC_W + x;
        if (cargoBg[p]) continue;
        const i = p * 4;
        const r = cargoImg[i],
          g = cargoImg[i + 1],
          b = cargoImg[i + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = (r + g + b) / 3;
        if (!isWarmSkin(r, g, b) && (sat < 38 || lum < 115)) {
          cargoMask[p] = 255;
        }
      }
    }
    const cleanCargo = featherEdge(
      keepLargeComponents(
        fillInteriorHoles(removeSpecks(cargoMask, SRC_W, SRC_H, 2, 4), SRC_W, SRC_H),
        SRC_W,
        SRC_H,
        8000
      ),
      SRC_W,
      SRC_H,
      225
    );
    await saveLayer(cargoImg, cleanCargo, 'bottom-cargo-pants.png');
    console.log('✓ bottom-cargo-pants.png');

    // 6. Shoes: White Low-Top Sneakers + Socks (z6) — keep everything below sock cuff (y>=1022)
    const shoesImg = await loadRgba('src/assets/images/layer_white_sneakers_1798725022500.jpg');
    const shoesBg = computeBgMask(shoesImg, SRC_W, SRC_H, 44, [[448, 1020]]);
    const shoesMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 1018; y <= 1168; y++) {
      for (let x = 300; x <= 600; x++) {
        const p = y * SRC_W + x;
        if (shoesBg[p]) continue;
        shoesMask[p] = 255;
      }
    }
    // Keep only left & right shoe/sock components cleanly
    const cleanShoes = featherEdge(
      keepLargeComponents(fillInteriorHoles(shoesMask, SRC_W, SRC_H), SRC_W, SRC_H, 1200),
      SRC_W,
      SRC_H,
      225
    );
    await saveLayer(shoesImg, cleanShoes, 'shoes-white-sneakers.png');
    console.log('✓ shoes-white-sneakers.png');

    // 7. Sunglasses (z7) — crisp frames + dark lenses strictly around eye bridge
    const glassesImg = await loadRgba('src/assets/images/layer_sunglasses_1798725022722.jpg');
    const glassesMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 175; y <= 218; y++) {
      for (let x = 398; x <= 496; x++) {
        const p = y * SRC_W + x;
        const i = p * 4;
        const r = glassesImg[i],
          g = glassesImg[i + 1],
          b = glassesImg[i + 2];
        const lum = (r + g + b) / 3;
        const dBase = colorDist(r, g, b, base[i], base[i + 1], base[i + 2]);
        if (dBase > 32 && lum < 120) {
          glassesMask[p] = 255;
        }
      }
    }
    const cleanGlasses = featherEdge(
      keepLargeComponents(fillInteriorHoles(removeSpecks(glassesMask, SRC_W, SRC_H, 1, 3), SRC_W, SRC_H), SRC_W, SRC_H, 350),
      SRC_W,
      SRC_H,
      220
    );
    await saveLayer(glassesImg, cleanGlasses, 'glasses-sunglasses.png');
    console.log('✓ glasses-sunglasses.png');

    // 8. Top: Charcoal Ribbed Tank (z4) — isolate dark grey ribbed cloth + straps only (ZERO skin/pendant!)
    const tankImg = await loadRgba('public/character/tops/charcoal-tank.jpg', 0, -11);
    const tankBg = computeBgMask(tankImg, SRC_W, SRC_H, 44, bodySeeds);
    const tankMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 268; y <= 525; y++) {
      for (let x = 348; x <= 548; x++) {
        const p = y * SRC_W + x;
        if (tankBg[p]) continue;
        const i = p * 4;
        const r = tankImg[i],
          g = tankImg[i + 1],
          b = tankImg[i + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = (r + g + b) / 3;
        if (lum < 125 && sat < 28 && !isWarmSkin(r, g, b)) {
          tankMask[p] = 255;
        }
      }
    }
    const cleanTank = featherEdge(
      keepLargeComponents(
        fillInteriorHoles(removeSpecks(tankMask, SRC_W, SRC_H, 2, 4), SRC_W, SRC_H),
        SRC_W,
        SRC_H,
        6000
      ),
      SRC_W,
      SRC_H,
      220
    );
    await saveLayer(tankImg, cleanTank, 'top-charcoal-tank.png');
    console.log('✓ top-charcoal-tank.png');

    // 9. Top: White Baby Tee (z4) — isolate cool white/light-grey fabric (ZERO skin/background!)
    const teeImg = await loadRgba('public/character/tops/white-baby-tee.jpg', -1, -10);
    const teeBg = computeBgMask(teeImg, SRC_W, SRC_H, 44, bodySeeds);
    const teeMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 262; y <= 535; y++) {
      for (let x = 315; x <= 582; x++) {
        const p = y * SRC_W + x;
        if (teeBg[p]) continue;
        const i = p * 4;
        const r = teeImg[i],
          g = teeImg[i + 1],
          b = teeImg[i + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = (r + g + b) / 3;
        // White tee fabric is bright & cool-neutral OR dark ink seams around white tee — never warm skin!
        const isTeeCloth = !isWarmSkin(r, g, b) && ((lum > 140 && sat < 26) || (lum < 95 && sat < 25));
        if (isTeeCloth) {
          teeMask[p] = 255;
        }
      }
    }
    const cleanTee = featherEdge(
      keepLargeComponents(
        fillInteriorHoles(removeSpecks(teeMask, SRC_W, SRC_H, 1, 3), SRC_W, SRC_H),
        SRC_W,
        SRC_H,
        8000
      ),
      SRC_W,
      SRC_H,
      225
    );
    await saveLayer(teeImg, cleanTee, 'top-white-baby-tee.png');
    console.log('✓ top-white-baby-tee.png');

    // 10. Top: Olive Zip Hoodie (z4) — isolate olive-green fleece + hood + sleeves (ZERO face/chest skin/bra!)
    const hoodieImg = await loadRgba('public/character/tops/olive-zip-hoodie.jpg', 4, 2);
    const hoodieBg = computeBgMask(hoodieImg, SRC_W, SRC_H, 44, bodySeeds);
    const hoodieMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 238; y <= 650; y++) {
      for (let x = 262; x <= 635; x++) {
        const p = y * SRC_W + x;
        if (hoodieBg[p]) continue;
        const i = p * 4;
        const r = hoodieImg[i],
          g = hoodieImg[i + 1],
          b = hoodieImg[i + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = (r + g + b) / 3;
        // Olive green cotton: green >= red - 8, muted, not warm tanned skin, and silver zipper
        const isOliveOrZip =
          (!isWarmSkin(r, g, b) && g >= r - 10 && lum > 35 && lum < 185 && sat < 52) ||
          (sat < 16 && lum > 155 && lum < 235 && x > 432 && x < 462 && y > 355 && y < 535);
        if (isOliveOrZip) {
          hoodieMask[p] = 255;
        }
      }
    }
    const cleanHoodie = featherEdge(
      keepLargeComponents(
        fillInteriorHoles(removeSpecks(hoodieMask, SRC_W, SRC_H, 1, 3), SRC_W, SRC_H),
        SRC_W,
        SRC_H,
        12000
      ),
      SRC_W,
      SRC_H,
      220
    );
    await saveLayer(hoodieImg, cleanHoodie, 'top-olive-zip-hoodie.png');
    console.log('✓ top-olive-zip-hoodie.png');

    // 11. Outerwear: Open Black Leather Moto Jacket (z5) — HOLLOW shell (ZERO chest/bra/underwear/hair baked in!)
    const motoImg = await loadRgba('public/character/tops/black-moto-jacket.jpg', 6, 4);
    const motoBg = computeBgMask(motoImg, SRC_W, SRC_H, 44, bodySeeds);
    const motoMask = new Uint8Array(SRC_W * SRC_H);
    for (let y = 248; y <= 638; y++) {
      for (let x = 262; x <= 635; x++) {
        const p = y * SRC_W + x;
        if (motoBg[p]) continue;
        // Leave the central open front gap hollow so ANY top underneath shines cleanly through
        if (x >= 412 && x <= 484 && y >= 250 && y <= 570) continue;
        // Exclude central hip/underwear area below jacket hem while keeping outer leather sleeves to wrists
        if (y > 558 && x >= 332 && x <= 562) continue;
        // Exclude tiny dark brown ponytail curl above left shoulder lapel
        if (y < 292 && x >= 355 && x <= 416) continue;
        const i = p * 4;
        const r = motoImg[i],
          g = motoImg[i + 1],
          b = motoImg[i + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = (r + g + b) / 3;
        // Cool matte black leather + brushed silver snaps/zippers — never warm skin or brown hair
        if (!isWarmSkin(r, g, b) && sat < 24 && lum < 208) {
          if (y > 626 && x > 320 && x < 570) continue;
          motoMask[p] = 255;
        }
      }
    }
    const cleanMoto = featherEdge(
      keepLargeComponents(
        fillInteriorHoles(removeSpecks(motoMask, SRC_W, SRC_H, 2, 4), SRC_W, SRC_H),
        SRC_W,
        SRC_H,
        6000
      ),
      SRC_W,
      SRC_H,
      220
    );
    await saveLayer(motoImg, cleanMoto, 'outerwear-black-moto.png');
    console.log('✓ outerwear-black-moto.png');

    // Generate 2 crisp verification composites:
    // A) Full street stack (back hair + body + tee + denim shorts + moto jacket + sneakers + sunglasses)
    await sharp({
      create: {
        width: CANVAS,
        height: CANVAS,
        channels: 4,
        background: { r: 242, g: 241, b: 238, alpha: 1 },
      },
    })
      .composite([
        { input: path.join(OUT_DIR, 'back-hair-wavy.png') },
        { input: path.join(OUT_DIR, 'base-body.png') },
        { input: path.join(OUT_DIR, 'underwear-black.png') },
        { input: path.join(OUT_DIR, 'bottom-denim-shorts.png') },
        { input: path.join(OUT_DIR, 'top-white-baby-tee.png') },
        { input: path.join(OUT_DIR, 'outerwear-black-moto.png') },
        { input: path.join(OUT_DIR, 'shoes-white-sneakers.png') },
        { input: path.join(OUT_DIR, 'glasses-sunglasses.png') },
      ])
      .png()
      .toFile(path.join(OUT_DIR, '_verify_full.png'));

    // B) Tucked + Capped stack (olive/tank tucked inside cargo pants + cap hides back hair rule!)
    await sharp({
      create: {
        width: CANVAS,
        height: CANVAS,
        channels: 4,
        background: { r: 242, g: 241, b: 238, alpha: 1 },
      },
    })
      .composite([
        { input: path.join(OUT_DIR, 'base-body-capped.png') },
        { input: path.join(OUT_DIR, 'underwear-black.png') },
        { input: path.join(OUT_DIR, 'top-olive-zip-hoodie.png') },
        { input: path.join(OUT_DIR, 'bottom-cargo-pants.png') },
        { input: path.join(OUT_DIR, 'shoes-white-sneakers.png') },
      ])
      .png()
      .toFile(path.join(OUT_DIR, '_verify_tucked.png'));

    console.log('✓ Verification composites ready.');
  })();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
