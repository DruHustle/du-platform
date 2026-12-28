import type { NetInfoConfiguration } from "@react-native-community/netinfo";

/**
 * How an iPhone finds out whether it is online. Without these settings it asks a Google address about once a minute.
 * Android has a check of its own and does not send this request.
 */
export const connectionCheck: Partial<NetInfoConfiguration> = {
  // A small file that the website serves by itself, so the check never reaches the API server.
  reachabilityUrl: "https://www.diasporaunlocked.com/robots.txt",
  reachabilityMethod: "HEAD",
  // Any answer over https proves that the phone is online, even an error page.
  reachabilityTest: async () => true,
};
