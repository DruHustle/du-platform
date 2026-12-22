const messageKeys: Record<string, string> = {
  AUTH_EMAIL_EXISTS: "auth.email_exists",
  AUTH_ACCOUNT_LOCKED: "auth.account_locked",
  RATE_LIMITED: "auth.rate_limited",
};

/** Visitor-facing API errors in the selected language. Server messages are
 * English only, so an unrecognised error uses the page's own translation. */
export function localizedApiError(
  error: unknown,
  t: (key: string) => string,
  fallback: string
) {
  const response = (error as any)?.response;
  const code = String(response?.data?.error?.code ?? "");
  const key =
    messageKeys[code] ??
    (response?.status === 429 ? messageKeys.RATE_LIMITED : undefined);
  return key ? t(key) : fallback;
}
