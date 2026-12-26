import { describe, expect, it } from "vitest";
import { onesaProductLinks } from "../src/onesaProductLinks";

describe("Onesa reply links", () => {
  it("keeps text, prices and newlines around native products and website availability forms", () => {
    const content = "- [Mazoe](/shop/product/mazoe) · EUR 12.00\n[Request an update](/shop/product/mazoe#interest) — One-time email.";
    expect(onesaProductLinks(content)).toEqual([
      { text: "- " }, { text: "Mazoe", destination: { screen: "Product", params: { slug: "mazoe" } } },
      { text: " · EUR 12.00\n" }, { text: "Request an update", destination: { screen: "External", params: { path: "/shop/product/mazoe#interest", title: "Request an update" } } },
      { text: " — One-time email." },
    ]);
  });
  it("opens the prior product-link format and Onesa’s catalogue fallback", () => {
    const parts = onesaProductLinks("[Café](/shop/products?product=caf%C3%A9) or [Catalogue](/shop/products)");
    expect(parts[0].destination).toEqual({ screen: "Product", params: { slug: "café" } });
    expect(parts[2].destination?.screen).toBe("Shop");
  });
  it.each([
    ["/care", { screen: "Care" }],
    ["/travel", { screen: "Travel", params: { section: undefined } }],
    ["/travel/flights", { screen: "Travel", params: { section: "flights" } }],
    ["/travel/stays", { screen: "Travel", params: { section: "stays" } }],
    ["/travel#victoria-falls", "Destination guide"],
    ["/travel/explore#before-you-travel", "Explore Southern Africa"],
    ["/travel/car-hire", "Car hire"],
    ["/travel/my-trips", "My trips"],
    ["/travel/weather", "Weather forecasts"],
    ["/travel/planner", "Onesa trip planner"],
    ["/travel/augmented-experience", "Augmented reality tour"],
    ["/travel/virtual-experience", "Virtual experience"],
    ["/shop/order-status", "Order status"],
    ["/business-guides", "Business guides"],
    ["/business-guides#farming", "Farming and food production guide"],
    ["/investment", "Business guides"],
    ["/investment/opportunities", "Project profiles"],
    ["/ntir", "Business directory"],
    ["/onesa", "Onesa tools"],
  ])("opens the published page %s", (path, expected) => {
    const destination = typeof expected === "string"
      ? { screen: "External", params: { path, title: expected } } : expected;
    expect(onesaProductLinks(`Read the [page](${path}).`)).toEqual([
      { text: "Read the " }, { text: "page", destination }, { text: "." },
    ]);
  });
  it.each([
    "Plain text\nwith a new line", "[Outside](https://example.org/shop/product/a)",
    "[Unlisted page](/admin)", "[Wrong anchor](/shop/product/a#other)", "[Malformed](/shop/product/%XX)",
    "[Incomplete](/shop/product/a", "[ ](/shop/product/a)", "[Bad](/shop/product/%2F#interest)",
    "![Image](/shop/product/a)", "\\[Escaped](/shop/product/a)", "`[Code](/shop/product/a)`",
    "[Unknown](/shop/interest?token=example)", "[Link](//example.org/shop/product/a)",
    "[Outside](https://example.org/care)", "[Lookalike](/care.example.org)", "[Longer](/careers)", "[Up](/care/../admin)",
    "[Encoded](/care%2F..%2Fadmin)", "[Backslash](/\\example.org/care)", "[Query](/travel/flights?from=FRA)",
    "[Inherited](/constructor)", "[Bad anchor](/care#<b>)", "[Reset](/reset-password)", "`[Code](/care)`",
  ])("keeps unsupported input unchanged and inert", content => {
    expect(onesaProductLinks(content)).toEqual([{ text: content }]);
  });
});
