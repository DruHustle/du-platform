import countryCodes from "../care/countries.json";
import { isTravelNationality } from "@/domain/travel";

/** Country choices accepted by the stay search, named in the visitor's language. */
export function travelNationalities(language: string) {
  const names = new Intl.DisplayNames([language, "en"], { type: "region" });
  return countryCodes
    .filter(isTravelNationality)
    .map(code => ({ code, name: names.of(code) || code }))
    .sort((a, b) => a.name.localeCompare(b.name, language));
}
