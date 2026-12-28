import React from "react";
import { act, create } from "react-test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MenuButton } from "../src/MenuButton";
import { railPosition, railWidth } from "../src/railLayout";
import { SlidePanel } from "../src/SlidePanel";
import { SwipeRail } from "../src/SwipeRail";
import { BarInsets } from "../src/bars";
import { Screen } from "../src/ui";

const fakes = vi.hoisted(() => ({
  platform: { OS: "ios" }, navigate: vi.fn(), scrollTo: vi.fn(), announce: vi.fn(), slides: [], reduced: false,
}));
vi.mock("react-native", async () => {
  const React = await import("react");
  class Value {
    constructor(value) { this.value = value; }
    setValue(value) { this.value = value; }
    interpolate() { return this; }
  }
  return {
    Platform: fakes.platform, StyleSheet: { create: styles => styles, absoluteFill: {} },
    View: "View", Text: "Text", Pressable: "Pressable", Image: "Image", Modal: "Modal",
    ScrollView: class extends React.Component {
      scrollTo(target) { fakes.scrollTo(target); }
      render() { return React.createElement("ScrollView", this.props); }
    },
    Easing: { out: x => x, in: x => x, cubic: x => x }, PanResponder: { create: handlers => ({ panHandlers: { handlers } }) },
    useWindowDimensions: () => ({ width: 400, height: 800 }),
    AccessibilityInfo: {
      isReduceMotionEnabled: async () => fakes.reduced, isReduceTransparencyEnabled: async () => false,
      addEventListener: () => ({ remove() {} }), announceForAccessibility: fakes.announce,
    },
    Animated: {
      Value, View: "AnimatedView", spring: () => ({ start() {} }),
      timing: (value, options) => {
        const slide = { ...options, stopped: false, finish() { value.setValue(options.toValue); this.done({ finished: true }); } };
        fakes.slides.push(slide);
        return { start(done) { slide.done = done; }, stop() { slide.stopped = true; } };
      },
    },
  };
});
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ bottom: 34 }) }));
vi.mock("@react-navigation/native", () => ({ useNavigation: () => ({ navigate: fakes.navigate }) }));

let view, previousAct;
beforeEach(() => {
  previousAct = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.clearAllMocks();
  fakes.slides.length = 0;
  fakes.reduced = false;
});
afterEach(async () => {
  if (view) await act(async () => view.unmount());
  view = undefined;
  globalThis.IS_REACT_ACT_ENVIRONMENT = previousAct;
});
const render = async element => act(async () => { if (view) view.update(element); else view = create(element); });
const button = name => view.root.findAllByType("Pressable").find(node => node.props.accessibilityLabel === name);
const press = async name => act(async () => button(name).props.onPress());
const finishSlide = async () => act(async () => fakes.slides.at(-1).finish());

describe("slide-up panel", () => {
  it("draws nothing while closed and stays until it has slid away", async () => {
    const close = vi.fn(), closed = vi.fn();
    const panel = open => <SlidePanel open={open} title="Filters" closeLabel="Close filters" onClose={close} onClosed={closed}>choices</SlidePanel>;
    await render(panel(false));
    expect(view.toJSON()).toBeNull();
    await render(panel(true));
    expect(fakes.slides.at(-1)).toMatchObject({ toValue: 1, duration: 260 });
    expect(view.root.findByType("Modal").props.transparent).toBe(true);
    await press("Close filters");
    expect(close).toHaveBeenCalledOnce();
    await render(panel(false));
    expect(view.root.findAllByType("Modal")).toHaveLength(1);
    expect(closed).not.toHaveBeenCalled();
    await finishSlide();
    expect(closed).toHaveBeenCalledOnce();
    expect(view.toJSON()).toBeNull();
  });

  it("closes with the Android back button, the VoiceOver escape gesture, a tap outside and a downward drag", async () => {
    const close = vi.fn();
    await render(<SlidePanel open title="Filters" closeLabel="Close filters" onClose={close}/>);
    const modal = view.root.findByType("Modal");
    modal.props.onRequestClose();
    modal.findAllByType("View").find(node => node.props.onAccessibilityEscape).props.onAccessibilityEscape();
    view.root.findAllByType("Pressable").find(node => node.props.accessible === false).props.onPress();
    const { handlers } = view.root.findAllByType("View").find(node => node.props.handlers).props;
    expect(handlers.onStartShouldSetPanResponder()).toBe(true);
    handlers.onPanResponderRelease({}, { dy: 20, vy: 0.1 });
    expect(close).toHaveBeenCalledTimes(3);
    handlers.onPanResponderRelease({}, { dy: 140, vy: 0.1 });
    expect(close).toHaveBeenCalledTimes(4);
  });

  it("stays when it is opened again while it slides away", async () => {
    const closed = vi.fn();
    const panel = open => <SlidePanel open={open} title="Filters" closeLabel="Close filters" onClose={() => {}} onClosed={closed}>choices</SlidePanel>;
    await render(panel(true));
    await render(panel(false));
    const leaving = fakes.slides.at(-1);
    await render(panel(true));
    expect(leaving.stopped).toBe(true);
    await act(async () => leaving.done({ finished: false }));
    expect(closed).not.toHaveBeenCalled();
    expect(view.root.findAllByType("Modal")).toHaveLength(1);
    expect(fakes.slides.at(-1)).toMatchObject({ toValue: 1 });
  });

  it("appears at once when the phone asks for less movement", async () => {
    fakes.reduced = true;
    await render(<SlidePanel open title="Filters" closeLabel="Close filters" onClose={() => {}}/>);
    expect(fakes.slides.at(-1)).toMatchObject({ toValue: 1, duration: 0 });
  });
});

