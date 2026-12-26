import { Linking } from "react-native";

// Navigation starts listening for links only once the fonts are ready. Keep a link that is opened before that.
let early: string | null = null;
Linking.addEventListener("url", ({ url }) => { early = url; });

/** The link that opened the app. Gives up after 150 ms, as React Navigation does, so that a stuck call cannot leave the app blank. */
export async function firstLink() {
  const opened = await Promise.race([Linking.getInitialURL(), new Promise<null>(done => setTimeout(() => done(null), 150))]);
  return early ?? opened;
}
