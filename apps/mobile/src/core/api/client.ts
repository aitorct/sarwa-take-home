// The HTTP client for the market's REST API, as plan 005, Decision 6, describes: fetch with the
// resolved base URL, Query's abort signal and a timeout, with every failure turned into one
// RequestError the retry policy can read. Query's own cancellation passes through unchanged.
import { ApiError } from '@markets/contracts';

/** A request that hasn't answered in this long fails as a timeout. */
export const REQUEST_TIMEOUT_MS = 10_000;

export type RequestErrorKind = 'network' | 'timeout' | 'http' | 'invalid';

export class RequestError extends Error {
  readonly kind: RequestErrorKind;
  readonly path: string;
  /** The HTTP status, for `http` errors. */
  readonly status: number | undefined;
  /** The `ApiError` code from the response body, when it had one. */
  readonly code: string | undefined;
  /** Whether the stream was live when the request failed; set by the query layer. */
  whileLive = false;
  /** How many attempts of this fetch failed while the stream was live, this one included. */
  liveFailures = 0;

  constructor(
    kind: RequestErrorKind,
    path: string,
    details: { status?: number; code?: string; cause?: unknown } = {},
  ) {
    const described =
      kind === 'http'
        ? `${path} answered ${details.status}${details.code ? ` ${details.code}` : ''}`
        : kind === 'invalid'
          ? `${path} sent a payload that failed its schema`
          : kind === 'timeout'
            ? `${path} didn't answer within ${REQUEST_TIMEOUT_MS / 1000} seconds`
            : `${path} couldn't be reached`;
    super(described);
    this.name = 'RequestError';
    this.kind = kind;
    this.path = path;
    this.status = details.status;
    this.code = details.code;
    if (details.cause !== undefined) (this as { cause?: unknown }).cause = details.cause;
  }
}

export type ApiClient = {
  readonly baseUrl: string;
  /** GETs `path` and returns its JSON body, not yet validated. */
  getJson(path: string, signal?: AbortSignal): Promise<unknown>;
};

export type ApiClientOptions = {
  baseUrl: string;
  /**
   * The app's language, sent as `Accept-Language` with every request, so text the server
   * translates, such as a stock's description, comes in it (record 0015).
   */
  language: string;
  /** Tests pass a fake. */
  fetch?: typeof fetch;
};

export function createApiClient({
  baseUrl,
  language,
  fetch: fetchFn = fetch,
}: ApiClientOptions): ApiClient {
  const headers = { accept: 'application/json', 'accept-language': language };

  async function getJson(path: string, signal?: AbortSignal): Promise<unknown> {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);
    const forwardAbort = () => controller.abort();
    if (signal?.aborted) controller.abort();
    else signal?.addEventListener('abort', forwardAbort);

    const failed = (error: unknown): never => {
      if (timedOut) throw new RequestError('timeout', path, { cause: error });
      // Query cancelled the fetch: its own error passes through.
      if (signal?.aborted) throw error;
      throw new RequestError('network', path, { cause: error });
    };

    try {
      let response: Response;
      try {
        response = await fetchFn(`${baseUrl}${path}`, {
          signal: controller.signal,
          headers,
        });
      } catch (error) {
        return failed(error);
      }

      if (!response.ok) {
        let code: string | undefined;
        try {
          const body = ApiError.safeParse(await response.json());
          if (body.success) code = body.data.error.code;
        } catch {
          // The body isn't JSON; the status says enough.
        }
        throw new RequestError('http', path, { status: response.status, code });
      }

      try {
        return await response.json();
      } catch (error) {
        if (timedOut || signal?.aborted) return failed(error);
        throw new RequestError('invalid', path, { cause: error });
      }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', forwardAbort);
    }
  }

  return { baseUrl, getJson };
}
