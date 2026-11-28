import type { KnownSector } from '@markets/contracts';

/** The moment each asset's `price` describes: the walk runs backward and forward from here. */
export const ANCHOR = Date.UTC(2026, 10, 1);

/**
 * The seed every machine uses unless `SEED` says otherwise, so everyone sees the same market. It was
 * chosen among the first 120 for plausible long-range charts: every stock's 1Y and 5Y start stays
 * within two standard deviations of its trend.
 */
export const DEFAULT_SEED = 105;

export type UniverseAsset = {
  readonly id: string;
  readonly symbol: string;
  /** One short style, without share classes, under 24 characters. */
  readonly name: string;
  readonly assetClass: 'stock';
  readonly currency: 'USD';
  readonly precision: number;
  readonly sector: KnownSector;
  readonly sharesOutstanding: number;
  /** The price at the anchor, at the asset's precision. */
  readonly price: string;
  /** Annual volatility of the walk. */
  readonly volatility: number;
  /**
   * Annual growth of the walk's median path, in log terms; negative for a few, so long ranges show
   * losses too.
   */
  readonly trend: number;
  /** Shares traded on a typical day. */
  readonly averageDailyVolume: number;
  /** One or two factual sentences, with no rankings or figures, so they don't go out of date. */
  readonly description: string;
  /**
   * The company's icon in logos/, named with the first 8 hex digits of its SHA-256, as record 0013
   * describes; logos/SOURCES.md records where it came from.
   */
  readonly logo?: string;
};

/** Each asset's icon file, by id, for the assets that have one. */
export function logoFilesOf(universe: readonly UniverseAsset[]): ReadonlyMap<string, string> {
  const files = new Map<string, string>();
  for (const asset of universe) {
    if (asset.logo !== undefined) files.set(asset.id, asset.logo);
  }
  return files;
}

type StockDetails = Omit<UniverseAsset, 'symbol' | 'assetClass' | 'currency' | 'precision'> & {
  readonly symbol?: string;
};

function stock({ symbol, ...details }: StockDetails): UniverseAsset {
  return {
    ...details,
    symbol: symbol ?? details.id,
    assetClass: 'stock',
    currency: 'USD',
    precision: 2,
  };
}

