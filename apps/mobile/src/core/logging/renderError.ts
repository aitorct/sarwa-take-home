// Where every route's error boundary reports a screen that failed while rendering. A render
// failure is always a bug, so it logs at `error`, which the device checks look for; it's also
// where crash reporting would plug in.
import { createLogger } from './logger';

const log = createLogger('render');

export function reportRenderError(error: Error): void {
  log.error('A screen failed while rendering', error);
}
