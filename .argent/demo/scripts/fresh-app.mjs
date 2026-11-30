// Starts Markets with an empty watchlist and warm caches, without moving its icon, so the take shows
// the first launch's skeletons while every logo arrives with its row. On iOS, the watchlist's MMKV
// store is emptied while the app is stopped, and the image cache stays. On Android, `pm clear`
// empties everything, so the app then runs once to fill the logo cache, and stops again.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { androidSerials, bootedSimulators, run } from './devices.mjs';

const APP = 'com.aitorct.markets';

for (const udid of bootedSimulators()) {
  try {
    run('xcrun', ['simctl', 'terminate', udid, APP]);
  } catch {
    // The app wasn't running.
  }
  const container = execFileSync('xcrun', ['simctl', 'get_app_container', udid, APP, 'data'], {
    encoding: 'utf8',
  }).trim();
  // Only ever an app's data container inside this simulator.
  if (!container.includes(`/CoreSimulator/Devices/${udid}/data/Containers/Data/Application/`)) {
    throw new Error(`Unexpected data container: ${container}`);
  }
  const store = join(container, 'Documents', 'mmkv');
  if (existsSync(store)) {
    for (const file of readdirSync(store)) rmSync(join(store, file), { recursive: true, force: true });
  }
  process.stdout.write(`Emptied ${store}\n`);
}

for (const serial of androidSerials()) {
  run('adb', ['-s', serial, 'shell', 'pm', 'clear', APP]);
  run('adb', ['-s', serial, 'shell', 'am', 'start', '-n', `${APP}/.MainActivity`]);
  await sleep(8000);
  run('adb', ['-s', serial, 'shell', 'am', 'force-stop', APP]);
  run('adb', ['-s', serial, 'shell', 'input', 'keyevent', 'KEYCODE_HOME']);
}
