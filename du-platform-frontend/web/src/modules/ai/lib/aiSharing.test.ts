import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aiSharingSignal,
  allowAiSharing,
  isAiSharingAllowed,
  withdrawAiSharing,
  type AiSharingKind,
} from "./aiSharing";

const kinds: AiSharingKind[] = ["chat", "planner", "voice"];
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
    expect(kinds.map(isAiSharingAllowed)).toEqual([false, false, false]);
    allowAiSharing("planner");
    expect(kinds.map(isAiSharingAllowed)).toEqual([false, true, false]);
    withdrawAiSharing("planner");
    expect(kinds.map(isAiSharingAllowed)).toEqual([false, false, false]);
    expect(values.size).toBe(0);
  });

  it("lasts for the browser tab and never reads another stored value as a yes", () => {
    allowAiSharing("chat");
    const [[key, stored]] = [...values];
    for (const value of ["", "true", "denied", `"${stored}"`, "{"]) {
      values.set(key, value);
      expect(isAiSharingAllowed("chat")).toBe(false);
    }
    values.set(key, stored);
    expect(isAiSharingAllowed("chat")).toBe(true);
    // A new tab starts with its own, empty storage.
    vi.stubGlobal("window", {
      sessionStorage: { ...storage, getItem: () => null },
    });
    expect(isAiSharingAllowed("chat")).toBe(false);
  });

  it("keeps the choice in memory when the browser blocks storage", () => {
    vi.stubGlobal("window", {
      get sessionStorage() {
        return blocked();
      },
    });
    expect(isAiSharingAllowed("voice")).toBe(false);
    allowAiSharing("voice");
    expect(kinds.map(isAiSharingAllowed)).toEqual([false, false, true]);
    withdrawAiSharing("voice");
    expect(isAiSharingAllowed("voice")).toBe(false);
  });

  it("obeys a withdrawal even when the stored yes cannot be removed", () => {
    allowAiSharing("chat");
    vi.stubGlobal("window", {
      sessionStorage: { ...storage, removeItem: blocked },
    });
    withdrawAiSharing("chat");
    expect(isAiSharingAllowed("chat")).toBe(false);
    allowAiSharing("chat");
    expect(isAiSharingAllowed("chat")).toBe(true);
  });
});

describe("sending with permission", () => {
  it("refuses to send without permission", () => {
    allowAiSharing("chat");
    expect(() => aiSharingSignal("voice")).toThrow("has not allowed sharing");
  });

  it("cancels only the withdrawn kind, and later requests start afresh", () => {
    allowAiSharing("chat");
    allowAiSharing("planner");
    const chat = aiSharingSignal("chat");
    const planner = aiSharingSignal("planner");
    withdrawAiSharing("chat");
    expect(chat.aborted).toBe(true);
    expect(planner.aborted).toBe(false);
    allowAiSharing("chat");
    expect(aiSharingSignal("chat").aborted).toBe(false);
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
