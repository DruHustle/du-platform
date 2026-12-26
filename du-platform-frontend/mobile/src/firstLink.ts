import { Linking } from "react-native";

/** How long the app may stay empty while the phone looks up the link that opened it. A busy iPhone can need seconds. */
const LONGEST_WAIT_MS = 5000;

/** A link that navigation could not open yet: it drops the links it is given before it shows a page. */
let kept: string | null = null;
let ready = false;
let follower: ((url: string) => void) | null = null;

function openKept() {
  if (!kept || !ready || !follower) return;
  const url = kept;
  kept = null;
  follower(url);
}
function arrived(url: string) {
  kept = url;
  openKept();
}
Linking.addEventListener("url", ({ url }) => arrived(url));

/**
 * The link that opened the app. An answer after the longest wait is opened when it comes.
 * Android asks again when it rebuilds the screen, for example after a change of text size. It then gets the link that
 * started the screen again, but none that was opened since.
 */
export async function firstLink() {
  ready = false;
  let late = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const answer = Linking.getInitialURL().then(url => {
    if (late && url) arrived(url);
    return url;
  }).catch(() => null);
  const limit = new Promise<null>(done => {
    timer = setTimeout(() => { late = true; done(null); }, LONGEST_WAIT_MS);
  });
  const opened = await Promise.race([answer, limit]);
  clearTimeout(timer);
  const link = kept ?? opened;
  kept = null;
  return link;
}

/** For navigation's `subscribe`: receives the links that are opened while the app is running. */
export function followLinks(open: (url: string) => void) {
  follower = open;
  openKept();
  // Android can prepare the new screen before it removes the old one.
  return () => { if (follower === open) follower = null; };
}

/** For navigation's `onReady`: the first page is there. */
export function linksReady() {
  ready = true;
  openKept();
}
