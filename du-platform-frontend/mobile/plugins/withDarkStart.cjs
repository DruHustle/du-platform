const { withMainApplication } = require("expo/config-plugins");

// The app is always dark. Android picks the colour of the system buttons before any app code runs, so without
// this a phone in light mode shows a white strip with dark buttons under the tab bar.
module.exports = function withDarkStart(config) {
  return withMainApplication(config, next => {
    const start = "    super.onCreate()\n";
    if (next.modResults.contents.split(start).length !== 2) {
      throw new Error("Cannot locate the start of the template's MainApplication.");
    }
    next.modResults.contents = next.modResults.contents.replace(start, start
      + "    androidx.appcompat.app.AppCompatDelegate.setDefaultNightMode(androidx.appcompat.app.AppCompatDelegate.MODE_NIGHT_YES)\n");
    return next;
  });
};
