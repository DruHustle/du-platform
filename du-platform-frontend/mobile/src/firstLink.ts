import { Linking } from "react-native";

// Navigation starts listening for links only once the fonts are ready. Keep a link that is opened before that.
let early: string | null = null;
let taken = false;
Linking.addEventListener("url", ({ url }) => { if (!taken) early = url; });

/**
 * The link that opened the app. Android asks again when it rebuilds the screen, for example after a change of text size,
 * and must not get an old link then. Gives up after 150 ms, as React Navigation does, so that a stuck call cannot leave the app blank.
 */
export async function firstLink() {
  const opened = await Promise.race([Linking.getInitialURL(), new Promise<null>(done => setTimeout(() => done(null), 150))]);
  const link = early ?? opened;
  early = null;
  taken = true;
  return link;
}
