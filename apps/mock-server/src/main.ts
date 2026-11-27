// Starts the mock server: reads the flags, listens, prints where to reach it, and closes cleanly.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { PROTOCOL_VERSION } from '@markets/contracts';

import { buildApp } from './app.ts';
import { ConfigError, readConfig, type Config } from './config.ts';
import { banner, createLogger, networkAddresses } from './log.ts';

function loadConfig(): Config {
  // Local flags in apps/mock-server/.env, when the file exists. Flags set in the shell win.
  const envFile = fileURLToPath(new URL('../.env', import.meta.url));
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  try {
    return readConfig(process.env);
  } catch (error) {
    if (error instanceof ConfigError) {
      process.stderr.write(`${error.message}\n`);
      process.exit(1);
    }
    throw error;
  }
}

const config = loadConfig();
const log = createLogger(config.logLevel);
const app = buildApp({ log });

try {
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
    log.error(
      `Port ${config.port} is in use. Choose another with PORT, such as PORT=${config.port + 1} pnpm server.`,
    );
    process.exit(1);
  }
  throw error;
}

process.stdout.write(
  banner({
    port: config.port,
    host: config.host,
    protocolVersion: PROTOCOL_VERSION,
    changed: config.changed,
    addresses: networkAddresses(),
  }),
);

let closing = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    if (closing) return;
    closing = true;
    log.info('Shutting down');
    void app.close().then(() => process.exit(0));
  });
}
