import defaults from "@react-native-community/netinfo/lib/commonjs/internal/defaultConfiguration";
import InternetReachability from "@react-native-community/netinfo/lib/commonjs/internal/internetReachability";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { connectionCheck } from "../src/connectionCheck";

// The library's own check, with the settings merged the way NetInfo.configure merges them.
const send = vi.fn(), changed = vi.fn();
let check;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", send);
  vi.resetAllMocks();
  check = new InternetReachability({ ...defaults, ...connectionCheck }, changed);
});
afterEach(() => {
  check.tearDown();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const iphone = { type: "wifi", isConnected: true, details: null };

it("asks only for a small file on this product's website, no more than once a minute while online", async () => {
  send.mockResolvedValue({ status: 200 });
  check.update(iphone);
  await vi.advanceTimersByTimeAsync(59_000);
  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith("https://www.diasporaunlocked.com/robots.txt", expect.objectContaining({ method: "HEAD" }));
  await vi.advanceTimersByTimeAsync(2_000);
  expect(send).toHaveBeenCalledTimes(2);
  expect(check.currentState()).toBe(true);
});

it.each([204, 301, 403, 404, 429, 500, 503])("counts an answer with status %i as online", async status => {
  send.mockResolvedValue({ status });
  check.update(iphone);
  await vi.advanceTimersByTimeAsync(0);
  expect(check.currentState()).toBe(true);
  expect(changed).not.toHaveBeenCalledWith(false);
});

it("reports a phone without a connection as offline and notices when it is back", async () => {
  send.mockRejectedValueOnce(new TypeError("Network request failed")).mockResolvedValue({ status: 200 });
  check.update(iphone);
  await vi.advanceTimersByTimeAsync(0);
  expect(check.currentState()).toBe(false);
  await vi.advanceTimersByTimeAsync(5_000);
  expect(check.currentState()).toBe(true);
});

it("leaves the answer to Android's own check there", async () => {
  check.update({ type: "wifi", isConnected: true, isInternetReachable: true, details: null });
  expect(check.currentState()).toBe(true);
  check.update({ type: "wifi", isConnected: true, isInternetReachable: false, details: null });
  expect(check.currentState()).toBe(false);
  await vi.advanceTimersByTimeAsync(120_000);
  expect(send).not.toHaveBeenCalled();
});
