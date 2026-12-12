// RAW Denoise in the interface's language (Safelight 3.2.11, #326). Its text is
// keyed by the English: the panel and its switch's RAW-only tooltip read it
// through api.i18n, and what it registers (the panel's title) Safelight
// translates under the same key. Every locale file translates every key the
// extension shows; Undo's step names stay English, because they are saved with
// the edit.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { activate, deactivate } from "../src/index";
import { RawDenoisePanel } from "../src/Panel";
import { KEY } from "../src/params";
import { React } from "../src/rt";
import { fakeApi, type FakePhoto, type Rig } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(() => {
  cleanup();
  deactivate();
});

/** The panel's switch tooltip, read as core's header does: inside a render. */
function switchReason(rig: Rig): string | undefined {
  let seen: string | undefined;
  const Probe = () => {
    seen = rig.panels[0].switch?.useDisabled?.();
    return null;
  };
  render(<Probe />);
  return seen;
}

/** Every key RAW Denoise shows: what it registers, and what its panel and
 *  switch ask for on a RAW (every curve tab) and on a rendered file. */
function shownKeys(): Set<string> {
  const keys = new Set<string>([manifest.name]);
  for (const photo of [undefined, { mimeType: "image/jpeg" } satisfies FakePhoto]) {
    const rig = fakeApi({ [KEY.on]: 1 }, photo);
    activate(rig.api);
    for (const p of rig.panels) keys.add(p.title);
    switchReason(rig);
    render(<RawDenoisePanel />);
    if (!photo) for (const tab of screen.getAllByRole("tab")) fireEvent.click(tab);
    for (const k of rig.asked) keys.add(k);
    cleanup();
    deactivate();
  }
  return keys;
}

describe("RAW Denoise in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the graph, its tabs and the threshold in the language in use, and keeps Undo's step names in English", () => {
    const fr = locale("fr");
    const rig = fakeApi({ [KEY.on]: 1 }, undefined, { language: "fr", messages: fr });
    activate(rig.api);
    const { container } = render(<RawDenoisePanel />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([fr.All, "R", "G", "B"]);
    expect(rig.bandEditor()?.label).toBe(fr["Noise curve, all channels"]);
    expect(rig.bandEditor()?.labels).toEqual({ left: fr.coarse, right: fr.fine, top: fr.smooth, bottom: fr.noisy });
    const threshold = rig.sliders(container)[0];
    expect(threshold.label).toBe(fr["Noise threshold"]);
    threshold.onCommit?.();
    expect(rig.commits).toEqual(["RAW denoise threshold"]);
    fireEvent.click(screen.getAllByRole("tab")[2]);
    expect(rig.bandEditor()?.label).toBe("Courbe de bruit, G");
  });

  it("says why the switch is off on a rendered file in the language in use", () => {
    const de = locale("de");
    const rig = fakeApi({}, { mimeType: "image/jpeg" }, { language: "de", messages: de });
    activate(rig.api);
    expect(switchReason(rig)).toBe(de["RAW denoise works on RAW photos only."]);
  });
});