/** 40 well-known US stocks across the 11 GICS sectors, in market-cap order at the anchor. */
export const UNIVERSE: readonly UniverseAsset[] = [
  stock({
    id: 'NVDA',
    logo: 'NVDA-7c0de131.png',
    name: 'NVIDIA Corp.',
    sector: 'technology',
    sharesOutstanding: 24_300_000_000,
    price: '191.45',
    volatility: 0.45,
    trend: 0.3,
    averageDailyVolume: 180_000_000,
    description:
      'Designs graphics processors and the systems built on them, used for gaming, data centers and training AI models.',
  }),
  stock({
    id: 'AAPL',
    logo: 'AAPL-127d4e68.png',
    name: 'Apple Inc.',
    sector: 'technology',
    sharesOutstanding: 14_800_000_000,
    price: '270.37',
    volatility: 0.25,
    trend: 0.12,
    averageDailyVolume: 50_000_000,
    description:
      'Designs the iPhone, Mac, iPad and Apple Watch, and runs services such as the App Store, iCloud and Apple Music.',
  }),
  stock({
    id: 'MSFT',
    logo: 'MSFT-f511aaca.png',
    name: 'Microsoft Corp.',
    sector: 'technology',
    sharesOutstanding: 7_430_000_000,
    price: '512.10',
    volatility: 0.22,
    trend: 0.14,
    averageDailyVolume: 20_000_000,
    description:
      'Makes Windows and Office, runs the Azure cloud, and owns LinkedIn, GitHub and Xbox.',
  }),
  stock({
    id: 'GOOGL',
    logo: 'GOOGL-5644cf70.png',
    name: 'Alphabet Inc.',
    sector: 'communication-services',
    sharesOutstanding: 12_100_000_000,
    price: '281.20',
    volatility: 0.28,
    trend: 0.15,
    averageDailyVolume: 30_000_000,
    description:
      'The parent of Google, whose businesses include Search, YouTube, Android, Google Cloud and the self-driving company Waymo.',
  }),
  stock({
    id: 'AMZN',
    logo: 'AMZN-a419c524.png',
    name: 'Amazon.com Inc.',
    sector: 'consumer-discretionary',
    sharesOutstanding: 10_700_000_000,
    price: '243.80',
    volatility: 0.3,
    trend: 0.1,
    averageDailyVolume: 40_000_000,
    description:
      'Runs an online store and marketplace, the Amazon Web Services cloud, Prime Video and the Alexa assistant.',
  }),
  stock({
    id: 'AVGO',
    logo: 'AVGO-c00c8f2e.png',
    name: 'Broadcom Inc.',
    sector: 'technology',
    sharesOutstanding: 4_720_000_000,
    price: '352.60',
    volatility: 0.42,
    trend: 0.25,
    averageDailyVolume: 20_000_000,
    description:
      'Designs chips for networking, wireless and data centers, and sells infrastructure software such as VMware.',
  }),
  stock({
    id: 'META',
    logo: 'META-4922e337.png',
    name: 'Meta Platforms Inc.',
    sector: 'communication-services',
    sharesOutstanding: 2_520_000_000,
    price: '648.35',
    volatility: 0.35,
    trend: 0.15,
    averageDailyVolume: 12_000_000,
    description:
      'Owns Facebook, Instagram, WhatsApp and Messenger, and builds mixed reality headsets and smart glasses.',
  }),
  stock({
    id: 'TSLA',
    logo: 'TSLA-b21157b7.png',
    name: 'Tesla Inc.',
    sector: 'consumer-discretionary',
    sharesOutstanding: 3_220_000_000,
    price: '438.90',
    volatility: 0.55,
    trend: 0.2,
    averageDailyVolume: 90_000_000,
    description: 'Makes electric cars, batteries for homes and power grids, and solar products.',
  }),
  stock({
    id: 'BRK-B',
    symbol: 'BRK.B',
    logo: 'BRK-B-97ab49d2.png',
    name: 'Berkshire Hathaway Inc.',
    sector: 'financials',
    sharesOutstanding: 2_160_000_000,
    price: '494.75',
    volatility: 0.16,
    trend: 0.09,
    averageDailyVolume: 4_000_000,
    description:
      'A holding company that owns businesses such as GEICO, BNSF Railway and Dairy Queen, and invests in public companies.',
  }),
  stock({
    id: 'LLY',
    logo: 'LLY-d793b450.png',
    name: 'Eli Lilly and Co.',
    sector: 'health-care',
    sharesOutstanding: 946_000_000,
    price: '1018.40',
    volatility: 0.32,
    trend: 0.2,
    averageDailyVolume: 3_500_000,
    description:
      'Develops medicines for diabetes, obesity, cancer and immunology, including Mounjaro and Zepbound.',
  }),
  stock({
    id: 'JPM',
    logo: 'JPM-4bc29209.png',
    name: 'JPMorgan Chase & Co.',
    sector: 'financials',
    sharesOutstanding: 2_750_000_000,
    price: '309.85',
    volatility: 0.22,
    trend: 0.12,
    averageDailyVolume: 9_000_000,
    description:
      'A bank serving consumers, businesses and governments through Chase, its investment bank and its asset management arm.',
  }),
  stock({
    id: 'WMT',
    logo: 'WMT-62268a34.png',
    name: 'Walmart Inc.',
    sector: 'consumer-staples',
    sharesOutstanding: 7_970_000_000,
    price: '102.45',
    volatility: 0.18,
    trend: 0.12,
    averageDailyVolume: 18_000_000,
    description:
      'Runs supermarkets and discount stores, Sam’s Club warehouses and an online marketplace.',
  }),
  stock({
    id: 'ORCL',
    logo: 'ORCL-9bb748aa.png',
    name: 'Oracle Corp.',
    sector: 'technology',
    sharesOutstanding: 2_840_000_000,
    price: '251.30',
    volatility: 0.4,
    trend: 0.18,
    averageDailyVolume: 15_000_000,
    description: 'Sells database software, business applications and Oracle Cloud Infrastructure.',
  }),
  stock({
    id: 'V',
    logo: 'V-b58de635.png',
    name: 'Visa Inc.',
    sector: 'financials',
    sharesOutstanding: 1_940_000_000,
    price: '344.10',
    volatility: 0.18,
    trend: 0.1,
    averageDailyVolume: 6_500_000,
    description:
      'Runs a payments network that connects card holders, merchants and banks, and processes their card transactions.',
  }),
  stock({
    id: 'MA',
    logo: 'MA-92a0617e.png',
    name: 'Mastercard Inc.',
    sector: 'financials',
    sharesOutstanding: 905_000_000,
    price: '561.20',
    volatility: 0.19,
    trend: 0.1,
    averageDailyVolume: 3_000_000,
    description:
      'Runs a payments network for credit, debit and prepaid cards, and offers services built on it.',
  }),
  stock({
    id: 'XOM',
    logo: 'XOM-af0eae4c.png',
    name: 'Exxon Mobil Corp.',
    sector: 'energy',
    sharesOutstanding: 4_260_000_000,
    price: '115.60',
    volatility: 0.22,
    trend: 0.06,
    averageDailyVolume: 15_000_000,
    description:
      'Explores for and produces oil and natural gas, and refines them into fuels and chemicals.',
  }),
  stock({
    id: 'NFLX',
    logo: 'NFLX-d732fc6e.png',
    name: 'Netflix Inc.',
    sector: 'communication-services',
    sharesOutstanding: 4_240_000_000,
    price: '111.95',
    volatility: 0.36,
    trend: 0.18,
    averageDailyVolume: 35_000_000,
    description:
      'Streams series, films, games and live events to subscribers, and produces much of what it shows.',
  }),
  stock({
    id: 'JNJ',
    logo: 'JNJ-ce2c2fd7.png',
    name: 'Johnson & Johnson',
    sector: 'health-care',
    sharesOutstanding: 2_410_000_000,
    price: '189.70',
    volatility: 0.16,
    trend: 0.05,
    averageDailyVolume: 7_000_000,
    description:
      'Develops prescription medicines and medical devices for surgery, orthopedics and vision care.',
  }),
  stock({
    id: 'COST',
    logo: 'COST-c5e6be10.png',
    name: 'Costco Wholesale Corp.',
    sector: 'consumer-staples',
    sharesOutstanding: 443_000_000,
    price: '935.20',
    volatility: 0.2,
    trend: 0.14,
    averageDailyVolume: 2_000_000,
    description:
      'Runs membership warehouse clubs that sell groceries, household goods and electronics in bulk, including its Kirkland Signature brand.',
  }),
  stock({
    id: 'AMD',
    logo: 'AMD-32447760.png',
    name: 'Advanced Micro Devices',
    sector: 'technology',
    sharesOutstanding: 1_620_000_000,
    price: '241.65',
    volatility: 0.5,
    trend: 0.12,
    averageDailyVolume: 45_000_000,
    description: 'Designs processors and graphics chips for PCs, game consoles and data centers.',
  }),
  stock({
    id: 'BAC',
    logo: 'BAC-462d246e.png',
    name: 'Bank of America Corp.',
    sector: 'financials',
    sharesOutstanding: 7_400_000_000,
    price: '52.30',
    volatility: 0.26,
    trend: 0.08,
    averageDailyVolume: 38_000_000,
    description:
      'A bank serving consumers and businesses, with wealth management through Merrill and an investment bank.',
  }),
  stock({
    id: 'HD',
    logo: 'HD-e2dcccf9.png',
    name: 'The Home Depot Inc.',
    sector: 'consumer-discretionary',
    sharesOutstanding: 995_000_000,
    price: '381.40',
    volatility: 0.22,
    trend: 0.08,
    averageDailyVolume: 3_500_000,
    description:
      'Sells tools, building materials and home improvement products to homeowners and contractors.',
  }),
  stock({
    id: 'PG',
    logo: 'PG-5e5fd1ca.png',
    name: 'Procter & Gamble Co.',
    sector: 'consumer-staples',
    sharesOutstanding: 2_340_000_000,
    price: '150.25',
    volatility: 0.15,
    trend: 0.05,
    averageDailyVolume: 7_000_000,
    description:
      'Makes household and personal care brands such as Tide, Pampers, Gillette and Oral-B.',
  }),
  stock({
    id: 'CVX',
    logo: 'CVX-bee8511a.png',
    name: 'Chevron Corp.',
    sector: 'energy',
    sharesOutstanding: 2_000_000_000,
    price: '154.80',
    volatility: 0.24,
    trend: 0.05,
    averageDailyVolume: 8_000_000,
    description:
      'Produces oil and natural gas, and refines and sells fuels under the Chevron and Texaco brands.',
  }),
  stock({
    id: 'UNH',
    logo: 'UNH-5d1fba07.png',
    name: 'UnitedHealth Group Inc.',
    sector: 'health-care',
    sharesOutstanding: 906_000_000,
    price: '331.80',
    volatility: 0.38,
    trend: 0.02,
    averageDailyVolume: 9_000_000,
    description:
      'Provides health insurance through UnitedHealthcare and health services through Optum.',
  }),
  stock({
    id: 'KO',
    logo: 'KO-c756e6fc.png',
    name: 'The Coca-Cola Co.',
    sector: 'consumer-staples',
    sharesOutstanding: 4_300_000_000,
    price: '69.15',
    volatility: 0.15,
    trend: 0.05,
    averageDailyVolume: 14_000_000,
    description: 'Makes and licenses drinks such as Coca-Cola, Sprite, Fanta and Minute Maid.',
  }),
  stock({
    id: 'CAT',
    logo: 'CAT-1fc6db1d.png',
    name: 'Caterpillar Inc.',
    sector: 'industrials',
    sharesOutstanding: 468_000_000,
    price: '561.90',
    volatility: 0.3,
    trend: 0.15,
    averageDailyVolume: 2_800_000,
    description: 'Makes construction and mining machinery, engines and turbines.',
  }),
  stock({
    id: 'CRM',
    logo: 'CRM-61d88d6f.png',
    name: 'Salesforce Inc.',
    sector: 'technology',
    sharesOutstanding: 955_000_000,
    price: '244.90',
    volatility: 0.33,
    trend: 0.06,
    averageDailyVolume: 7_000_000,
    description:
      'Makes cloud software for sales, customer service and marketing, along with Slack and Tableau.',
  }),
  stock({
    id: 'MCD',
    logo: 'MCD-e4c74353.png',
    name: 'McDonald’s Corp.',
    sector: 'consumer-discretionary',
    sharesOutstanding: 714_000_000,
    price: '299.60',
    volatility: 0.17,
    trend: 0.07,
    averageDailyVolume: 3_500_000,
    description: 'Runs and franchises McDonald’s restaurants.',
  }),
  stock({
    id: 'MRK',
    logo: 'MRK-90b36949.png',
    name: 'Merck & Co. Inc.',
    sector: 'health-care',
    sharesOutstanding: 2_500_000_000,
    price: '85.40',
    volatility: 0.24,
    trend: -0.02,
    averageDailyVolume: 12_000_000,
    description:
      'Develops prescription medicines and vaccines, including the cancer immunotherapy Keytruda.',
  }),
  stock({
    id: 'DIS',
    logo: 'DIS-055ca56a.png',
    name: 'The Walt Disney Co.',
    sector: 'communication-services',
    sharesOutstanding: 1_800_000_000,
    price: '112.20',
    volatility: 0.28,
    trend: 0.01,
    averageDailyVolume: 9_000_000,
    description:
      'Runs Disney’s film studios, theme parks and cruises, the Disney+ streaming service and ESPN.',
  }),
  stock({
    id: 'PEP',
    logo: 'PEP-23ded0f6.png',
    name: 'PepsiCo Inc.',
    sector: 'consumer-staples',
    sharesOutstanding: 1_370_000_000,
    price: '145.30',
    volatility: 0.17,
    trend: 0.02,
    averageDailyVolume: 7_000_000,
    description: 'Makes snacks and drinks such as Pepsi, Lay’s, Doritos, Gatorade and Quaker.',
  }),
  stock({
    id: 'LIN',
    logo: 'LIN-ccdf6c72.png',
    name: 'Linde plc',
    sector: 'materials',
    sharesOutstanding: 470_000_000,
    price: '421.35',
    volatility: 0.2,
    trend: 0.1,
    averageDailyVolume: 2_000_000,
    description:
      'Supplies industrial gases such as oxygen, nitrogen and hydrogen to factories, hospitals and labs.',
  }),
  stock({
    id: 'NEE',
    logo: 'NEE-b8de4f29.png',
    name: 'NextEra Energy Inc.',
    sector: 'utilities',
    sharesOutstanding: 2_060_000_000,
    price: '82.90',
    volatility: 0.24,
    trend: 0.04,
    averageDailyVolume: 10_000_000,
    description:
      'Generates and sells electricity, much of it from wind and solar, and owns Florida Power & Light.',
  }),
  stock({
    id: 'INTC',
    logo: 'INTC-767513f2.png',
    name: 'Intel Corp.',
    sector: 'technology',
    sharesOutstanding: 4_370_000_000,
    price: '38.45',
    volatility: 0.48,
    trend: -0.08,
    averageDailyVolume: 90_000_000,
    description:
      'Designs and manufactures processors for PCs and servers, and makes chips for other companies in its foundries.',
  }),
  stock({
    id: 'BA',
    logo: 'BA-f4e83c1b.png',
    name: 'The Boeing Co.',
    sector: 'industrials',
    sharesOutstanding: 760_000_000,
    price: '205.40',
    volatility: 0.36,
    trend: -0.03,
    averageDailyVolume: 8_000_000,
    description: 'Builds commercial airplanes and defense and space systems, and services them.',
  }),
  stock({
    id: 'PFE',
    logo: 'PFE-468ebf58.png',
    name: 'Pfizer Inc.',
    sector: 'health-care',
    sharesOutstanding: 5_690_000_000,
    price: '25.10',
    volatility: 0.24,
    trend: -0.05,
    averageDailyVolume: 40_000_000,
    description:
      'Develops prescription medicines and vaccines for cancer, immunology and infectious diseases.',
  }),
  stock({
    id: 'ADBE',
    logo: 'ADBE-119219d8.png',
    name: 'Adobe Inc.',
    sector: 'technology',
    sharesOutstanding: 420_000_000,
    price: '338.70',
    volatility: 0.32,
    trend: 0.04,
    averageDailyVolume: 3_500_000,
    description:
      'Makes software for creative work and documents, including Photoshop, Illustrator, Acrobat and Firefly.',
  }),
  stock({
    id: 'PLD',
    logo: 'PLD-fb87869d.png',
    name: 'Prologis Inc.',
    sector: 'real-estate',
    sharesOutstanding: 928_000_000,
    price: '124.60',
    volatility: 0.27,
    trend: 0.06,
    averageDailyVolume: 4_000_000,
    description: 'Owns and leases logistics warehouses and distribution centers near major cities.',
  }),
  stock({
    id: 'NKE',
    logo: 'NKE-9a015a90.png',
    name: 'Nike Inc.',
    sector: 'consumer-discretionary',
    sharesOutstanding: 1_480_000_000,
    price: '64.85',
    volatility: 0.33,
    trend: -0.06,
    averageDailyVolume: 12_000_000,
    description:
      'Designs and sells athletic footwear, apparel and equipment under the Nike, Jordan and Converse brands.',
  }),
];
