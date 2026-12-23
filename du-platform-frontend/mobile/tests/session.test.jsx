import React from "react";
import { act, create } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SessionProvider, useSession } from "../src/session";

const fakes = vi.hoisted(() => ({ foreground: undefined, stored: vi.fn(), request: vi.fn() }));
vi.mock("react-native", () => ({
  AppState: { addEventListener: (_event, listener) => { fakes.foreground = listener; return { remove() {} }; } },
}));
vi.mock("expo-secure-store", () => ({ getItemAsync: fakes.stored, setItemAsync: vi.fn() }));
vi.mock("../src/securePayload", () => ({ deleteSecurePayload: vi.fn() }));
vi.mock("../src/api", async importOriginal => ({ ...await importOriginal(), request: fakes.request }));

const seen = [];
function Probe() {
  seen.push(useSession().loading);
  return null;
}
let view;
let previousAct;
beforeEach(() => {
  previousAct = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.resetAllMocks();
  seen.length = 0;
});
afterEach(async () => {
  await act(async () => view.unmount());
  globalThis.IS_REACT_ACT_ENVIRONMENT = previousAct;
});

async function start() {
  await act(async () => { view = create(<SessionProvider><Probe /></SessionProvider>); });
}
/** Return to the app and hold the secure storage read open, as a device does. */
async function returnToApp() {
  let finish;
  fakes.stored.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  await act(async () => { fakes.foreground("active"); });
  return finish;
}

it("keeps a guest's account form open when the app returns to the front", async () => {
  fakes.stored.mockResolvedValue(null);
  await start();
  expect(seen[0]).toBe(true);
  expect(seen.at(-1)).toBe(false);
  seen.length = 0;
  const finish = await returnToApp();
  expect(fakes.stored).toHaveBeenCalledTimes(2);
  expect(seen).not.toContain(true);
  await act(async () => finish(null));
  expect(seen).not.toContain(true);
});

it("shows loading again while a saved session is retried after a failure", async () => {
  fakes.stored.mockResolvedValue("saved-token");
  fakes.request.mockRejectedValue(new Error("offline"));
  await start();
  expect(seen.at(-1)).toBe(false);
  const finish = await returnToApp();
  expect(seen.at(-1)).toBe(true);
  await act(async () => finish("saved-token"));
  expect(seen.at(-1)).toBe(false);
});
