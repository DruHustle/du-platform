import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const all = (text: string, pattern: RegExp) => Array.from(text.matchAll(pattern), match => match[1]);

const { expo } = JSON.parse(read("app.json"));

// The stores read the native files, while a regenerated project reads app.json.
describe("release version", () => {
  it("is the same in every file that carries it", () => {
    const lock = JSON.parse(read("package-lock.json"));
    const project = read("ios/DiasporaUnlocked.xcodeproj/project.pbxproj");
    const versions = [
      JSON.parse(read("package.json")).version,
      lock.version,
      lock.packages[""].version,
      ...all(read("android/app/build.gradle"), /versionName "([^"]+)"/g),
      ...all(read("ios/DiasporaUnlocked/Info.plist"), /<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)</g),
      ...all(project, /MARKETING_VERSION = ([^;]+);/g),
    ];
    expect(versions).toEqual(Array(7).fill(expo.version));
  });

  it("uses one build number for Android and iOS", () => {
    const builds = [
      expo.ios.buildNumber,
      ...all(read("android/app/build.gradle"), /versionCode (\d+)/g),
      ...all(read("ios/DiasporaUnlocked/Info.plist"), /<key>CFBundleVersion<\/key>\s*<string>([^<]+)</g),
      ...all(read("ios/DiasporaUnlocked.xcodeproj/project.pbxproj"), /CURRENT_PROJECT_VERSION = ([^;]+);/g),
    ];
    expect(builds).toEqual(Array(5).fill(String(expo.android.versionCode)));
  });
});
