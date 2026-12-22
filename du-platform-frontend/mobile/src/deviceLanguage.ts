// Emails and requests use the same languages as the website.
export function deviceLanguage(locale = deviceLocale()): "en" | "de" | "sn" | "nd" {
  const base = locale.toLowerCase().split(/[-_]/, 1)[0];
  return base === "de" || base === "sn" || base === "nd" ? base : "en";
}

function deviceLocale() {
  try { return Intl.DateTimeFormat().resolvedOptions().locale || "en"; } catch { return "en"; }
}
