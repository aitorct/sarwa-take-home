import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

import { ApiError, AssetDetail, AssetListResponse } from '@markets/contracts';
import { describe, expect, it } from 'vitest';

import { NO_SWITCHES, Switches } from './dev/switches.ts';
import { LOGO_DIR, LOGO_FILE } from './logos.ts';
import { testApp, TEST_LOGO_FILES } from './testing.ts';
import { UNIVERSE } from './universe.ts';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** A PNG's header fields and the kinds of its chunks, read without decoding the pixels. */
function readPng(bytes: Buffer) {
  expect(bytes.subarray(0, 8).equals(SIGNATURE)).toBe(true);
  const kinds: string[] = [];
  let offset = 8;
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    kinds.push(bytes.toString('latin1', offset + 4, offset + 8));
    offset += 12 + length;
  }
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    bitDepth: bytes.readUInt8(24),
    colorType: bytes.readUInt8(25),
    kinds,
  };
}

const file = (name: string) => readFileSync(new URL(name, LOGO_DIR));

describe('the icon files', () => {
  it('give every asset an icon', () => {
    for (const asset of UNIVERSE) expect(TEST_LOGO_FILES.get(asset.id)).toBeDefined();
  });

  it('are square, 256-pixel, opaque RGB PNGs named with their id and the hash of their content', () => {
    for (const [id, name] of TEST_LOGO_FILES) {
      expect(name).toMatch(LOGO_FILE);
      expect(name.startsWith(`${id}-`)).toBe(true);
      const bytes = file(name);
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
      expect(name).toBe(`${id}-${hash}.png`);
      const png = readPng(bytes);
      expect(png).toMatchObject({ width: 256, height: 256, bitDepth: 8, colorType: 2 });
      // Color type 2 has no alpha channel; a tRNS chunk would add transparency back.
      expect(png.kinds).not.toContain('tRNS');
    }
  });

  it('are the only files beside SOURCES.md, which records where each came from', () => {
    const present = readdirSync(LOGO_DIR).filter((name) => name !== 'SOURCES.md');
    expect(present.sort()).toEqual([...TEST_LOGO_FILES.values()].sort());
    const sources = file('SOURCES.md').toString('utf8');
    for (const name of TEST_LOGO_FILES.values()) expect(sources).toContain(name);
  });
});

describe('logoUrl', () => {
  const { app } = testApp();

  it.each(['10.0.2.2:4000', 'localhost:4001', '192.168.1.20:4000', '[::1]:4000'])(
    'is built from the request’s host, %s, in the list and the detail',
    async (host) => {
      const list = AssetListResponse.parse(
        (await app.inject({ method: 'GET', url: '/assets', headers: { host } })).json(),
      );
      for (const asset of list.assets) {
        expect(asset.logoUrl).toBe(`http://${host}/logos/${TEST_LOGO_FILES.get(asset.id)}`);
      }
      const detail = AssetDetail.parse(
        (await app.inject({ method: 'GET', url: '/assets/BRK-B', headers: { host } })).json(),
      );
      expect(detail.logoUrl).toBe(`http://${host}/logos/${TEST_LOGO_FILES.get('BRK-B')}`);
    },
  );

  it('is left out when the host isn’t one, so the app shows the monogram', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/assets/AAPL',
      headers: { host: 'user@example.com' },
    });
    expect(response.json()).not.toHaveProperty('logoUrl');
  });
});

describe('GET /logos/:file', () => {
  it('serves each icon, outside the API’s latency, for caches to keep indefinitely', async () => {
    const { app, waits } = testApp({ latency: () => 120 });
    for (const name of TEST_LOGO_FILES.values()) {
      const response = await app.inject({ method: 'GET', url: `/logos/${name}` });
      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toBe('image/png');
      expect(response.headers['cache-control']).toBe('public, max-age=31536000, immutable');
      expect(response.rawPayload.equals(file(name))).toBe(true);
    }
    expect(waits).toEqual([]);
  });

  it.each([
    ['an unknown file', '/logos/AAPL-00000000.png'],
    ['the sources file', '/logos/SOURCES.md'],
    ['a path out of the folder', '/logos/..%2Fpackage.json'],
    ['an encoded path', '/logos/%2E%2E%2Fsrc%2Fmain.ts'],
    ['a badly encoded name', '/logos/%E0%A4%A'],
    ['no name', '/logos/'],
  ])('answers 404 not_found for %s', async (_name, url) => {
    const { app } = testApp();
    const response = await app.inject({ method: 'GET', url });
    expect(response.statusCode).toBe(404);
    expect(ApiError.parse(response.json()).error.code).toBe('not_found');
  });

  const someLogo = `/logos/${TEST_LOGO_FILES.get('AAPL')}`;

  it.each([['logos'], ['*']])(
    'fails with FAIL=%s, leaving the list alone for logos',
    async (target) => {
      const { app } = testApp({ switches: new Switches({ ...NO_SWITCHES, fail: [target] }) });
      const response = await app.inject({ method: 'GET', url: someLogo });
      expect(response.statusCode).toBe(503);
      expect(ApiError.parse(response.json()).error.code).toBe('unavailable');
      const list = await app.inject({ method: 'GET', url: '/assets' });
      expect(list.statusCode).toBe(target === 'logos' ? 200 : 503);
    },
  );

  it('waits DELAY=logos:3000 before answering', async () => {
    const { app, waits } = testApp({
      switches: new Switches({ ...NO_SWITCHES, delay: { logos: 3000 } }),
    });
    const response = await app.inject({ method: 'GET', url: someLogo });
    expect(response.statusCode).toBe(200);
    expect(waits).toEqual([3000]);
  });
});
