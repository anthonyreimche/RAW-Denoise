// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
//
// A port of darktable's raw denoise (src/iop/rawdenoise.c and src/common/dwt.c,
// © the darktable developers, GPL-3.0-or-later): wavelet noise reduction in
// square-root space on each colour channel of a RAW photo as it is decoded,
// with a noise threshold and per-channel curves over five detail levels.

import { disposeController, initController, resetAll } from "./controller";
import { RAW_ONLY, RawDenoisePanel } from "./Panel";
import { EXTENSION_ID, KEY } from "./params";
import { usePhotoKind } from "./photo";
import { initRuntime } from "./rt";
import type { SafelightAPI } from "./safelight";

export const PANEL_ID = `${EXTENSION_ID}.panel`;

export function activate(host: SafelightAPI): void {
  initRuntime(host);
  initController(host);
  host.registerPanel({
    id: PANEL_ID,
    title: "RAW Denoise",
    component: RawDenoisePanel,
    defaultDock: { module: "develop", direction: "right", order: 6, width: 268 },
    modules: ["develop"],
    onReset: resetAll,
    switch: {
      param: KEY.on,
      useDisabled: () => {
        const t = host.i18n.useT();
        return usePhotoKind(host).isRaw ? undefined : t(RAW_ONLY);
      },
    },
  });
}

/** The host sweeps the panel after every deactivate; the controller drops its
 *  stages and its listener itself. */
export function deactivate(): void {
  disposeController();
}
