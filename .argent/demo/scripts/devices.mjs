// The replay command pins the same simulator or emulator for Argent and its setup scripts.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { platform, device } = JSON.parse(readFileSync(new URL('../target.json', import.meta.url), 'utf8'));

export const bootedSimulators = () => platform === 'ios' ? [device] : [];
export const androidSerials = () => platform === 'android' ? [device] : [];

/** Runs a command, printing it first, and throws when it fails, which fails the flow's step. */
export function run(command, args) {
  process.stdout.write(`${command} ${args.join(' ')}\n`);
  execFileSync(command, args, { stdio: 'inherit' });
}
