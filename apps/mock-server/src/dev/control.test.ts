import { ApiError, AssetListResponse, ServerMessage, type Range } from '@markets/contracts';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { WebSocket } from 'ws';

import { createLogger } from '../log.ts';
import { StreamHub, type StreamSocket } from '../stream.ts';
import { testApp, testChaos, testMarket, TEST_NOW } from '../testing.ts';
import { isLoopback } from './control.ts';
import { NO_SWITCHES, Switches, type SwitchValues } from './switches.ts';

let now = TEST_NOW;
const { app, hub, switches, waits, lines } = testApp({ clock: () => now, latency: () => 100 });

beforeAll(async () => {
  await app.ready();
});

afterEach(() => {
  switches.replace(NO_SWITCHES);
  waits.length = 0;
});

const get = (url: string) => app.inject({ method: 'GET', url });

function put(values: Partial<SwitchValues>, remoteAddress = '127.0.0.1') {
  return app.inject({ method: 'PUT', url: '/dev/switches', payload: values, remoteAddress });
}

describe('the control routes', () => {
  it('read and replace the switches, and the next request follows them', async () => {
    expect((await get('/dev/switches')).json()).toEqual(NO_SWITCHES);
    const response = await put({ fail: ['list'] });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ...NO_SWITCHES, fail: ['list'] });
    expect((await get('/assets')).statusCode).toBe(503);
    await put({});
    expect((await get('/assets')).statusCode).toBe(200);
  });

  it('answer only the machine itself, with IPv4 in IPv6 form normalized', async () => {
    expect(isLoopback('127.0.0.1')).toBe(true);
    expect(isLoopback('::1')).toBe(true);
    expect(isLoopback('::ffff:127.0.0.1')).toBe(true);
    expect(isLoopback('192.168.1.20')).toBe(false);
    const response = await put({ fail: ['list'] }, '192.168.1.20');
    expect(response.statusCode).toBe(403);
    expect(ApiError.parse(response.json()).error.code).toBe('forbidden');
    expect(switches.describe()).toBe('');
  });

  it('take a JSON body, so a web page can’t send them', async () => {
    const text = await app.inject({
      method: 'PUT',
      url: '/dev/switches',
      payload: '{"stall":true}',
      headers: { 'content-type': 'text/plain' },
    });
    expect(text.statusCode).toBe(415);
    const disconnect = await app.inject({ method: 'POST', url: '/dev/disconnect' });
    expect(disconnect.statusCode).toBe(415);
    expect(switches.stall).toBe(false);
  });

  it('reject switches they can’t read', async () => {
    const response = await put({ fail: ['stocks'] } as Partial<SwitchValues>);
    expect(response.statusCode).toBe(400);
    expect(ApiError.parse(response.json()).error.code).toBe('invalid_request');
  });

  it('answer HEAD like GET', async () => {
    const response = await app.inject({ method: 'HEAD', url: '/dev/switches' });
    expect(response.statusCode).toBe(200);
  });

  it('wait for nothing', async () => {
    await get('/dev/switches');
    expect(waits).toEqual([]);
  });
});

describe('the REST switches', () => {
  const ranges: Range[] = ['1D', '1W'];

  it('fail one range of history and leave the others working', async () => {
    await put({ fail: ['history:1W'] });
    const [day, week] = await Promise.all(
      ranges.map((range) => get(`/assets/AAPL/history?range=${range}`)),
    );
    expect(day!.statusCode).toBe(200);
    expect(week!.statusCode).toBe(503);
    expect(ApiError.parse(week!.json()).error.code).toBe('unavailable');
    expect((await get('/assets/AAPL')).statusCode).toBe(200);
  });

  it.each([
    ['list', '/assets'],
    ['detail', '/assets/AAPL'],
    ['history', '/assets/AAPL/history?range=5Y'],
    ['*', '/assets/AAPL/history?range=1D'],
  ])('fail %s', async (target, url) => {
    await put({ fail: [target] });
    expect((await get(url)).statusCode).toBe(503);
  });

  it('add a delay to the latency, and combine with a failure', async () => {
    await put({ delay: { list: 5000 }, fail: ['list'] });
    const response = await get('/assets');
    expect(waits).toEqual([5100]);
    expect(response.statusCode).toBe(503);
    waits.length = 0;
    await get('/assets/AAPL');
    expect(waits).toEqual([100]);
  });

  it('hide assets from the list, the detail and the history, or all of them', async () => {
    await put({ hide: ['PLD'] });
    const { assets } = AssetListResponse.parse((await get('/assets')).json());
    expect(assets.map((asset) => asset.id)).not.toContain('PLD');
    expect(assets).toHaveLength(39);
    expect((await get('/assets/PLD')).statusCode).toBe(404);
    expect((await get('/assets/PLD/history?range=1D')).statusCode).toBe(404);

    await put({ hide: ['*'] });
    expect((await get('/assets')).json()).toEqual({ assets: [] });
  });
});

