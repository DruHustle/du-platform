import { describe, expect, it } from "vitest";
import { bubbleIsVisible, restoreBubblePosition } from "./bubblePosition";

const bubble = { width: 180, height: 64 };
const phone = { width: 390, height: 844 };

describe("saved assistant button position", () => {
  it("brings a position from a larger window back into view", () => {
    const restored = restoreBubblePosition({ x: 1200, y: 900 }, bubble, phone)!;
    expect(restored).toEqual({ x: 210, y: 780 });
    expect(bubbleIsVisible(restored, bubble, phone)).toBe(true);
  });
  it("respects a button the visitor tucked behind the edge", () => {
    expect(restoreBubblePosition({ x: -170, y: 300, hidden: true }, bubble, phone)).toEqual({ x: -170, y: 300 });
  });
  it("ignores unreadable positions", () => {
    for (const saved of [null, {}, { x: "1", y: 2 }]) expect(restoreBubblePosition(saved, bubble, phone)).toBeNull();
  });
});
