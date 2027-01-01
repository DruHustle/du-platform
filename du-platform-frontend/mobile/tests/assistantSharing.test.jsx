import React from "react";
import { act, create } from "react-test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CareScreen } from "../src/screens/Care";
import { AssistantScreen, ContactScreen, ExternalScreen } from "../src/screens/Help";
import { Action, Screen } from "../src/ui";

const fakes = vi.hoisted(() => ({
  platform: { OS: "ios" }, dismiss: vi.fn(), browser: vi.fn(), navigate: vi.fn(), reply: vi.fn(),
  request: vi.fn(), restore: vi.fn(), save: vi.fn(), remove: vi.fn(),
}));
vi.mock("react-native", () => ({
  Platform: fakes.platform, StyleSheet: { create: value => value }, Linking: {},
  View: "View", Text: "Text", TextInput: "TextInput", Pressable: "Pressable",
  AccessibilityInfo: { isReduceTransparencyEnabled: async () => false, addEventListener: () => ({ remove() {} }) },
  ActivityIndicator: "ActivityIndicator", ScrollView: "ScrollView", Keyboard: { dismiss: fakes.dismiss, metrics: () => undefined, addListener: () => ({ remove() {} }) },
}));
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ bottom: 0 }) }));
vi.mock("expo-web-browser", () => ({ openBrowserAsync: fakes.browser,
  getCustomTabsSupportingBrowsersAsync: async () => ({ browserPackages: ["com.android.chrome"], preferredBrowserPackage: "com.android.chrome" }) }));
vi.mock("expo-crypto", () => ({ randomUUID: () => "report-request" }));
vi.mock("@react-navigation/native", () => ({ useNavigation: () => ({ navigate: fakes.navigate }) }));
vi.mock("../src/api", () => ({ ApiError: class extends Error {}, request: fakes.request, requestOnesaReply: fakes.reply }));
vi.mock("../src/securePayload", () => ({
  readSecurePayload: fakes.restore, saveSecurePayload: fakes.save, deleteSecurePayload: fakes.remove,
}));
vi.mock("../src/session", () => ({ PENDING_CONTACT_KEY: "pending-contact" }));

const styles = node => Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean));

