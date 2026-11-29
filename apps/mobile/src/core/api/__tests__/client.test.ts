import * as fixtures from '@markets/contracts/fixtures';

import { createApiClient, REQUEST_TIMEOUT_MS, RequestError } from '../client';

type FakeResponse = { ok: boolean; status: number; json: () => Promise<unknown> };

function respond(status: number, body: unknown): FakeResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () =>
      typeof body === 'string'
        ? Promise.reject(new SyntaxError('Not JSON'))
        : Promise.resolve(body),
  };
}

function client(fetch: jest.Mock) {
  return createApiClient({
    baseUrl: 'http://localhost:4000',
    language: 'ar',
    fetch: fetch as unknown as typeof globalThis.fetch,
  });
}

async function failure(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the request to fail');
}

describe('createApiClient', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('GETs JSON from the base URL, asking for the app’s language', async () => {
    const fetch = jest.fn(async () => respond(200, fixtures.assetListResponse));
    await expect(client(fetch).getJson('/assets')).resolves.toEqual(fixtures.assetListResponse);
    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:4000/assets',
      expect.objectContaining({
        headers: { accept: 'application/json', 'accept-language': 'ar' },
      }),
    );
  });

  it('reads the status and the ApiError code of an error response', async () => {
    const fetch = jest.fn(async () => respond(404, fixtures.apiError));
    const error = await failure(client(fetch).getJson('/assets/ZZZZ'));
    expect(error).toBeInstanceOf(RequestError);
    expect(error).toMatchObject({ kind: 'http', status: 404, code: 'not_found' });
  });

  it('keeps the status of an error response with no JSON body', async () => {
    const fetch = jest.fn(async () => respond(503, 'Service Unavailable'));
    expect(await failure(client(fetch).getJson('/assets'))).toMatchObject({
      kind: 'http',
      status: 503,
      code: undefined,
    });
  });

  it('turns a failed connection into a network error', async () => {
    const fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });
    expect(await failure(client(fetch).getJson('/assets'))).toMatchObject({ kind: 'network' });
  });

  it('turns a body that isn’t JSON into an invalid payload', async () => {
    const fetch = jest.fn(async () => respond(200, 'oops'));
    expect(await failure(client(fetch).getJson('/assets'))).toMatchObject({ kind: 'invalid' });
  });

  it('times out after 10 seconds', async () => {
    const fetch = jest.fn(
      (_url: string, init: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    );
    const pending = failure(client(fetch).getJson('/assets'));
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    expect(await pending).toMatchObject({ kind: 'timeout' });
  });

  it('passes Query’s own cancellation through unchanged', async () => {
    const aborted = new Error('Cancelled by Query');
    const fetch = jest.fn(
      (_url: string, init: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(aborted));
        }),
    );
    const controller = new AbortController();
    const pending = failure(client(fetch).getJson('/assets', controller.signal));
    controller.abort();
    expect(await pending).toBe(aborted);
  });
});
