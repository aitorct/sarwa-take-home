// Takes the market away while the server keeps running: every request and every socket upgrade
// answers 503, then every open socket drops, as a lost network would. The app shows
// "Reconnecting…", then "Can't reach the market" after 10 seconds. market-reset.mjs brings it back.
import { disconnect, setSwitches } from './market.mjs';

await setSwitches({ fail: ['*'] });
await disconnect();
