// A busy host drops simulator frames. Average all CPU cores over a one-second sample.
import { cpus } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';

function sample() {
  let idle = 0;
  let total = 0;
  for (const { times } of cpus()) {
    idle += times.idle;
    total += Object.values(times).reduce((sum, ticks) => sum + ticks, 0);
  }
  return { idle, total };
}

let previous = sample();
for (;;) {
  await sleep(1000);
  const current = sample();
  const usage = 1 - (current.idle - previous.idle) / (current.total - previous.total);
  if (usage < 0.2) {
    process.stdout.write('Host CPU ' + (usage * 100).toFixed(1) + '%\n');
    break;
  }
  previous = current;
}
