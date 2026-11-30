// Gives every demo device a clean status bar for the take: 9:41, full signal and a full battery.
// iOS overrides the simulator's status bar; Android uses the system UI's demo mode.
import { androidSerials, bootedSimulators, run } from './devices.mjs';

for (const udid of bootedSimulators()) {
  run('xcrun', [
    'simctl', 'status_bar', udid, 'override',
    '--time', '9:41', '--dataNetwork', 'wifi', '--wifiMode', 'active', '--wifiBars', '3',
    '--cellularMode', 'active', '--cellularBars', '4', '--batteryState', 'discharging', '--batteryLevel', '100',
  ]);
}

for (const serial of androidSerials()) {
  const demo = (command, extras = []) =>
    run('adb', ['-s', serial, 'shell', 'am', 'broadcast', '-a', 'com.android.systemui.demo', '-e', 'command', command, ...extras]);
  run('adb', ['-s', serial, 'shell', 'settings', 'put', 'global', 'sysui_demo_allowed', '1']);
  demo('enter');
  demo('clock', ['-e', 'hhmm', '0941']);
  demo('battery', ['-e', 'level', '100', '-e', 'plugged', 'false']);
  // One network command per connection: combined, they shared their extras, and Wi-Fi showed no
  // internet beside a 3G label. The emulator's cellular icon adds nothing, so it hides.
  demo('network', ['-e', 'wifi', 'show', '-e', 'level', '4', '-e', 'fully', 'true']);
  demo('network', ['-e', 'mobile', 'hide']);
  demo('notifications', ['-e', 'visible', 'false']);
}
