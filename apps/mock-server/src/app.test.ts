import { ApiError } from '@markets/contracts';
import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from './app.ts';
import { createLogger } from './log.ts';

const lines: string[] = [];
const app = buildApp({ log: createLogger('debug', (line) => lines.push(line)) });

afterEach(() => {
  lines.length = 0;
});

describe('the scaffold', () => {
  it('answers /health', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('answers an unknown route with the API’s error body', async () => {
    const response = await app.inject({ method: 'GET', url: '/stocks' });
    expect(response.statusCode).toBe(404);
    expect(ApiError.parse(response.json()).error.code).toBe('not_found');
  });

  it('logs requests only at debug', async () => {
    await app.inject({ method: 'GET', url: '/health' });
    expect(lines.at(-1)).toMatch(/GET \/health 200 \d+ ms$/);
  });
});
