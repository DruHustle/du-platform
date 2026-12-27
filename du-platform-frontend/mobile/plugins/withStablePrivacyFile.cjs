const fs = require("node:fs");
const path = require("node:path");
const { withFinalizedMod } = require("expo/config-plugins");

// Expo gives the privacy file new random IDs in the Xcode project on every clean prebuild,
// producing meaningless native-project drift. It also indents the file with spaces, while
// CocoaPods rewrites it with tabs. Write it the CocoaPods way so that pod install leaves it alone.
module.exports = function withStablePrivacyFile(config) {
  return withFinalizedMod(config, ["ios", async next => {
    const { platformProjectRoot, projectName } = next.modRequest;
    const project = path.join(platformProjectRoot, `${projectName}.xcodeproj`, "project.pbxproj");
    const contents = fs.readFileSync(project, "utf8");
    const entries = [...contents.matchAll(/([A-F0-9]{24}) \/\* PrivacyInfo\.xcprivacy in Resources \*\/ = \{isa = PBXBuildFile; fileRef = ([A-F0-9]{24}) /g)];
    if (entries.length !== 1) throw new Error("Cannot identify the privacy file in the Xcode project.");
    const [, resource, reference] = entries[0];
    const stable = ["D1A570A00000000000000002", "D1A570A00000000000000003"];
    if (stable.some(id => contents.includes(id))) throw new Error("Stable iOS privacy file ID is already in use.");
    fs.writeFileSync(project, contents.replaceAll(resource, stable[0]).replaceAll(reference, stable[1]));

    const file = path.join(platformProjectRoot, projectName, "PrivacyInfo.xcprivacy");
    const lines = fs.readFileSync(file, "utf8").trimEnd().split("\n");
    fs.writeFileSync(file, lines.map(line => line.replace(/^(?: {2})+/, spaces => "\t".repeat(spaces.length / 2 - 1))).join("\n") + "\n");
    return next;
  }]);
};