describe('the socket switches', () => {
  const clients: WebSocket[] = [];
  afterEach(() => {
    for (const client of clients.splice(0)) client.terminate();
  });

  async function connect() {
    const messages: ServerMessage[] = [];
    const client = await app.injectWS(
      '/stream',
      {},
      {
        onInit: (ws) =>
          ws.on('message', (data) => messages.push(ServerMessage.parse(JSON.parse(String(data))))),
      },
    );
    clients.push(client);
    return { client, messages };
  }

  const settle = () => new Promise((resolve) => setImmediate(resolve));

  it('hold the upgrade with DELAY=stream, then open the socket', async () => {
    await put({ delay: { stream: 3000 } });
    const { messages } = await connect();
    await settle();
    expect(waits).toContain(3000);
    expect(messages[0]?.type).toBe('heartbeat');
  });

  it('refuse the upgrade with FAIL=stream', async () => {
    await put({ fail: ['stream'] });
    await expect(app.injectWS('/stream')).rejects.toThrow(/503/);
    expect(lines).toContainEqual(expect.stringMatching(/Refused a socket, from FAIL=stream$/));
  });

  it('send nothing while stalled, heartbeats included, and pick up again once cleared', async () => {
    await put({ stall: true });
    const { client, messages } = await connect();
    client.send(JSON.stringify({ v: 1, type: 'subscribe', ids: ['AAPL'] }));
    await settle();
    hub.heartbeat();
    await settle();
    expect(messages).toEqual([]);

    await put({});
    hub.heartbeat();
    await settle();
    expect(messages.map((message) => message.type)).toEqual(['heartbeat']);
  });

  it('answer a hidden id as unknown', async () => {
    await put({ hide: ['PLD'] });
    const { client, messages } = await connect();
    client.send(JSON.stringify({ v: 1, type: 'subscribe', ids: ['AAPL', 'PLD'] }));
    await settle();
    await settle();
    expect(messages[1]).toMatchObject({ type: 'snapshot' });
    expect(messages[2]).toMatchObject({ type: 'error', code: 'unknown_asset', ids: ['PLD'] });
  });

  it('drop every socket on request', async () => {
    const { client } = await connect();
    const closed = new Promise((resolve) => client.on('close', resolve));
    const response = await app.inject({ method: 'POST', url: '/dev/disconnect', payload: {} });
    expect(response.json()).toEqual({ dropped: 1 });
    await closed;
    expect(hub.size).toBe(0);
  });
});

/** A socket that records what's sent to it. */
function fakeSocket() {
  const sent: string[] = [];
  let terminated = false;
  const listeners = new Map<string, (...args: unknown[]) => void>();
  const socket = {
    readyState: 1,
    bufferedAmount: 0,
    send: (data: string) => sent.push(data),
    close: () => undefined,
    terminate: () => {
      terminated = true;
      listeners.get('close')?.(1006);
    },
    ping: () => undefined,
    on: (event: string, listener: (...args: unknown[]) => void) => listeners.set(event, listener),
    emit: (event: string, ...args: unknown[]) => listeners.get(event)?.(...args),
  };
  return { socket, sent, terminated: () => terminated };
}

describe('chaos', () => {
  function run({ seed = 7, dropRate = 0.2, disconnectMs = 20_000, steps = 1200 }) {
    let clock = TEST_NOW;
    const local = new StreamHub({
      market: testMarket(),
      clock: () => clock,
      log: createLogger('silent'),
      switches: new Switches({ ...NO_SWITCHES, chaos: true }),
      chaos: { ...testChaos(seed, dropRate), disconnectMs },
    });
    const fake = fakeSocket();
    local.attach(fake.socket as unknown as StreamSocket);
    fake.socket.emit(
      'message',
      Buffer.from(JSON.stringify({ v: 1, type: 'subscribe', ids: ['NVDA'] })),
      false,
    );
    let droppedAt: number | undefined;
    for (let step = 1; step <= steps && droppedAt === undefined; step++) {
      clock += 100;
      local.frame();
      if (step % 10 === 0) local.heartbeat();
      if (fake.terminated()) droppedAt = clock - TEST_NOW;
    }
    const count = (type: string) =>
      fake.sent.filter((message) => message.includes(`"type":"${type}"`)).length;
    return {
      quoteFrames: count('quotes'),
      heartbeats: count('heartbeat'),
      droppedAt,
      sent: fake.sent,
    };
  }

  it('loses about its drop rate of quote frames, and never a heartbeat', () => {
    const steady = run({ dropRate: 0, disconnectMs: 1e12, steps: 600 });
    const lossy = run({ dropRate: 0.2, disconnectMs: 1e12, steps: 600 });
    const kept = lossy.quoteFrames / steady.quoteFrames;
    expect(kept).toBeGreaterThan(0.7);
    expect(kept).toBeLessThan(0.9);
    // One heartbeat on connect, then one every ten frames.
    expect(lossy.heartbeats).toBe(61);
  });

  it('drops each connection after a draw around CHAOS_DISCONNECT_MS', () => {
    const { droppedAt } = run({});
    expect(droppedAt).toBeDefined();
    expect(droppedAt).toBeLessThan(120_000);
  });

  it('repeats for the same seed', () => {
    const first = run({});
    expect(run({})).toEqual(first);
    expect(run({ seed: 8 }).sent).not.toEqual(first.sent);
  });
});
