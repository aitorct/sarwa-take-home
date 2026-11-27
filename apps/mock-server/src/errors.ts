import type { ApiError, KnownApiErrorCode } from '@markets/contracts';

/** The one error body every REST error shares. `message` is English, for logs. */
export function apiError(
  // forbidden comes only from the control routes, which aren't part of the API.
  code: KnownApiErrorCode | 'forbidden',
  message: string,
): ApiError {
  return { error: { code, message } };
}
