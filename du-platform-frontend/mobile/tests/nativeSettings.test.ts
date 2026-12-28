import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const all = (text: string, pattern: RegExp) => Array.from(text.matchAll(pattern), match => match[1]);

// Both stores hold these files against the answers in the store forms.
describe("native settings", () => {
  it("ask Android only for the internet and keep out permissions that libraries add", () => {
    const manifest = read("android/app/src/main/AndroidManifest.xml");
    expect(all(manifest, /<uses-permission android:name="([^"]+)"\/>/g)).toEqual(["android.permission.INTERNET"]);
    expect(all(manifest, /<uses-permission android:name="android\.permission\.(\w+)" tools:node="remove"\/>/g)).toEqual([
      "READ_EXTERNAL_STORAGE", "SYSTEM_ALERT_WINDOW", "USE_BIOMETRIC", "USE_FINGERPRINT", "VIBRATE", "WRITE_EXTERNAL_STORAGE",
    ]);
    expect(all(manifest, /<(uses-permission)/g)).toHaveLength(7);
  });

  it("let R8 shrink, optimize and rename the Android release code", () => {
    const settings = read("android/gradle.properties").split("\n");
    expect(settings).toContain("android.enableMinifyInReleaseBuilds=true");
    expect(settings).toContain("android.enableShrinkResourcesInReleaseBuilds=true");
    expect(settings).not.toContain("android.enableR8.fullMode=false");
    expect(read("android/app/build.gradle")).toContain('getDefaultProguardFile("proguard-android-optimize.txt")');
    expect(read("android/app/proguard-rules.pro")).not.toMatch(/^-dont(optimize|obfuscate|shrink)/m);
  });

  it("let Android draw the same lines of text that React Native measures", () => {
    const theme = read("android/app/src/main/res/values/styles.xml").match(/<style name="AppTheme"[\s\S]*?<\/style>/)?.[0];
    expect(theme).toContain('<item name="android:useBoundsForWidth" tools:targetApi="35">false</item>');
  });

  it("tell Apple which personal data the app collects and that it tracks nobody", () => {
    const privacy = read("ios/DiasporaUnlocked/PrivacyInfo.xcprivacy");
    expect(all(privacy, /<key>NSPrivacyCollectedDataType<\/key>\s*<string>NSPrivacyCollectedDataType(\w+)</g)).toEqual([
      "Name", "EmailAddress", "UserID", "PhysicalAddress", "PurchaseHistory", "SearchHistory",
      "OtherDataTypes", "CustomerSupport", "OtherUserContent", "DeviceID",
    ]);
    expect(all(privacy, /<key>NSPrivacyCollectedDataTypeLinked<\/key>\s*<(\w+)\/>/g)).toEqual(Array(10).fill("true"));
    expect(all(privacy, /<key>NSPrivacy(?:CollectedDataType)?Tracking<\/key>\s*<(\w+)\/>/g)).toEqual(Array(11).fill("false"));
    expect(privacy).toMatch(/<key>NSPrivacyTrackingDomains<\/key>\s*<array\/>/);
  });
});
