import { Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";

const SITE = "https://www.diasporaunlocked.com";

/** Open a website page in a browser. On Android this app is itself a verified
 * handler for website links, so without a named browser the page would open in
 * the app again. */
export async function openSite(path: string) {
  let browserPackage: string | undefined;
  if (Platform.OS === "android") {
    const browsers = await WebBrowser.getCustomTabsSupportingBrowsersAsync().catch(() => null);
    browserPackage = browsers?.preferredBrowserPackage || browsers?.defaultBrowserPackage ||
      browsers?.browserPackages[0] || undefined;
  }
  if (browserPackage) await WebBrowser.openBrowserAsync(SITE + path, { browserPackage });
  else await WebBrowser.openBrowserAsync(SITE + path);
}
