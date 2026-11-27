// The arguments of `pnpm market tail`, apart from the CLI so they can be tested.

export type TailArgs = { readonly ids: readonly string[]; readonly seconds?: number };

/** Reads `<ids> [--seconds N]`, in any order. Returns an error message for arguments it can't use. */
export function parseTailArgs(args: readonly string[]): TailArgs | { readonly error: string } {
  const ids: string[] = [];
  let seconds: number | undefined;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]!;
    if (arg === '--seconds') {
      const value = Number(args[index + 1]);
      if (!(value > 0))
        return { error: '--seconds takes a number of seconds, such as --seconds 60' };
      seconds = value;
      index++;
      continue;
    }
    if (arg.startsWith('--')) return { error: `Unknown option ${arg}` };
    ids.push(arg);
  }
  if (ids.length === 0)
    return { error: 'Name the ids to watch, such as pnpm market tail AAPL MSFT' };
  return seconds === undefined ? { ids } : { ids, seconds };
}