describe("menu", () => {
  it.each([
    ["Search", ["Search", undefined]], ["Care", ["Care", undefined]], ["Basket", ["Cart", undefined]],
    ["Contact and help", ["Contact", undefined]],
    ["Business guides", ["External", { path: "/business-guides", title: "Business guides" }]],
    ["Privacy Policy", ["External", { path: "/privacy-policy", title: "Privacy Policy" }]],
  ])("opens %s after the panel has closed", async (name, destination) => {
    await render(<MenuButton/>);
    expect(button(name)).toBeUndefined();
    await press("Open menu");
    await press(name);
    expect(fakes.navigate).not.toHaveBeenCalled();
    await finishSlide();
    expect(fakes.navigate).toHaveBeenCalledExactlyOnceWith(...destination);
  });

  it("forgets the last choice, so closing it later goes nowhere", async () => {
    await render(<MenuButton/>);
    await press("Open menu");
    await press("Care");
    await finishSlide();
    await press("Open menu");
    await press("Close menu");
    await finishSlide();
    expect(fakes.navigate).toHaveBeenCalledOnce();
  });

  it("stays on the same page when it is only closed", async () => {
    await render(<MenuButton/>);
    await press("Open menu");
    await press("Close menu");
    await finishSlide();
    expect(fakes.navigate).not.toHaveBeenCalled();
  });
});

describe("swipe row", () => {
  const rail = <SwipeRail label="More to explore"><card/><card/><card/></SwipeRail>;
  const layout = async width => act(async () => view.root.findAllByType("View")[0].props.onLayout({ nativeEvent: { layout: { width } } }));
  const scroll = async (x, content = 3 * 319 + 64) => act(async () => view.root.findByType("ScrollView").props.onScroll({
    nativeEvent: { contentOffset: { x }, contentSize: { width: content }, layoutMeasurement: { width: 402 } } }));
  const count = () => view.root.findAllByType("Text").find(node => node.props.accessibilityLabel).props.accessibilityLabel;

  it("moves one card at a time and says where it is", async () => {
    await render(rail);
    await layout(370);
    expect(railWidth(370)).toBe(311);
    expect(button("Previous: More to explore").props.disabled).toBe(true);
    await press("Next: More to explore");
    expect(fakes.scrollTo).toHaveBeenLastCalledWith({ x: 327, animated: true });
    expect(fakes.announce).toHaveBeenCalledWith("Item 2 of 3");
    await scroll(327);
    expect(count()).toBe("Item 2 of 3");
    await scroll(619);
    expect(count()).toBe("Item 3 of 3");
    expect(button("Next: More to explore").props.disabled).toBe(true);
    await press("Previous: More to explore");
    expect(fakes.scrollTo).toHaveBeenLastCalledWith({ x: 327, animated: true });
  });

  it("jumps without movement when the phone asks for less of it", async () => {
    fakes.reduced = true;
    await render(rail);
    await layout(370);
    await press("Next: More to explore");
    expect(fakes.scrollTo).toHaveBeenLastCalledWith({ x: 327, animated: false });
  });

  it("hides the arrows when every card fits", async () => {
    await render(<SwipeRail label="More to explore"><card/></SwipeRail>);
    await layout(370);
    expect(button("Next: More to explore")).toBeUndefined();
  });

  it("keeps the counter inside the row", () => {
    expect(railPosition(-40, 327, 3, 600)).toBe(0);
    expect(railPosition(160, 327, 3, 600)).toBe(0);
    expect(railPosition(170, 327, 3, 600)).toBe(1);
    expect(railPosition(5000, 327, 3, 0)).toBe(2);
    expect(railPosition(0, 0, 3, 0)).toBe(0);
  });

  it("reaches the last card on a wide screen, where the row stops before that card is at the edge", () => {
    expect(railPosition(96, 400, 2, 96)).toBe(1);
  });
});

describe("page behind the glass bars", () => {
  const styles = node => Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean));
  const page = props => <BarInsets.Provider value={{ top: 100, bottom: 83 }}><Screen {...props}><content/></Screen></BarInsets.Provider>;
  const content = () => styles(view.root.findByType("content").parent);

  it("starts below the top bar and can scroll its last item above the tab bar", async () => {
    await render(page());
    const scroll = view.root.findByType("ScrollView");
    expect(content().paddingTop).toBeGreaterThan(100);
    expect(scroll.props.contentInset.bottom).toBeCloseTo(83, 0);
    expect(scroll.props.scrollIndicatorInsets).toEqual({ top: 100, bottom: 83 });
  });

  it("never repeats an inset, which iPhone would skip on a reused page", async () => {
    await render(<>{page()}{page()}</>);
    const [first, second] = view.root.findAllByType("ScrollView").map(scroll => scroll.props.contentInset.bottom);
    expect(first).not.toBe(second);
  });

  it("gives a hero the bar height", async () => {
    await render(page({ hero: topBar => <hero topBar={topBar}/> }));
    expect(view.root.findByType("hero").props.topBar).toBe(100);
  });

  it("shows a pinned button under the top bar without moving the page", async () => {
    await render(page());
    const before = content().paddingTop;
    await render(page({ pinned: <pinned/> }));
    expect(styles(view.root.findByType("BlurView"))).toMatchObject({ position: "absolute", top: 0, paddingTop: 108 });
    expect(view.root.findByType("BlurView").findAllByType("pinned")).toHaveLength(1);
    expect(view.root.findByType("ScrollView").findAllByType("pinned")).toHaveLength(0);
    expect(content().paddingTop).toBe(before);
  });
});
