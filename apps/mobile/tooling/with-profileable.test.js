// Checks the config plugin that lets the shell profile Android builds, release ones included.
const { addProfileable } = require('../plugins/with-profileable');

function manifest(application = {}) {
  return {
    manifest: {
      $: {},
      application: [{ $: { 'android:name': '.MainApplication' }, ...application }],
    },
  };
}

describe('with-profileable', () => {
  it('adds a shell-profileable tag to the application', () => {
    const result = addProfileable(manifest());
    expect(result.manifest.application[0].profileable).toEqual([
      { $: { 'android:shell': 'true' } },
    ]);
  });

  it('adds it once when the plugin runs again', () => {
    const result = addProfileable(addProfileable(manifest()));
    expect(result.manifest.application[0].profileable).toHaveLength(1);
  });

  it('replaces an existing shell setting', () => {
    const result = addProfileable(manifest({ profileable: [{ $: { 'android:shell': 'false' } }] }));
    expect(result.manifest.application[0].profileable).toEqual([
      { $: { 'android:shell': 'true' } },
    ]);
  });
});
