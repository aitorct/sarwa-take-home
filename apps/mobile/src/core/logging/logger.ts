// The app's leveled logger, as plan 000, section 7.6, describes. Development builds write through
// the console with the scope as a prefix; release builds drop every call. It's also where crash
// reporting would plug in. Expected events, such as the server being stopped, log at `info`, so
// warnings and errors always mean a bug.

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogRecord = {
  level: LogLevel;
  scope: string;
  message: string;
  details?: unknown;
  /** How many messages with the same key were skipped since the last one written. */
  skipped?: number;
};

export type LogSink = (record: LogRecord) => void;

export type LogOptions = {
  /** Limits repeated messages with this key to one every `RATE_LIMIT_MS`. */
  key?: string;
};

export type Logger = Record<
  LogLevel,
  (message: string, details?: unknown, options?: LogOptions) => void
>;

/** Repeated messages with the same key are written at most this often. */
export const RATE_LIMIT_MS = 10_000;

const ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/** Whether `value` names a level; inherited keys such as `constructor` don't. */
export function isLogLevel(value: unknown): value is LogLevel {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ORDER, value);
}

const consoleSink: LogSink = ({ level, scope, message, details, skipped }) => {
  const text = `[${scope}] ${message}${skipped ? ` (${skipped} more like it skipped)` : ''}`;
  const write =
    level === 'error'
      ? console.error
      : level === 'warn'
        ? console.warn
        : level === 'debug'
          ? console.debug
          : console.info;
  if (details === undefined) write(text);
  else write(text, details);
};

// Release builds have no sink, so every call returns at once.
let sink: LogSink | null = __DEV__ ? consoleSink : null;
// Inlined at bundle time; `info` unless EXPO_PUBLIC_LOG_LEVEL names another level.
const configuredLevel = process.env.EXPO_PUBLIC_LOG_LEVEL;
let threshold: LogLevel = isLogLevel(configuredLevel) ? configuredLevel : 'info';

// The last time each key was written, and how many were skipped since.
const limited = new Map<string, { at: number; skipped: number }>();

/** Replaces where records go: tests capture them, or pass `null` to silence the logger. */
export function setLogSink(next: LogSink | null): void {
  sink = next;
  limited.clear();
}

/** Sets the lowest level written. */
export function setLogLevel(level: LogLevel): void {
  threshold = level;
}

function write(
  level: LogLevel,
  scope: string,
  message: string,
  details: unknown,
  options?: LogOptions,
) {
  if (!sink || ORDER[level] < ORDER[threshold]) return;
  let skipped: number | undefined;
  if (options?.key !== undefined) {
    const key = `${scope}:${options.key}`;
    const now = Date.now();
    const last = limited.get(key);
    if (last && now - last.at < RATE_LIMIT_MS) {
      last.skipped += 1;
      return;
    }
    skipped = last?.skipped || undefined;
    limited.set(key, { at: now, skipped: 0 });
  }
  const record: LogRecord = { level, scope, message };
  if (details !== undefined) record.details = details;
  if (skipped) record.skipped = skipped;
  sink(record);
}

/** A logger whose messages carry `scope`, such as `realtime` or `api`. */
export function createLogger(scope: string): Logger {
  return {
    debug: (message, details, options) => write('debug', scope, message, details, options),
    info: (message, details, options) => write('info', scope, message, details, options),
    warn: (message, details, options) => write('warn', scope, message, details, options),
    error: (message, details, options) => write('error', scope, message, details, options),
  };
}
