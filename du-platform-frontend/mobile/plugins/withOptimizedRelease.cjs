const { withAppBuildGradle } = require("expo/config-plugins");

// The Expo template's default rules contain -dontoptimize, so R8 would shrink and
// rename the release code but never optimize it.
module.exports = function withOptimizedRelease(config) {
  return withAppBuildGradle(config, next => {
    const rules = 'getDefaultProguardFile("proguard-android.txt")';
    if (next.modResults.contents.split(rules).length !== 2) {
      throw new Error("Cannot locate the template's default R8 rules.");
    }
    next.modResults.contents = next.modResults.contents.replace(rules, 'getDefaultProguardFile("proguard-android-optimize.txt")');
    return next;
  });
};
