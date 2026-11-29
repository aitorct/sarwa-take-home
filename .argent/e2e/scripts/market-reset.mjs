// Turns every switch off, as `pnpm market reset` does. Every flow runs it first, so a run that
// stopped halfway can't leave the market failing for the next one.
import { setSwitches } from './market.mjs';

await setSwitches({});
