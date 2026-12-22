import { expect, it } from "vitest";
import { formatShopMoney } from "./formatShopMoney";

it("writes amounts the way the visitor's language does", () => {
  expect(formatShopMoney(123456, "EUR", "de").replace(/\s/g, " ")).toBe("1.234,56 €");
  for (const language of ["en", "sn", "nd"])
    expect(formatShopMoney(123456, "USD", language)).toBe("$1,234.56");
});
