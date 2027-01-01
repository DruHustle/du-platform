import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aiSharingSignal,
  allowAiSharing,
  isAiSharingAllowed,
  withdrawAiSharing,
  type AiSharingKind,
} from "./aiSharing";

const kinds: AiSharingKind[] = ["planner", "voice"];
const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => void values.set(key, value),
  removeItem: (key: string) => void values.delete(key),
};
const blocked = () => {
  throw new Error("SecurityError");
};

beforeEach(() => {
  values.clear();
  vi.stubGlobal("window", { sessionStorage: storage });
  kinds.forEach(withdrawAiSharing);
});
afterEach(() => vi.unstubAllGlobals());

describe("permission to share with the AI companies", () => {
  it("allows nothing by default and asks for each kind separately", () => {
    expect(kinds.map(isAiSharingAllowed)).toEqual([false, false]);
    allowAiSharing("planner");
    expect(kinds.map(isAiSharingAllowed)).toEqual([true, false]);
    withdrawAiSharing("planner");
    expect(kinds.map(isAiSharingAllowed)).toEqual([false, false]);
    expect(values.size).toBe(0);
  });

  it("lasts for the browser tab and never reads another stored value as a yes", () => {
    allowAiSharing("planner");
    const [[key, stored]] = [...values];
    for (const value of ["", "true", "denied", `"${stored}"`, "{"]) {
      values.set(key, value);
      expect(isAiSharingAllowed("planner")).toBe(false);
    }
    values.set(key, stored);
    expect(isAiSharingAllowed("planner")).toBe(true);
    // A new tab starts with its own, empty storage.
    vi.stubGlobal("window", {
      sessionStorage: { ...storage, getItem: () => null },
    });
    expect(isAiSharingAllowed("planner")).toBe(false);
  });

  it("keeps the choice in memory when the browser blocks storage", () => {
    vi.stubGlobal("window", {
      get sessionStorage() {
        return blocked();
      },
    });
    expect(isAiSharingAllowed("voice")).toBe(false);
    allowAiSharing("voice");
    expect(kinds.map(isAiSharingAllowed)).toEqual([false, true]);
    withdrawAiSharing("voice");
    expect(isAiSharingAllowed("voice")).toBe(false);
  });

  it("obeys a withdrawal even when the stored yes cannot be removed", () => {
    allowAiSharing("planner");
    vi.stubGlobal("window", {
      sessionStorage: { ...storage, removeItem: blocked },
    });
    withdrawAiSharing("planner");
    expect(isAiSharingAllowed("planner")).toBe(false);
    allowAiSharing("planner");
    expect(isAiSharingAllowed("planner")).toBe(true);
  });
});

describe("sending with permission", () => {
  it("refuses to send without permission", () => {
    allowAiSharing("planner");
    expect(() => aiSharingSignal("voice")).toThrow("has not allowed sharing");
  });

  it("cancels only the withdrawn kind, and later requests start afresh", () => {
    allowAiSharing("voice");
    allowAiSharing("planner");
    const voice = aiSharingSignal("voice");
    const planner = aiSharingSignal("planner");
    withdrawAiSharing("planner");
    expect(planner.aborted).toBe(true);
    expect(voice.aborted).toBe(false);
    allowAiSharing("planner");
    expect(aiSharingSignal("planner").aborted).toBe(false);
  });

  it("ends with the caller's own signal as well as with a withdrawal", () => {
    allowAiSharing("voice");
    const first = new AbortController();
    const second = new AbortController();
    const cancelled = aiSharingSignal("voice", first.signal);
    const withdrawn = aiSharingSignal("voice", second.signal);
    first.abort();
    expect([cancelled.aborted, withdrawn.aborted]).toEqual([true, false]);
    expect(aiSharingSignal("voice", first.signal).aborted).toBe(true);
    withdrawAiSharing("voice");
    expect(withdrawn.aborted).toBe(true);
    expect(second.signal.aborted).toBe(false);
  });
});
