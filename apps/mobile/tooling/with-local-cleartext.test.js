// Checks the config plugin that gives Android its network security config: release builds allow
// cleartext only to local hosts, and both debug build types allow it everywhere.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const withLocalCleartext = require('../plugins/with-local-cleartext');

function manifest() {
  return { manifest: { application: [{ $: { 'android:name': '.MainApplication' } }] } };
}

async function runPlugin(options) {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cleartext-'));
  const platformProjectRoot = path.join(projectRoot, 'android');
  const config = withLocalCleartext({ name: 'Markets', slug: 'markets' }, options);
  const modRequest = { projectRoot, platformProjectRoot, platform: 'android', introspect: false };
  const manifestResult = await config.mods.android.manifest({
    ...config,
    modRequest: { ...modRequest, modName: 'manifest' },
    modResults: manifest(),
  });
  await config.mods.android.dangerous({
    ...config,
    modRequest: { ...modRequest, modName: 'dangerous' },
    modResults: {},
  });
  const read = (sourceSet) =>
    fs.readFileSync(
      path.join(
        platformProjectRoot,
        'app',
        'src',
        sourceSet,
        'res',
        'xml',
        'network_security_config.xml',
      ),
      'utf8',
    );
  return { application: manifestResult.modResults.manifest.application[0], read, projectRoot };
}

describe('with-local-cleartext', () => {
  it('points the main application at the network security config', async () => {
    const { application, projectRoot } = await runPlugin();
    expect(application.$['android:networkSecurityConfig']).toBe('@xml/network_security_config');
    fs.rmSync(projectRoot, { recursive: true, force: true });
  });

  it('allows cleartext in release builds only to the local hosts', async () => {
    const { read, projectRoot } = await runPlugin();
    const release = read('main');
    expect(release).toContain('<base-config cleartextTrafficPermitted="false" />');
    expect(release).toContain('<domain-config cleartextTrafficPermitted="true">');
    for (const host of ['localhost', '127.0.0.1', '10.0.2.2']) {
      expect(release).toContain(`<domain includeSubdomains="false">${host}</domain>`);
    }
    expect(release.match(/<domain /g)).toHaveLength(3);
    fs.rmSync(projectRoot, { recursive: true, force: true });
  });

  it('adds the override host', async () => {
    const { read, projectRoot } = await runPlugin({ apiUrl: 'http://192.168.1.20:4000' });
    const release = read('main');
    expect(release).toContain('<domain includeSubdomains="false">192.168.1.20</domain>');
    expect(release.match(/<domain /g)).toHaveLength(4);
    fs.rmSync(projectRoot, { recursive: true, force: true });
  });

  it('lists a local host the override names only once', async () => {
    const { read, projectRoot } = await runPlugin({ apiUrl: 'http://localhost:4001' });
    expect(read('main').match(/<domain /g)).toHaveLength(3);
    fs.rmSync(projectRoot, { recursive: true, force: true });
  });

  it.each([
    ['an http URL', 'http://192.168.1.20:4000', '192.168.1.20'],
    ['an https URL', ' https://markets.local ', 'markets.local'],
    ['an IPv6 address, without its brackets', 'http://[fd00::1]:4000', 'fd00::1'],
    ['a local host already allowed', 'http://localhost:4001', 'localhost'],
    ['a URL the app ignores', 'ws://192.168.1.20:4000', undefined],
    ['text that isn’t a URL', 'markets', undefined],
    ['nothing', undefined, undefined],
  ])('reads the override’s host from %s', (_name, url, host) => {
    expect(withLocalCleartext.hostOfApiUrl(url)).toBe(host);
  });

  it('keeps cleartext everywhere in debug and debugOptimized builds', async () => {
    const { read, projectRoot } = await runPlugin();
    for (const sourceSet of ['debug', 'debugOptimized']) {
      const debug = read(sourceSet);
      expect(debug).toContain('<base-config cleartextTrafficPermitted="true" />');
      expect(debug).not.toContain('domain-config');
    }
    fs.rmSync(projectRoot, { recursive: true, force: true });
  });
});
