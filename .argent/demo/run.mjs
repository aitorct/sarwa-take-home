// Run each take from its own copy of the flow. Argent runs script steps in a separate process
// without the replay's device argument or custom environment variables.
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [name, device] = process.argv.slice(2);
const match = /^(?:demo-(ios|android)-(english|arabic)|(ios)-english)$/.exec(name ?? '');
const platform = match?.[1] ?? match?.[3];
const devicePattern = platform === 'ios' ? /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i : /^emulator-\d+$/;
if (!platform || !devicePattern.test(device ?? '')) {
  throw new Error('Usage: node .argent/demo/run.mjs <flow name> <simulator UDID or emulator serial>');
}
const demo = import.meta.dirname;
const work = resolve(demo, '../recordings');
mkdirSync(work, { recursive: true });
const take = mkdtempSync(join(work, name + '-'));
const flow = join(take, 'demo', name + '.yaml');
cpSync(join(demo, 'scripts'), join(take, 'demo/scripts'), { recursive: true });
cpSync(resolve(demo, '../e2e/scripts'), join(take, 'e2e/scripts'), { recursive: true });
copyFileSync(join(demo, name + '.yaml'), flow);
writeFileSync(join(take, 'demo/target.json'), JSON.stringify({ platform, device }));
if (process.env.MARKET_URL) {
  const market = new URL(process.env.MARKET_URL);
  writeFileSync(join(take, '.env.local'), 'MARKET_URL=' + market.origin + '\n');
}
// With a local tool-server, a recording made inside an e2e flow is finalized in its temporary directory.
const recordingDir = tmpdir();
const recordings = () =>
  readdirSync(recordingDir).filter(
    (file) => file.startsWith(`argent-screen-recording-${device}-`) && file.endsWith('.mp4'),
  );
const previous = new Set(recordings());
const result = spawnSync('argent', ['e2e', 'run', flow, '--platform', platform, '--device', device], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
if (process.exitCode !== 0) {
  // A failed assertion can stop the flow while the market is down and the device is dark.
  for (const script of ['e2e/scripts/market-reset.mjs', 'demo/scripts/light.mjs']) {
    const cleanup = spawnSync(process.execPath, [join(take, script)], { stdio: 'inherit' });
    if (cleanup.status !== 0) process.stderr.write(`Recovery failed for ${script} in ${take}\n`);
  }
}
if (result.status === 0) {
  const added = recordings().filter((file) => !previous.has(file));
  if (added.length !== 1) {
    throw new Error(`Expected one new recording for ${device} in ${recordingDir}, found ${added.length}.`);
  }
  const video = join(take, name + '.mp4');
  copyFileSync(join(recordingDir, added[0]), video);
  process.stdout.write(`Saved ${video}\n`);
}
