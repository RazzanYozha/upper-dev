/**
 * On-device hair recolouring. Given the captured photo and a hair-probability mask
 * (0–1 per pixel from the MediaPipe hair segmenter), shifts the hue/saturation of
 * hair pixels to a target tone and moves the hair's overall lightness toward it,
 * while keeping each strand's relative light and shadow (texture).
 */

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hue2rgb(p: number, q: number, t: number) {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, h + 1 / 3) * 255, hue2rgb(p, q, h) * 255, hue2rgb(p, q, h - 1 / 3) * 255];
}

/**
 * Returns a new ImageData with the hair recoloured.
 * @param mask   hair probability per pixel, same width × height as `source`
 * @param intensity 0–1 overall strength
 */
export function recolorHair(source: ImageData, mask: Float32Array, hex: string, intensity = 0.85): ImageData {
  const out = new ImageData(new Uint8ClampedArray(source.data), source.width, source.height);
  const d = out.data;
  const [tr, tg, tb] = hexToRgb(hex);
  const [th, ts, tl] = rgbToHsl(tr, tg, tb);

  // Mean lightness of confident hair pixels, so the whole head shifts together.
  let sum = 0;
  let count = 0;
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    if (mask[i] > 0.6) {
      sum += rgbToHsl(d[p], d[p + 1], d[p + 2])[2];
      count++;
    }
  }
  if (count === 0) return out;
  const meanL = sum / count;
  const shift = (tl - meanL) * 0.8;

  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    const m = Math.min(1, Math.max(0, (mask[i] - 0.15) / 0.7)) * intensity;
    if (m <= 0.01) continue;
    const [, s, l] = rgbToHsl(d[p], d[p + 1], d[p + 2]);
    const nl = Math.min(0.92, Math.max(0.03, l + shift));
    const ns = ts * 0.9 + s * 0.1;
    const [r, g, b] = hslToRgb(th, ns, nl);
    d[p] = d[p] + (r - d[p]) * m;
    d[p + 1] = d[p + 1] + (g - d[p + 1]) * m;
    d[p + 2] = d[p + 2] + (b - d[p + 2]) * m;
  }
  return out;
}

/** Resamples a mask to the target size (nearest-neighbour; the mask is softened later). */
export function resizeMask(mask: Float32Array, mw: number, mh: number, w: number, h: number): Float32Array {
  if (mw === w && mh === h) return mask;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(mh - 1, Math.floor((y / h) * mh));
    for (let x = 0; x < w; x++) {
      const sx = Math.min(mw - 1, Math.floor((x / w) * mw));
      out[y * w + x] = mask[sy * mw + sx];
    }
  }
  return out;
}

/** Separable box blur to feather mask edges (radius in pixels). */
export function featherMask(mask: Float32Array, w: number, h: number, radius = 3): Float32Array {
  if (radius < 1) return mask;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const size = radius * 2 + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -radius; x <= radius; x++) acc += mask[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / size;
      const add = mask[y * w + Math.min(w - 1, x + radius + 1)];
      const sub = mask[y * w + Math.max(0, x - radius)];
      acc += add - sub;
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -radius; y <= radius; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / size;
      const add = tmp[Math.min(h - 1, y + radius + 1) * w + x];
      const sub = tmp[Math.max(0, y - radius) * w + x];
      acc += add - sub;
    }
  }
  return out;
}
