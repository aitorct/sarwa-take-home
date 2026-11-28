// @ts-check
// Marks the Android app profileable from the shell, so Argent's native profiler and Perfetto can
// record call stacks from a release build, as plan 006, Decision 1, requires. Debug builds are
// debuggable, which already allows it, so the tag only changes what release builds expose: the
// shell, not other apps, may profile them.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/**
 * Adds `<profileable android:shell="true"/>` to the manifest's application, once.
 * @param {AndroidConfig.Manifest.AndroidManifest} manifest
 */
function addProfileable(manifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  const entries = /** @type {{ $: Record<string, string> }[] | undefined} */ (
    /** @type {Record<string, unknown>} */ (application).profileable
  );
  const rest = (entries ?? []).filter((entry) => entry.$?.['android:shell'] === undefined);
  /** @type {Record<string, unknown>} */ (application).profileable = [
    ...rest,
    { $: { 'android:shell': 'true' } },
  ];
  return manifest;
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withProfileable = (config) =>
  withAndroidManifest(config, (mod) => {
    mod.modResults = addProfileable(mod.modResults);
    return mod;
  });

module.exports = withProfileable;
module.exports.addProfileable = addProfileable;
