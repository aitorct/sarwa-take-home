// @ts-check
// Gives the app's Android theme a window background in each theme's `bg`, as plan 009, Decision 11,
// asks. The splash screen plugin colors only its own theme, so between the splash screen and the
// first render Android would otherwise show its default gray window.
const {
  AndroidConfig,
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
} = require('expo/config-plugins');

const COLOR = 'window_background';

/**
 * Sets the window background color in a colors file.
 * @param {AndroidConfig.Resources.ResourceXML} colors
 * @param {string} value
 */
function setWindowColor(colors, value) {
  return AndroidConfig.Colors.assignColorValue(colors, { name: COLOR, value });
}

/**
 * Points the app theme's window background at that color.
 * @param {AndroidConfig.Resources.ResourceXML} styles
 */
function setWindowBackground(styles) {
  return AndroidConfig.Styles.assignStylesValue(styles, {
    add: true,
    parent: AndroidConfig.Styles.getAppThemeGroup(),
    name: 'android:windowBackground',
    value: `@color/${COLOR}`,
  });
}

/** @type {import('expo/config-plugins').ConfigPlugin<{ light: string; dark: string }>} */
const withWindowBackground = (config, { light, dark }) => {
  config = withAndroidColors(config, (mod) => {
    mod.modResults = setWindowColor(mod.modResults, light);
    return mod;
  });
  config = withAndroidColorsNight(config, (mod) => {
    mod.modResults = setWindowColor(mod.modResults, dark);
    return mod;
  });
  return withAndroidStyles(config, (mod) => {
    mod.modResults = setWindowBackground(mod.modResults);
    return mod;
  });
};

module.exports = withWindowBackground;
module.exports.setWindowColor = setWindowColor;
module.exports.setWindowBackground = setWindowBackground;