describe.each(["ios", "android"])("Onesa on %s", platform => {
  let screen, initialAct;
  beforeEach(() => {
    vi.resetAllMocks();
    initialAct = globalThis.IS_REACT_ACT_ENVIRONMENT;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    fakes.platform.OS = platform;
    fakes.restore.mockResolvedValue(null);
  });
  afterEach(async () => {
    if (screen) await act(async () => screen.unmount());
    screen = undefined;
    globalThis.IS_REACT_ACT_ENVIRONMENT = initialAct;
  });
  async function render(element) {
    await act(async () => { screen = create(element); });
    const scroll = screen.root.findByType("ScrollView");
    expect(scroll.props.keyboardDismissMode).toBe(platform === "ios" ? "interactive" : "none");
    expect(scroll.props.keyboardShouldPersistTaps).toBe("handled");
  }
  function buttons(title) {
    return screen.root.findAllByType("Pressable").filter(b => b.findByType("Text").props.children === title);
  }
  function field(label) { return screen.root.findByProps({ accessibilityLabel: label }); }
  async function press(title, index = 0) {
    const button = buttons(title)[index];
    expect(button.props.disabled).toBe(false);
    await act(async () => button.props.onPress());
  }
  async function enter(label, value) { await act(async () => field(label).props.onChangeText(value)); }

  it("keeps the support draft and only sends on explicit submission after editing", async () => {
    await render(<ContactScreen route={{}} />);
    await enter("Full name", "Guest");
    await enter("Email address", "guest@example.test");
    await enter("Subject", "Help");
    const draft = "First line\nSecond line";
    expect(buttons("Done editing")).toHaveLength(0);
    await act(async () => field("Message").props.onFocus());
    await enter("Message", draft);
    expect(field("Message").props.multiline).toBe(true);
    if (platform === "ios") {
      const scroll = screen.root.findByType("ScrollView");
      expect(scroll.findAllByType("Pressable")).not.toContain(buttons("Done editing")[0]);
      expect(buttons("Done editing")[0].props.accessibilityRole).toBe("button");
      await press("Done editing");
      expect(fakes.dismiss).toHaveBeenCalledOnce();
    } else {
      expect(buttons("Done editing")).toHaveLength(0);
    }
    await act(async () => field("Message").props.onBlur());
    expect(buttons("Done editing")).toHaveLength(0);
    expect(field("Message").props.value).toBe(draft);
    expect(fakes.request).not.toHaveBeenCalled();
    fakes.request.mockImplementation(async (_, { body }) => ({ received: true, requestId: body.requestId }));
    await press("Send message");
    expect(fakes.request).toHaveBeenCalledTimes(1);
    expect(fakes.request.mock.calls[0][1].body.message).toBe(draft);
  });

  it("checks both residences before offering public Care provider handoffs", async () => {
    await render(<CareScreen />);
    await press("How can I cover funeral costs for a relative in Zimbabwe?");
    const chooseCountry = async (label, country) => {
      await enter(label, country);
      await press(country);
    };
    const applicant = "Where do you live?";
    const covered = "Where does the person you want to cover live?";
    await chooseCountry(applicant, "Germany");
    expect(buttons("Read the cash funeral plan at ZB")).toHaveLength(0);
    await chooseCountry(covered, "Zimbabwe");
    await press("Read the cash funeral plan at ZB");
    await press("Check funeral cash cover at Diaspora Insurance");
    await press("How can I arrange cover to bring a loved one home from abroad?");
    expect(buttons("Check the Global Plan at Doves")).toHaveLength(0);
    await chooseCountry(covered, "Germany");
    fakes.browser.mockRejectedValueOnce(new Error("Browser unavailable"));
    await press("Check the Global Plan at Doves");
    expect(screen.root.findAllByType("Text").some(n => String(n.props.children).includes("select the provider again"))).toBe(true);
    await press("Check the Global Plan at Doves");
    await chooseCountry(applicant, "Zimbabwe");
    expect(buttons("Check the Global Plan at Doves")).toHaveLength(0);
    expect(fakes.browser.mock.calls.map(([url]) => url)).toEqual([
      "https://www.zb.co.zw/diaspora/cash-funeral-plan",
      "https://diasporainsurance.com/zimbabwe/",
      "https://doves.co.zw/global-plan/", "https://doves.co.zw/global-plan/",
    ]);
    expect(fakes.request).not.toHaveBeenCalled();
  });

  it("opens the directory directly from Investment, retries the same URL and preserves the main website action", async () => {
    fakes.browser.mockRejectedValueOnce(new Error("No browser")).mockResolvedValue({type: "opened"});
    await render(<ExternalScreen route={{params: {path: "/investment", title: "Investment"}}} />);
    await press("Search the business directory");
    expect(screen.root.findAllByType("Text").some(t => t.props.children === "Could not open the browser.")).toBe(true);
    await press("Search the business directory");
    await press("Open business guides");
    // Without a named browser, Android would send website links back to this app.
    for (const [, options] of fakes.browser.mock.calls)
      expect(options).toEqual(platform === "android" ? { browserPackage: "com.android.chrome" } : undefined);
    expect(fakes.browser.mock.calls.map(([url]) => url)).toEqual([
      "https://www.diasporaunlocked.com/ntir", "https://www.diasporaunlocked.com/ntir",
      "https://www.diasporaunlocked.com/investment",
    ]);
    const bookmark = "/business-guides/farming?lng=sn#guide";
    await act(async () => screen.update(<ExternalScreen route={{params:{path:bookmark, title:"Business guides"}}} />));
    await press("Open farming and food production guide");
    expect(fakes.browser).toHaveBeenLastCalledWith("https://www.diasporaunlocked.com" + bookmark,
      ...(platform === "android" ? [{ browserPackage: "com.android.chrome" }] : []));
    await act(async () => screen.update(<ExternalScreen route={{params:{path:"/travel/weather", title:"Weather"}}} />));
    expect(buttons("Search the business directory")).toHaveLength(0);
  });

  it("requires explicit permission, preserves drafts and can report only the selected reply", async () => {
    await render(<AssistantScreen />);
    await press("Plan three days in Victoria Falls");
    expect(fakes.navigate).toHaveBeenCalledWith("External", {path: "/travel/planner?example=victoria-falls-3-days", title: "Three days in Victoria Falls"});
    const copy = screen.root.findAllByType("Text").map(t => t.props.children).filter(t => typeof t === "string").join(" ");
    for (const provider of ["Google Gemini", "Groq", "Cerebras"]) expect(copy).toContain(provider);
    await enter("Your message", "private draft");
    expect(buttons("Send message")[0].props.disabled).toBe(true);
    await press("Keep my draft private");
    expect(field("Your message").props.value).toBe("private draft");
    await press("Review chat sharing"); await press("Allow sharing for this chat");
    expect(fakes.reply).not.toHaveBeenCalled();
    fakes.reply.mockResolvedValueOnce("First reply").mockResolvedValueOnce("Reply to report");
    await press("Send message");
    await enter("Your message", "second message"); await press("Send message");
    expect(fakes.reply.mock.calls[1][0]).toHaveLength(3);
    await press("Report this reply", 1);
    expect(fakes.navigate).toHaveBeenCalledWith("Contact", { reportReply: "Reply to report" });
    expect(fakes.request).not.toHaveBeenCalled();

    let resolveOld;
    fakes.reply.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }));
    await enter("Your message", "interrupted draft"); await press("Send message");
    const signal = fakes.reply.mock.calls.at(-1)[1];
    await press("Revoke chat sharing");
    expect(signal.aborted).toBe(true);
    await act(async () => resolveOld("Arrived after revocation"));
    expect(field("Your message").props.value).toBe("interrupted draft");
    expect(buttons("Send message")[0].props.disabled).toBe(true);
    expect(buttons("Report this reply")).toHaveLength(2);
  });

  it("opens the pages linked in a reply by tap and by accessibility action", async () => {
    await render(<AssistantScreen />);
    await press("Allow sharing for this chat");
    fakes.reply.mockResolvedValueOnce("See the [Care page](/care), [Places to stay](/travel/stays) or [Business guides](/business-guides). Not [this](https://example.org/care).");
    await enter("Your message", "Where can I read more?");
    await press("Send message");
    const reply = screen.root.findAllByType("Text").find(node => node.props.accessibilityActions);
    const labels = ["Care page", "Places to stay", "Business guides"];
    const links = reply.findAllByProps({ accessibilityRole: "link" });
    expect(links.map(link => link.props.children)).toEqual(labels);
    expect(reply.props.accessibilityActions.map(action => action.label)).toEqual(labels);
    expect(reply.children.filter(part => typeof part === "string").join("")).toContain("Not [this](https://example.org/care).");
    const opened = [
      ["Care", undefined], ["Main", { screen: "Travel", params: { section: "stays" } }],
      ["External", { path: "/business-guides", title: "Business guides" }],
    ];
    for (const link of links) await act(async () => link.props.onPress());
    expect(fakes.navigate.mock.calls).toEqual(opened);
    fakes.navigate.mockClear();
    for (const { name: actionName } of reply.props.accessibilityActions)
      await act(async () => reply.props.onAccessibilityAction({ nativeEvent: { actionName } }));
    expect(fakes.navigate.mock.calls).toEqual(opened);
  });

  it("lets the user select, edit and send a reply report without overwriting pending support", async () => {
    const pending = { name: "Guest", email: "guest@example.test", subject: "Earlier help",
      message: "Keep this pending message", language: "en", module: "general", requestId: "earlier-request" };
    fakes.restore.mockResolvedValueOnce(JSON.stringify(pending));
    fakes.request.mockImplementation(async (_, { body }) => ({ received: true, requestId: body.requestId }));
    await render(<ContactScreen route={{ params: { reportReply: "Reply to report" } }} />);
    expect(field("Message").props.value).toBe(pending.message);
    expect(buttons("Use selected reply in report")[0].props.disabled).toBe(true);
    expect(fakes.request).not.toHaveBeenCalled();
    await press("Retry same message");
    expect(fakes.request.mock.calls[0][1].body).toEqual(pending);
    await enter("Subject", "Other draft");
    expect(buttons("Use selected reply in report")[0].props.disabled).toBe(true);
    await enter("Subject", "");
    await press("Use selected reply in report");
    expect(field("Message").props.value).toBe("Reply to report");
    expect(fakes.request).toHaveBeenCalledTimes(1);
    await enter("Full name", "Guest"); await enter("Email address", "guest@example.test");
    await enter("Message", "Only the detail I choose");
    await press("Send message");
    expect(fakes.request).toHaveBeenLastCalledWith("/notifications/contact", expect.objectContaining({
      body: expect.objectContaining({ subject: "Report an Onesa reply", message: "Only the detail I choose", requestId: "report-request" }),
    }));
  });

  async function readReply(content) {
    await render(<AssistantScreen />);
    await press("Allow sharing for this chat");
    fakes.reply.mockResolvedValueOnce(content);
    await enter("Your message", "Plan my trip");
    await press("Send message");
  }
  /** The words of a text as they appear on the screen, with the texts inside it. */
  const words = node => node.children.map(part => typeof part === "string" ? part : words(part)).join("");
  const texts = () => screen.root.findAllByType("Text");
  const text = content => texts().find(node => words(node) === content);

  it("shows a reply in blocks and reports it as it was written", async () => {
    const reply = "Here is your plan.\n\n## Trip\n### **Day 3**\n**Morning:** Visit the market.\n\n- Take cash\n  - Small notes\n---\n3. Book a taxi";
    await readReply(reply);
    const seen = texts().map(words);
    expect(seen.filter(line => /#|\*|---/.test(line))).toEqual([]);

    expect(styles(text("Here is your plan."))).toMatchObject({ fontFamily: "Inter-Regular", fontSize: 16, lineHeight: 25 });
    for (const [title, fontSize] of [["Trip", 19], ["Day 3", 17]]) {
      expect(text(title).props.accessibilityRole).toBe("header");
      expect(styles(text(title))).toMatchObject({ fontFamily: "Montserrat-Bold", fontSize });
      expect(text(title).findAllByType("Text")).toHaveLength(1);
    }
    expect(text("Morning: Visit the market.").props.accessibilityRole).toBeUndefined();
    expect(styles(text("Morning:"))).toEqual({ fontFamily: "Inter-SemiBold" });

    // The mark stands beside the words, and a screen reader hears a number but no dot.
    const [bullet, nested, number] = ["Take cash", "Small notes", "Book a taxi"].map(text);
    const row = line => screen.root.findAllByType("View").filter(node => node.findAllByType("Text").includes(line)).at(-1);
    for (const [line, mark, label] of [[bullet, "•", undefined], [nested, "•", undefined], [number, "3.", "3. Book a taxi"]]) {
      const [before] = row(line).findAllByType("Text");
      expect(words(before)).toBe(mark);
      expect(before.props).toMatchObject({ accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no" });
      expect(line.props.accessibilityLabel).toBe(label);
      expect(styles(line).flex).toBe(1);
      expect(styles(row(line)).flexDirection).toBe("row");
    }
    expect(styles(row(nested)).paddingLeft).toBeGreaterThan(styles(row(bullet)).paddingLeft);
    for (const node of texts()) {
      expect(node.props.allowFontScaling).toBeUndefined();
      expect(styles(node).fontWeight).toBeUndefined();
    }

    await press("Report this reply");
    expect(fakes.navigate).toHaveBeenCalledWith("Contact", { reportReply: reply });
  });

  it("keeps a plain reply in one text with the usual look", async () => {
    await readReply("The market is open.\nBring cash, 5 * 3 * 2 notes.");
    const reply = text("The market is open.\nBring cash, 5 * 3 * 2 notes.");
    expect(styles(reply)).toEqual(styles(texts().find(node => words(node).startsWith("Ask about Diaspora Unlocked"))));
    expect(reply.props).toMatchObject({ accessibilityActions: undefined, accessibilityLabel: undefined, accessibilityRole: undefined });
  });

  it("opens the links of each block by tap and by accessibility action", async () => {
    await readReply("Try **[Mazoe](/shop/product/mazoe)** or [Maheu](/shop/product/maheu).\n\n- See the [catalogue](/shop/products)\n- Not [this](https://example.org/a)");
    const blocks = texts().filter(node => node.props.accessibilityActions);
    expect(blocks.map(words)).toEqual(["Try Mazoe or Maheu.", "See the catalogue"]);
    expect(blocks.map(block => block.props.accessibilityActions.map(action => action.label))).toEqual([["Mazoe", "Maheu"], ["catalogue"]]);
    expect(text("Not [this](https://example.org/a)")).toBeDefined();
    const opened = [
      ["Product", { slug: "mazoe" }], ["Product", { slug: "maheu" }],
      ["Main", { screen: "Shop", params: expect.any(Object) }],
    ];
    const links = screen.root.findAllByProps({ accessibilityRole: "link" });
    expect(links.map(link => link.props.children)).toEqual(["Mazoe", "Maheu", "catalogue"]);
    for (const link of links) {
      expect(styles(link)).toMatchObject({ textDecorationLine: "underline", fontFamily: "Inter-SemiBold" });
      await act(async () => link.props.onPress());
    }
    expect(fakes.navigate.mock.calls).toEqual(opened);
    fakes.navigate.mockClear();
    for (const block of blocks) for (const { name: actionName } of block.props.accessibilityActions)
      await act(async () => block.props.onAccessibilityAction({ nativeEvent: { actionName } }));
    expect(fakes.navigate.mock.calls).toEqual(opened);
  });

  it("offers the Privacy Policy next to the sharing choice and opens it in the browser", async () => {
    await render(<AssistantScreen />);
    for (const next of ["Allow sharing for this chat", "Revoke chat sharing", "Review chat sharing"]) {
      expect(buttons("Read the Privacy Policy")).toHaveLength(1);
      await press(next);
    }
    await press("Read the Privacy Policy");
    const params = { path: "/privacy-policy", title: "Privacy Policy" };
    expect(fakes.navigate).toHaveBeenCalledExactlyOnceWith("External", params);
    await act(async () => screen.unmount());
    for (const [route, button] of [[params, "Open the Privacy Policy"],
      [{ path: "/terms-of-service", title: "Terms of Service" }, "Open the Terms of Service"]]) {
      await render(<ExternalScreen route={{ params: route }} />);
      const copy = texts().map(words).join(" ");
      expect(copy).toContain("You do not need to sign in.");
      expect(copy).not.toContain("You may need to sign in");
      await press(button);
      expect(fakes.browser.mock.lastCall[0]).toBe("https://www.diasporaunlocked.com" + route.path);
      await act(async () => screen.unmount());
    }
    screen = undefined;
  });

  it("gives the name of a button all the free width, with and without an icon", async () => {
    await render(<Screen>
      <Action title="Allow sharing for this chat" onPress={() => {}} />
      <Action title="Contact us" icon="mail" onPress={() => {}} />
    </Screen>);
    const [plain, pair] = screen.root.findAllByType("Pressable");
    expect(styles({ props: { style: plain.props.style({ pressed: false }) } }).alignItems).toBeUndefined();
    expect(styles(plain.findByType("Text")).textAlign).toBe("center");
    const icon = pair.findAllByType("View").find(node => styles(node).alignItems === "flex-end");
    expect(styles(icon).flexGrow).toBe(1);
    expect(styles(pair.findByType("Text"))).toMatchObject({ flexGrow: 1, flexShrink: 1, textAlign: "left" });
  });
});
