import { afterEach, beforeEach, expect, it, vi } from "vitest";

const fakes = vi.hoisted(() => ({ listeners: [] as ((event: { url: string }) => void)[], initial: vi.fn() }));
vi.mock("react-native", () => ({ Linking: {
  addEventListener: (_name: string, listener: (event: { url: string }) => void) => { fakes.listeners.push(listener); },
  getInitialURL: fakes.initial,
} }));

let links: typeof import("../src/firstLink");
const arrives = (url: string) => fakes.listeners[0]({ url });
/** What navigation does: ask for the first link, follow later ones, and say when the first page is there. */
async function openApp() {
  const opened: string[] = [];
  const asked = links.firstLink();
  const leave = links.followLinks(url => { opened.push(url); });
  const first = await asked;
  links.linksReady();
  return { first, opened, leave };
}

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  fakes.listeners.length = 0;
  fakes.initial.mockReset().mockResolvedValue(null);
  links = await import("../src/firstLink");
});
afterEach(() => { vi.useRealTimers(); });

it("returns the link that started the app", async () => {
  fakes.initial.mockResolvedValue("diasporaunlocked://care");
  expect(await links.firstLink()).toBe("diasporaunlocked://care");
  expect(vi.getTimerCount()).toBe(0);
});

it("waits for a busy iPhone to say which link started the app", async () => {
  fakes.initial.mockReturnValue(new Promise(done => setTimeout(() => done("diasporaunlocked://shop/product/x"), 3000)));
  const app = openApp();
  await vi.advanceTimersByTimeAsync(3000);
  expect(await app).toMatchObject({ first: "diasporaunlocked://shop/product/x", opened: [] });
});

it("opens the app without a link when the phone does not answer, and the link when it comes", async () => {
  let answer = (_url: string) => {};
  fakes.initial.mockReturnValue(new Promise<string>(done => { answer = done; }));
  const app = openApp();
  await vi.advanceTimersByTimeAsync(5000);
  const { first, opened } = await app;
  expect(first).toBeNull();
  answer("diasporaunlocked://care");
  await vi.advanceTimersByTimeAsync(0);
  expect(opened).toEqual(["diasporaunlocked://care"]);
});

it("keeps a late answer until the first page is there", async () => {
  let answer = (_url: string) => {};
  fakes.initial.mockReturnValue(new Promise<string>(done => { answer = done; }));
  const opened: string[] = [];
  const asked = links.firstLink();
  links.followLinks(url => { opened.push(url); });
  await vi.advanceTimersByTimeAsync(5000);
  expect(await asked).toBeNull();
  answer("diasporaunlocked://care");
  await vi.advanceTimersByTimeAsync(0);
  expect(opened).toEqual([]);
  links.linksReady();
  expect(opened).toEqual(["diasporaunlocked://care"]);
});

it("opens the app when the phone cannot say which link started it", async () => {
  fakes.initial.mockRejectedValue(new Error("no activity"));
  expect(await links.firstLink()).toBeNull();
});

it("keeps a link that is opened while the fonts are still loading", async () => {
  arrives("diasporaunlocked://reset-password");
  expect(await openApp()).toMatchObject({ first: "diasporaunlocked://reset-password", opened: [] });
});

it("keeps a link that is opened while the first page is prepared", async () => {
  const opened: string[] = [];
  const asked = links.firstLink();
  links.followLinks(url => { opened.push(url); });
  expect(await asked).toBeNull();
  arrives("diasporaunlocked://care");
  expect(opened).toEqual([]);
  links.linksReady();
  expect(opened).toEqual(["diasporaunlocked://care"]);
});

it("opens a link at once while the app is running", async () => {
  const { opened } = await openApp();
  arrives("diasporaunlocked://shop");
  expect(opened).toEqual(["diasporaunlocked://shop"]);
});

it("does not return an old link when Android rebuilds the screen", async () => {
  arrives("diasporaunlocked://reset-password");
  const before = await openApp();
  arrives("diasporaunlocked://shop");
  fakes.initial.mockResolvedValue("diasporaunlocked://care");
  const after = await openApp();
  expect(after.first).toBe("diasporaunlocked://care");
  before.leave();
  arrives("diasporaunlocked://cart");
  expect(before.opened).toEqual(["diasporaunlocked://shop"]);
  expect(after.opened).toEqual(["diasporaunlocked://cart"]);
});

it("keeps a link that is opened while Android rebuilds the screen", async () => {
  const before = await openApp();
  before.leave();
  arrives("diasporaunlocked://shop");
  expect(await openApp()).toMatchObject({ first: "diasporaunlocked://shop", opened: [] });
  expect(before.opened).toEqual([]);
});
