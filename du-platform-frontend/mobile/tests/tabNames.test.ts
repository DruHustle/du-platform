import { describe, expect, it, vi } from "vitest";

const system = vi.hoisted(() => ({ OS: "android" }));
vi.mock("react-native", () => ({ Platform: system, StyleSheet: { create: (styles: unknown) => styles } }));
vi.mock("@react-navigation/native", () => ({ DarkTheme: { colors: {} } }));
vi.mock("@react-navigation/elements", () => ({}));
vi.mock("react-native-safe-area-context", () => ({}));
vi.mock("../src/Glass", () => ({}));
vi.mock("../src/MenuButton", () => ({}));
vi.mock("../src/ScreenFrame", () => ({ barsFloat: false }));
vi.mock("../src/icons", () => ({}));
import { tabNameSize } from "../src/navigationTheme";

/** "Account" is the longest name. In Inter SemiBold it is 4.16 times as wide as its text size. */
const longest = (size: number) => size * 4.16;

describe("tab names", () => {
  it("grow with the phone's text size on Android and never pass the edge of their tab", () => {
    system.OS = "android";
    expect(tabNameSize(411, 1)).toBe(12);
    expect(tabNameSize(411, 1.3)).toBeGreaterThan(15);
    for (const width of [280, 320, 360, 411, 600, 960])
      for (const scale of [0.85, 1, 1.3, 1.6, 2]) expect(longest(tabNameSize(width, scale))).toBeLessThan(width / 5 - 10);
  });

  it("keep their size on iPhone, which enlarges a tab when it is held", () => {
    system.OS = "ios";
    expect(tabNameSize(320, 3)).toBe(12);
  });
});
