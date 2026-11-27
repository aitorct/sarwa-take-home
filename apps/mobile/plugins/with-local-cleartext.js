// @ts-check
// Android's network security config, as plan 005, Decision 8, decides. Release builds allow
// cleartext only to the local hosts the mock server runs on, as plan 000, section 7.9, requires.
// Debug builds keep allowing all cleartext, as Expo's debug manifests do, so the development
// client still reaches Metro on the Mac's network address. Android ignores usesCleartextTraffic
// once a network security config is set, so each build type gets its own file.
const fs = require('node:fs');
const path = require('node:path');

const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

/** The hosts the app reaches the mock server on, from plan 004's probe. */
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '10.0.2.2'];

const RESOURCE = 'network_security_config';
// React Native 0.88 adds the debugOptimized build type, initialized from debug.
const DEBUG_SOURCE_SETS = ['debug', 'debugOptimized'];

const HEADER =
  '<?xml version="1.0" encoding="utf-8"?>\n<!-- Written by plugins/with-local-cleartext.js. -->\n';

/**
 * EXPO_PUBLIC_API_URL's host, when the app would use the URL: an http or https URL, as
 * core/config accepts. An IPv6 address loses its brackets, which Android's <domain> doesn't take.
 * @param {string | undefined} url
 * @returns {string | undefined}
 */
function hostOfApiUrl(url) {
  const trimmed = url?.trim();
  if (!trimmed || !/^https?:\/\/[^/?#\s]+/.test(trimmed)) return undefined;
  try {
    return new URL(trimmed).hostname.replace(/^\[(.*)\]$/, '$1') || undefined;
  } catch {
    return undefined;
  }
}

/**
 * The release config: cleartext to the local hosts, and to any extra host such as
 * EXPO_PUBLIC_API_URL's, and nothing else.
 * @param {string[]} [extraHosts]
 */
function releaseConfig(extraHosts = []) {
  const hosts = [...new Set([...LOCAL_HOSTS, ...extraHosts])];
  const domains = hosts
    .map((host) => `    <domain includeSubdomains="false">${host}</domain>\n`)
    .join('');
  return (
    `${HEADER}<network-security-config>\n` +
    `  <base-config cleartextTrafficPermitted="false" />\n` +
    `  <domain-config cleartextTrafficPermitted="true">\n${domains}  </domain-config>\n` +
    `</network-security-config>\n`
  );
}

/** The debug config: cleartext everywhere, as debug builds already allow. */
function debugConfig() {
  return (
    `${HEADER}<network-security-config>\n` +
    `  <base-config cleartextTrafficPermitted="true" />\n` +
    `</network-security-config>\n`
  );
}

/**
 * @param {string} file
 * @param {string} contents
 */
function write(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
}

/** @type {import('expo/config-plugins').ConfigPlugin<{ apiUrl?: string } | undefined>} */
function withLocalCleartext(config, options) {
  const apiHost = hostOfApiUrl(options?.apiUrl);
  const extraHosts = apiHost ? [apiHost] : [];
  config = withAndroidManifest(config, (manifest) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest.modResults);
    application.$['android:networkSecurityConfig'] = `@xml/${RESOURCE}`;
    return manifest;
  });
  return withDangerousMod(config, [
    'android',
    (dangerous) => {
      const sources = path.join(dangerous.modRequest.platformProjectRoot, 'app', 'src');
      write(path.join(sources, 'main', 'res', 'xml', `${RESOURCE}.xml`), releaseConfig(extraHosts));
      for (const sourceSet of DEBUG_SOURCE_SETS) {
        write(path.join(sources, sourceSet, 'res', 'xml', `${RESOURCE}.xml`), debugConfig());
      }
      return dangerous;
    },
  ]);
}

module.exports = withLocalCleartext;
module.exports.hostOfApiUrl = hostOfApiUrl;
module.exports.releaseConfig = releaseConfig;
module.exports.debugConfig = debugConfig;
module.exports.LOCAL_HOSTS = LOCAL_HOSTS;
