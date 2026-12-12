# RAW Denoise for Safelight

Wavelet noise reduction for RAW photos, applied as they're decoded. It's a port of an established open source raw denoise module: each of the sensor's colour channels goes into square-root space, where photon noise is about the same everywhere, is split into five levels of detail from fine to coarse, and keeps only the part of each level that stands above that level's noise threshold.

RAW Denoise is off by default. It works on RAW photos only; a JPEG, TIFF or HEIF has no sensor noise left to model.

## Controls

The **RAW Denoise** panel in Develop has:

- **RAW denoise**, the on/off switch.
- **Noise threshold**, the strength. 0.01 is the default. The slider runs to 0.1; type a value to go up to 1.
- A graph with four curves: **All**, **R**, **G** and **B**. Left is coarse detail, right is fine. Raise a curve to smooth more at that scale, lower it to keep more. **All** scales every channel; **R**, **G** and **B** scale one of the sensor's colours each, on top of it. The middle line (0.5) leaves the threshold as it is.

Drag anywhere on the graph to pull the curve toward the pointer. The circle shows how far a drag reaches; the mouse wheel changes it. Double-click resets the curve you're on.

## How it fits into Safelight

Denoising belongs on the sensor mosaic, before demosaic. Safelight's GPU sees the demosaiced image, so RAW Denoise works on each colour channel at full size with every step doubled. A step of 2^(level + 1) pixels only touches pixels of the same row and column parity, so each of the channel's four interleaved sub-images gets exactly the treatment of a half-size sensor plane. On Fujifilm X-Trans cameras the reference implementation uses full-size planes with steps of 2^level pixels, and so does RAW Denoise. It picks the layout from the camera model.

Other details:

- The denoise belongs on the sensor's own colours, before the camera's colour matrix mixes them. After it, each channel carries a mix of the sensor's noise, amplified, and the same thresholds take out much less. So RAW Denoise converts back to camera RGB first. Safelight doesn't pass the photo's own matrix on, so it uses the median of LibRaw's camera matrices over 65 camera bodies; on the test photos that matches the reference implementation as well as each camera's own matrix does.
- The stages run in the decode phase, after a lens correction's colour-fringe fix and before Capture Sharpening, in the reference implementation's order. They read the image as edited up to that point, so heal spots are denoised as they show.
- Safelight applies its RAW baseline tone before the decode phase. RAW Denoise undoes it, denoises, and applies it again, because the thresholds are calibrated on linear sensor values.
- Safelight brightens Fujifilm's DR modes at decode. RAW Denoise scales the thresholds to match, so a threshold means the same on any camera.
- The reference implementation clamps negative values to 0 before the square root. RAW Denoise keeps their sign instead: after the colour conversion, a negative channel is a colour outside the working primaries, not noise.
- At fit, Develop draws at a capped size, so the steps there are scaled to cover the same part of the photo. Zoomed in on Safelight 3.2.9 with render resolution on **Dynamic** (the default), the view settles on the photo's own pixels a moment after you stop, with the reference implementation's steps exactly, as a full-size export uses them.

## Accuracy

On four RAWs (Sony NEX-3N at ISO 3200, Nikon D3100 at ISO 1800, Fujifilm X-T10 at ISO 1600, Canon 5D Mark III at ISO 25600), compared with the reference implementation at the same settings:

- They match on every camera, ISO 25600 included: the same smoothing at the same threshold, within a few percent of the noise left in flat areas, and largely the same pixels removed.
- Both darken very slightly, by about the same amount.

## Develop

```bash
npm install
npm run check      # typecheck, build, unit tests
npm run test:gpu   # the stages on Safelight's real renderer
```

`test:gpu` needs a Safelight checkout beside this repository's parent folder, or `SAFELIGHT_CORE` pointing at one.

The tests compare the model against a line-by-line transcription of the reference C implementation (`test/dt-reference.ts`): the thresholds exactly, and the denoise of every sensel to within float precision, borders included. The GPU suite runs every pass on a real GLSL ES 3.00 driver and checks the rendered result against the model.

## Languages

From 1.3.0, on Safelight 3.2.11 or newer, the panel follows Safelight's language: English, French, German, Simplified Chinese and Traditional Chinese. The translations are in `locales/`, keyed by the English text. Undo's step names stay in English, because they are saved with the edit.

## Credits

RAW Denoise is a port of darktable's raw denoise module (`src/iop/rawdenoise.c`, `src/common/dwt.c`). The reference implementation above is darktable 5.6.1, which the Accuracy comparison and `test/dt-reference.ts` follow.

## Licence

GPL-3.0-or-later. The algorithm and its constants come from darktable (`src/iop/rawdenoise.c`, `src/common/dwt.c`), © the darktable developers, GPL-3.0-or-later.
