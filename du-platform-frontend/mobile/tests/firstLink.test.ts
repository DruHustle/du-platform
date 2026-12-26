import { afterEach, beforeEach, expect, it, vi } from "vitest";

const fakes = vi.hoisted(() => ({ listeners: [] as ((event: { url: string }) => void)[], initial: vi.fn() }));
vi.mock("react-native", () => ({ Linking: {
  addEventListener: (_name: string, listener: (event: { url: string }) => void) => { fakes.listeners.push(listener); },
  getInitialURL: fakes.initial,
} }));

let firstLink: () => Promise<string | null>;
beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  fakes.listeners.length = 0;
  fakes.initial.mockReset().mockResolvedValue(null);
  ({ firstLink } = await import("../src/firstLink"));
});
afterEach(() => { vi.useRealTimers(); });

it("returns the link that started the app", async () => {
  fakes.initial.mockResolvedValue("diasporaunlocked://care");
  expect(await firstLink()).toBe("diasporaunlocked://care");
});

it("keeps a link that is opened while the fonts are still loading", async () => {
  fakes.listeners[0]({ url: "diasporaunlocked://reset-password" });
  expect(await firstLink()).toBe("diasporaunlocked://reset-password");
});

it("does not return an old link when Android rebuilds the screen", async () => {
  fakes.listeners[0]({ url: "diasporaunlocked://reset-password" });
  await firstLink();
  fakes.listeners[0]({ url: "diasporaunlocked://shop" });
  fakes.initial.mockResolvedValue("diasporaunlocked://care");
  expect(await firstLink()).toBe("diasporaunlocked://care");
});

it("opens the app without a link when the phone does not answer", async () => {
  fakes.initial.mockReturnValue(new Promise(() => {}));
  const link = firstLink();
  await vi.advanceTimersByTimeAsync(150);
  expect(await link).toBeNull();
});
