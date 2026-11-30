// Switches every demo device to light or dark while the app runs, as the system setting would.
import { androidSerials, bootedSimulators, run } from './devices.mjs';

/** Sets the system appearance on every booted simulator and connected Android device. */
export function setAppearance(mode) {
  for (const udid of bootedSimulators()) run('xcrun', ['simctl', 'ui', udid, 'appearance', mode]);
  for (const serial of androidSerials()) {
    run('adb', ['-s', serial, 'shell', 'cmd', 'uimode', 'night', mode === 'dark' ? 'yes' : 'no']);
  }
}
