// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// Registers the stages and keeps each photo's mirrors in step with its edit
// and its camera: the panel writes both together, but a bag can arrive with
// only some of them (a partial paste, a hand-edited sidecar) or with another
// camera's sensor step or decode gain (settings pasted from a Fujifilm X-Trans
// photo onto a Nikon one), and the GPU reads the mirrors. The decode gain is
// learned at a RAW's first decode, which can land after the photo opens, so a
// change to the open photo's record repairs too.

import { STAGE_IDS, rederivePatch, resetPatch } from "./params";
import { kindOf, photoById } from "./photo";
import type { CatalogPhoto, DevelopState, SafelightAPI } from "./safelight";
import { allStages } from "./stage";

let api: SafelightAPI | null = null;
let unsubscribers: (() => void)[] = [];

function repair(): void {
  if (!api) return;
  const state = api.stores.useDevelopStore.getState();
  const patch = rederivePatch(state.paramBag, kindOf(photoById(api, state.photoId)).capture);
  if (patch) state.setDynParams(patch);
}

export function initController(host: SafelightAPI): void {
  api = host;
  for (const stage of allStages()) host.registerProcessingStage(stage);
  const develop = host.stores.useDevelopStore;
  const openPhoto = (photos: CatalogPhoto[]) => {
    const id = develop.getState().photoId;
    return id ? photos.find((p) => p.id === id) : undefined;
  };
  unsubscribers = [
    develop.subscribe((state: DevelopState, prev: DevelopState) => {
      if (state.paramBag !== prev.paramBag || state.photoId !== prev.photoId) repair();
    }),
    host.stores.useCatalogStore.subscribe((state, prev) => {
      if (state.photos !== prev.photos && openPhoto(state.photos) !== openPhoto(prev.photos)) repair();
    }),
  ];
  repair();
}

export function disposeController(): void {
  for (const off of unsubscribers) off();
  unsubscribers = [];
  if (api) for (const id of STAGE_IDS) api.unregisterProcessingStage(id);
  api = null;
}

/** The panel's Reset: darktable's defaults (off), as one undo step. */
export function resetAll(): void {
  if (!api) return;
  const dev = api.stores.useDevelopStore.getState();
  dev.setDynParams(resetPatch());
  void dev.commitEdit("RAW denoise reset", { detail: "All settings" });
}
