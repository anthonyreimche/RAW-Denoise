// A line-by-line transcription of darktable 5.6.1's raw denoise for a Bayer
// mosaic (src/iop/rawdenoise.c: compute_channel_noise, wavelet_denoise,
// commit_params; src/common/dwt.c: dwt_denoise and its two passes; © the
// darktable developers, GPL-3.0-or-later), kept apart from src/ so the tests
// compare the extension's own model against darktable's code, not against
// itself. float arithmetic is followed with Math.fround where darktable rounds.

const f32 = Math.fround;
const BANDS = 5;

export interface DtParams {
  threshold: number;
  /** y[channel][band], channels all, R, G, B. */
  y: number[][];
}

/** commit_params: the curve sampled at its five nodes through CurveDataSample's
 *  16-bit table. Node x positions are darktable's defaults, k / 4, so each
 *  sample lands on a node and catmull_rom_val returns its y. */
export function force(p: DtParams): number[][] {
  return p.y.map((row) =>
    row.map((y) => {
      let val = Math.trunc(f32(f32(y) * 65535) + 0.5);
      if (val > 65535) val = 65535;
      if (val < 0) val = 0;
      return f32(0 + 1 * val * f32(1 / 0x10000));
    }),
  );
}

export function computeChannelNoise(color: number, data: { threshold: number; force: number[][] }): number[] {
  const noiseAll = [0.8002, 0.2735, 0.1202, 0.0585, 0.0291, 0.0152, 0.008, 0.0044].map(f32);
  const noise: number[] = [];
  for (let i = 0; i < BANDS; i++) {
    let chan: number;
    switch (color) {
      case 0:
        chan = data.force[1][BANDS - i - 1];
        break;
      case 2:
        chan = data.force[3][BANDS - i - 1];
        break;
      default:
        chan = data.force[2][BANDS - i - 1];
        break;
    }
    chan = f32(chan * chan);
    chan = f32(chan * chan);
    let all = data.force[0][BANDS - i - 1];
    all = f32(all * all);
    all = f32(all * all);
    noise[i] = f32(f32(f32(f32(noiseAll[i] * all) * chan) * 16) * 16);
    noise[i] = f32(noise[i] * f32(data.threshold));
  }
  return noise;
}

/** dwt_interleave_rows only reorders the work between threads; the rows are
 *  independent, so plain order gives the same result. */
function dwtDenoiseVert1ch(out: Float32Array, inp: Float32Array, height: number, width: number, lev: number): void {
  const vscale = Math.min(1 << lev, height - 1);
  for (let row = 0; row < height; row++) {
    const rowstart = row * width;
    const belowRow = row + vscale < height ? row + vscale : 2 * (height - 1) - (row + vscale);
    const above = Math.abs(row - vscale) * width;
    const below = belowRow * width;
    for (let col = 0; col < width; col++) {
      out[rowstart + col] = f32(f32(f32(2 * inp[rowstart + col]) + inp[above + col]) + inp[below + col]);
    }
  }
}

function dwtDenoiseHoriz1ch(
  out: Float32Array,
  inp: Float32Array,
  accum: Float32Array,
  height: number,
  width: number,
  lev: number,
  thold: number,
  last: boolean,
): void {
  const hscale = Math.min(1 << lev, width - 1);
  for (let row = 0; row < height; row++) {
    const ri = row * width;
    const leftEnd = Math.min(hscale, width);
    const rightStart = Math.max(width - hscale, leftEnd);
    const step = (col: number, left: number, right: number) => {
      const hat = f32(f32(f32(f32(2 * out[ri + col]) + out[ri + left]) + out[ri + right]) / 16);
      const diff = f32(inp[ri + col] - hat);
      inp[ri + col] = hat;
      accum[ri + col] = f32(accum[ri + col] + f32(Math.max(f32(diff - thold), 0) + Math.min(f32(diff + thold), 0)));
    };
    for (let col = 0; col < leftEnd; col++) {
      const rightpos = col + hscale < width ? col + hscale : 2 * (width - 1) - (col + hscale);
      step(col, hscale - col, rightpos);
    }
    for (let col = leftEnd; col < rightStart; col++) step(col, col - hscale, col + hscale);
    for (let col = rightStart; col < width; col++) step(col, col - hscale, 2 * (width - 1) - (col + hscale));
    if (last) {
      for (let col = 0; col < width; col++) inp[ri + col] = f32(inp[ri + col] + accum[ri + col]);
    }
  }
}

export function dwtDenoise(img: Float32Array, width: number, height: number, bands: number, noise: number[]): void {
  const details = new Float32Array(width * height);
  const interm = new Float32Array(width * height);
  for (let lev = 0; lev < bands; lev++) {
    const last = lev + 1 === bands;
    dwtDenoiseVert1ch(interm, img, height, width, lev);
    dwtDenoiseHoriz1ch(interm, img, details, height, width, lev, noise[lev], last);
  }
}

/** FC(row, col, filters) for an RGGB sensor: 0 red, 1 green, 2 blue. */
export function rggb(row: number, col: number): number {
  return (row & 1) === 0 ? ((col & 1) === 0 ? 0 : 1) : (col & 1) === 0 ? 1 : 2;
}

/** wavelet_denoise for a Bayer mosaic with the RGGB layout. */
export function waveletDenoise(inp: Float32Array, width: number, height: number, p: DtParams): Float32Array {
  const out = new Float32Array(inp.length);
  const data = { threshold: p.threshold, force: force(p) };
  for (let c = 0; c < 4; c++) {
    const color = rggb(c % 2, (c / 2) | 0);
    const noise = computeChannelNoise(color, data);
    const halfwidth = ((width / 2) | 0) + (width & ~(c >> 1) & 1);
    const halfheight = ((height / 2) | 0) + (height & ~c & 1);
    const fimg = new Float32Array(halfwidth * halfheight);
    const offset = (c & 2) >> 1;
    const senselwidth = ((width - offset + 1) / 2) | 0;
    for (let row = c & 1; row < height; row += 2) {
      const base = ((row / 2) | 0) * halfwidth;
      for (let col = 0; col < senselwidth; col++) fimg[base + col] = f32(Math.sqrt(Math.max(0, inp[row * width + offset + 2 * col])));
    }
    dwtDenoise(fimg, halfwidth, halfheight, BANDS, noise);
    for (let row = c & 1; row < height; row += 2) {
      const base = ((row / 2) | 0) * halfwidth;
      for (let col = 0; col < senselwidth; col++) {
        const d = fimg[base + col];
        out[row * width + offset + 2 * col] = f32(d * d);
      }
    }
  }
  return out;
}

/** process(): a copy unless the threshold is above 0. */
export function rawdenoise(inp: Float32Array, width: number, height: number, p: DtParams): Float32Array {
  if (!(p.threshold > 0)) return Float32Array.from(inp);
  return waveletDenoise(inp, width, height, p);
}
