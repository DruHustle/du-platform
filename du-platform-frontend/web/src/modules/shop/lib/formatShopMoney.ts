import i18n from "i18next";

export function formatShopMoney(
  cents: number,
  currency = "EUR",
  language = i18n.resolvedLanguage
) {
  if (!Number.isFinite(cents))
    return i18n.t("shop.price_unavailable", {
      defaultValue: "Price unavailable",
    });
  // Only German writes amounts differently from the site's other languages.
  return new Intl.NumberFormat(language === "de" ? "de-DE" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}
