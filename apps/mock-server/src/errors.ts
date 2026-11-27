import type { ApiError, KnownApiErrorCode } from '@markets/contracts';

/** The one error body every REST error shares. `message` is English, for logs. */
export function apiError(
  code: KnownApiErrorCode | 'invalid_request' | 'forbidden',
  message: string,
): ApiError {
  return { error: { code, message } };
}
