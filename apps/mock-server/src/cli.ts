// pnpm market: the development switches, and a socket's frames, without hand-written curl.
import { HEARTBEAT_INTERVAL_MS, ServerMessage, type Quote } from '@markets/contracts';

const base = process.env.MARKET_URL ?? `http://localhost:${process.env.PORT ?? 4000}`;
const [command = 'help', ...args] = process.argv.slice(2);

const USAGE = `pnpm market <command>

  switches                Prints the switches
  switches '<json>'       Replaces them, such as '{"fail":["history:1W"],"delay":{"list":5000}}'
  reset                   Turns every switch off
  disconnect              Drops every socket, as a lost network would
  tail <ids> [--seconds N]
                          Subscribes to the ids and prints each frame, such as tail AAPL MSFT;
                          with --seconds, stops after N seconds and sums up what arrived

The server is ${base}; set MARKET_URL or PORT for another.`;

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

async function call(
  method: 'GET' | 'PUT' | 'POST',
  path: string,
  body?: unknown,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(new URL(path, base), {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    fail(`Can't reach the mock server at ${base}. Start it with pnpm server.`);
  }
  const text = await response.text();
  if (!response.ok) fail(`${method} ${path} answered ${response.status}: ${text}`);
  return JSON.parse(text);
}

const time = (ts: number) => new Date(ts).toISOString().slice(11, 23);
const prices = (quotes: readonly Quote[]) =>
  quotes.map((quote) => `${quote.id} ${quote.price}`).join('  ');

function describe(message: ServerMessage): string {
  switch (message.type) {
    case 'heartbeat':
      return `${time(message.ts)} heartbeat`;
    case 'snapshot':
      return `${time(Date.now())} snapshot   ${prices(message.quotes) || '(no known ids)'}`;
    case 'quotes':
      return `${time(Date.now())} quotes     ${prices(message.quotes)}`;
    case 'error':
      return `${time(Date.now())} error      ${message.code}: ${message.message}${message.ids ? ` (${message.ids.join(', ')})` : ''}`;
  }
}

async function tail(): Promise<void> {
  const secondsAt = args.indexOf('--seconds');
  const seconds = secondsAt === -1 ? undefined : Number(args[secondsAt + 1]);
  if (seconds !== undefined && !(seconds > 0))
    fail('--seconds takes a number of seconds, such as --seconds 60');
  const ids = args.filter((arg, index) => !arg.startsWith('--') && index !== secondsAt + 1);
  if (ids.length === 0) fail('Name the ids to watch, such as pnpm market tail AAPL MSFT');

  const url = new URL('/stream', base);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  const socket = new WebSocket(url);
  const frameTimes: number[] = [];
  const heartbeatTimes: number[] = [];
  const changes = new Map<string, number>();
  const last = new Map<string, string>();

  let opened = false;
  socket.addEventListener('open', () => {
    opened = true;
    socket.send(JSON.stringify({ v: 1, type: 'subscribe', ids }));
  });
  socket.addEventListener('message', (event) => {
    const parsed = ServerMessage.safeParse(JSON.parse(String(event.data)));
    if (!parsed.success) {
      process.stdout.write(`Invalid message: ${String(event.data)}\n`);
      return;
    }
    const message = parsed.data;
    process.stdout.write(`${describe(message)}\n`);
    if (message.type === 'heartbeat') heartbeatTimes.push(Date.now());
    if (message.type === 'quotes') frameTimes.push(Date.now());
    if (message.type === 'quotes' || message.type === 'snapshot') {
      for (const quote of message.quotes) {
        if (last.has(quote.id) && last.get(quote.id) !== quote.price) {
          changes.set(quote.id, (changes.get(quote.id) ?? 0) + 1);
        }
        last.set(quote.id, quote.price);
      }
    }
  });
  // A socket that drops after opening reports its close code; one that never opened can't be reached.
  socket.addEventListener('error', () => {
    if (!opened) fail(`Can't reach the mock server's socket at ${url.href}.`);
  });
  socket.addEventListener('close', (event) => {
    process.stdout.write(`Closed with code ${event.code}\n`);
    process.exit(0);
  });

  if (seconds !== undefined) {
    setTimeout(() => {
      const gaps = (times: readonly number[]) =>
        times.slice(1).map((at, index) => at - times[index]!);
      const longestHeartbeatGap = Math.max(0, ...gaps(heartbeatTimes));
      const meanFrameGap =
        gaps(frameTimes).reduce((sum, gap) => sum + gap, 0) / Math.max(1, frameTimes.length - 1);
      process.stdout.write(
        [
          '',
          `In ${seconds} s: ${frameTimes.length} quote frames, about ${Math.round(meanFrameGap)} ms apart; ` +
            `${heartbeatTimes.length} heartbeats, at most ${longestHeartbeatGap} ms apart (every ${HEARTBEAT_INTERVAL_MS} ms expected)`,
          ...ids.map(
            (id) =>
              `  ${id}: ${changes.get(id) ?? 0} price changes, ${(seconds / Math.max(1, changes.get(id) ?? 0)).toFixed(1)} s apart on average`,
          ),
          '',
        ].join('\n'),
      );
      socket.close(1000);
    }, seconds * 1000);
  }
}

switch (command) {
  case 'switches': {
    if (args[0] === undefined) {
      process.stdout.write(`${JSON.stringify(await call('GET', '/dev/switches'), null, 2)}\n`);
      break;
    }
    let values: unknown;
    try {
      values = JSON.parse(args[0]);
    } catch {
      fail(`The switches are JSON, such as '{"fail":["history:1W"]}'`);
    }
    process.stdout.write(
      `${JSON.stringify(await call('PUT', '/dev/switches', values), null, 2)}\n`,
    );
    break;
  }
  case 'reset':
    await call('PUT', '/dev/switches', {});
    process.stdout.write('Every switch is off.\n');
    break;
  case 'disconnect': {
    const { dropped } = (await call('POST', '/dev/disconnect', {})) as { dropped: number };
    process.stdout.write(`Dropped ${dropped} ${dropped === 1 ? 'socket' : 'sockets'}.\n`);
    break;
  }
  case 'tail':
    await tail();
    break;
  default:
    process.stdout.write(`${USAGE}\n`);
}
