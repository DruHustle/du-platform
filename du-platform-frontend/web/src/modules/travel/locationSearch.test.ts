import { describe, expect, it } from "vitest";
import { matchingLocations } from "./locationSearch";
import { travelNationalities } from "./nationalities";

const travelLocations = [
  { id: "FRA", name: "Frankfurt", country: "DE" },
  { id: "MUC", name: "Munich", country: "DE" },
  { id: "HRE", name: "Harare", country: "ZW" },
  { id: "VFA", name: "Victoria Falls", country: "ZW" },
  { id: "CPT", name: "Cape Town", country: "ZA" },
];
const names = (language: string) => (code: string) =>
  new Intl.DisplayNames([language], { type: "region" }).of(code);
const ids = (query: string, language = "en") =>
  matchingLocations(query, [...travelLocations], names(language)).map(l => l.id);

describe("airport and city lookup", () => {
  it("finds the airport for its code, city or country in the visitor's language", () => {
    expect(ids("hre")[0]).toBe("HRE");
    expect(ids("Kapstadt", "de")).toEqual(["CPT"]);
    expect(ids("munchen", "de")).toEqual(["MUC"]);
    expect(ids("Simbabwe", "de")).toContain("VFA");
  });
  it("lists every location for an empty query and none for an unknown place", () => {
    expect(ids(" ")).toHaveLength(travelLocations.length);
    expect(ids("atlantis")).toEqual([]);
  });
  it("offers guest nationalities by translated country name", () => {
    expect(travelNationalities("de")).toContainEqual({ code: "ZW", name: "Simbabwe" });
    expect(travelNationalities("en").every(({ code }) => /^[A-Z]{2}$/.test(code))).toBe(true);
  });
});
