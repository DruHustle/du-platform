import { expect, it } from "vitest";
import { localizedApiError } from "./localizedApiError";

const t = (key: string) => key;
const failure = (status: number, code?: string) => ({
  response: { status, data: { error: { code, message: "English server text" } } },
});

it("translates known account errors and never shows server text", () => {
  expect(localizedApiError(failure(409, "AUTH_EMAIL_EXISTS"), t, "fallback")).toBe("auth.email_exists");
  expect(localizedApiError(failure(429), t, "fallback")).toBe("auth.rate_limited");
  expect(localizedApiError(failure(401, "AUTH_INVALID_CREDENTIALS"), t, "fallback")).toBe("fallback");
  expect(localizedApiError(new Error("offline"), t, "fallback")).toBe("fallback");
});
