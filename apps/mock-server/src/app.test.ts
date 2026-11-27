import { ApiError } from '@markets/contracts';
import { describe, expect, it } from 'vitest';

import { testApp } from './testing.ts';

const { app, lines, waits } = testApp({ latency: () => 150 });

describe('the app', () => {
  it('answers /health at once', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
    expect(waits).toEqual([]);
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
