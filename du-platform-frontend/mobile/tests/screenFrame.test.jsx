import { createRequire } from "node:module";
import React, { createContext, useContext } from "react";
import { act, create } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BottomTabBarHeightContext } from "@react-navigation/bottom-tabs";
import { HeaderHeightContext } from "@react-navigation/elements";

const fakes = vi.hoisted(() => ({ platform: { OS: "ios" } }));
vi.mock("react-native", () => ({ Platform: fakes.platform, View: "View", Image: "Image", StyleSheet: { create: x => x, absoluteFill: {} } }));
vi.mock("@react-navigation/elements", () => ({ HeaderHeightContext: createContext(undefined) }));
vi.mock("@react-navigation/bottom-tabs", () => ({ BottomTabBarHeightContext: createContext(undefined) }));

const pictures = createRequire(import.meta.url).extensions;
let previousAct, previousPicture;
beforeEach(() => {
  previousAct = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  previousPicture = pictures[".webp"];
  pictures[".webp"] = (module, file) => { module.exports = file; };
  vi.resetModules();
});
afterEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = previousAct;
  if (previousPicture) pictures[".webp"] = previousPicture; else delete pictures[".webp"];
});

it.each([
  ["ios", { top: 112, bottom: 83 }],
  ["android", { top: 0, bottom: 0 }],
])("tells an %s page how much of it the glass bars cover", async (platform, expected) => {
  fakes.platform.OS = platform;
  const { ScreenFrame } = await import("../src/ScreenFrame");
  const { BarInsets } = await import("../src/bars");
  let bars, view;
  const Page = () => { bars = useContext(BarInsets); return null; };
  await act(async () => {
    view = create(<HeaderHeightContext.Provider value={112}><BottomTabBarHeightContext.Provider value={83}>
      <ScreenFrame><Page/></ScreenFrame>
    </BottomTabBarHeightContext.Provider></HeaderHeightContext.Provider>);
  });
  expect(bars).toEqual(expected);
  await act(async () => view.unmount());
});
