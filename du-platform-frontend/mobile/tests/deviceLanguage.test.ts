import { expect, it } from "vitest";
import { deviceLanguage } from "../src/deviceLanguage";

it.each([["de-AT", "de"], ["sn_ZW", "sn"], ["nd", "nd"], ["en-GB", "en"], ["fr-FR", "en"], ["", "en"]])(
  "uses a supported email language for %s", (locale, language) => {
    expect(deviceLanguage(locale)).toBe(language);
  });
