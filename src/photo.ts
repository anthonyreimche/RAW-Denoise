// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// What the extension needs to know about the open photo: whether it is a RAW,
// how Safelight decoded it (its camera's sensor layout and the decode's gain).

import { decodeGain, sensorOf, type Capture } from "./model";
import { isRawMime } from "./params";
import type { CatalogPhoto, SafelightAPI } from "./safelight";

export interface PhotoKind {
  isRaw: boolean;
  capture: Capture;
}

export function kindOf(photo: Pick<CatalogPhoto, "mimeType" | "exif"> | undefined): PhotoKind {
  return {
    isRaw: isRawMime(photo?.mimeType),
    capture: {
      sensor: sensorOf(photo?.exif?.cameraMake, photo?.exif?.cameraModel),
      gain: decodeGain(photo?.exif?.rawExposureBias),
    },
  };
}

export function photoById(api: SafelightAPI, photoId: string | null): CatalogPhoto | undefined {
  return photoId ? api.stores.useCatalogStore.getState().photos.find((p) => p.id === photoId) : undefined;
}

/** The open photo's kind, re-rendering when the photo or its record changes. */
export function usePhotoKind(api: SafelightAPI): PhotoKind {
  const photoId = api.stores.useDevelopStore((s) => s.photoId);
  const photo = api.stores.useCatalogStore((s) => (photoId ? s.photos.find((p) => p.id === photoId) : undefined));
  return kindOf(photo);
}
