// Stages the market for a take: every switch off, then delays long enough for each skeleton to be
// seen: the list at launch, the detail's stats, the 1D chart as a stock opens, and the long-press
// preview's week. Every other range loads at once. market-reset.mjs turns the delays off.
import { setSwitches } from '../../e2e/scripts/market.mjs';

await setSwitches({ delay: { list: 1350, detail: 1200, 'history:1D': 900, 'history:1W': 900 } });
