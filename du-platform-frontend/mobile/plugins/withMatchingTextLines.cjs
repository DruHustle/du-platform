const { AndroidConfig, withAndroidStyles } = require("expo/config-plugins");

// From Android 15 on, text views break lines where the drawn letters end. React Native measures
// letter advances instead, which can be a pixel less. A text then got one line more than its box
// has room for, and its last words were hidden. React Native 0.88 turns this off by itself.
module.exports = function withMatchingTextLines(config) {
  return withAndroidStyles(config, next => {
    next.modResults = AndroidConfig.Styles.assignStylesValue(next.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: "android:useBoundsForWidth",
      value: "false",
      targetApi: "35",
    });
    return next;
  });
};
