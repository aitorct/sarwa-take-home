# Logo sources

Where each company icon in this folder came from, as [record 0013](../../../docs/decisions/0013-company-logos.md) describes. All were retrieved on 2026-11-28. The logos identify the companies and belong to their owners; the prices the app shows beside them are simulated.

- **A company's own square icon,** the touch or app icon its website serves, is used as served, scaled to 256 × 256 pixels.
- **Every other mark** is the company's logo as published, found on its website or, where the website serves no usable icon, through Google Images. It is placed unchanged on white and scaled so its farthest point sits on the central safe circle, 70% of the width, so every logo shows at the same proportion in the app's circle.
- **Every file** is an opaque 8-bit RGB PNG named with the first 8 hex digits of its SHA-256, so a changed logo gets a new URL. The server's tests check both.

| Asset | File | Source | Found on | Original | Treatment |
|---|---|---|---|---|---|
| NVDA | `NVDA-7c0de131.png` | <https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/nvidia.png> | dashboard-icons (github.com/homarr-labs/dashboard-icons) | 774 × 512 px PNG | Mark centered on white inside the safe circle |
| AAPL | `AAPL-127d4e68.png` | <https://commons.wikimedia.org/wiki/File:Apple_logo_black.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| MSFT | `MSFT-f511aaca.png` | <https://news.microsoft.com/source/wp-content/uploads/2022/10/cropped-Microsoft_logo.svg_-300x300-1.png> | Company newsroom, icon | 300 px PNG | Mark centered on white inside the safe circle |
| GOOGL | `GOOGL-5644cf70.png` | <https://static.wikia.nocookie.net/logopedia/images/e/e7/Alphabet_Inc_icon.svg> | Logopedia; matches the red favicon abc.xyz serves | 576 px WebP rendering | Mark centered on white inside the safe circle |
| AMZN | `AMZN-a419c524.png` | <https://www.aboutamazon.com/_next/static/media/apple-touch-icon.706b1b87.png> | Company website, touch icon | 180 px PNG | As served, scaled to 256 px |
| AVGO | `AVGO-c00c8f2e.png` | <https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/broadcom.png> | dashboard-icons (github.com/homarr-labs/dashboard-icons) | 512 px PNG | Mark centered on white inside the safe circle |
| META | `META-4922e337.png` | <https://www.meta.com/apple-touch-icon.png> | Company website, touch icon | 192 px WEBP | As served, scaled to 256 px |
| TSLA | `TSLA-b21157b7.png` | <https://www.tesla.com/themes/custom/tesla_frontend/assets/favicons/favicon-196x196.png> | Company website, icon | 196 px PNG | Mark centered on white inside the safe circle |
| BRK-B | `BRK-B-97ab49d2.png` | <https://graphicdesignergeeks.com/wp-content/uploads/2024/05/Berkshire-Hathaway-1-1080x628.jpg> | Graphic Designer Geeks; the "Berkshire Hathaway Inc." wordmark | 1080 × 628 px JPEG | Mark centered on white inside the safe circle |
| LLY | `LLY-d793b450.png` | <https://www.lilly.com/icon-512x512.png> | Company website, icon | 512 px PNG | Mark centered on white inside the safe circle |
| JPM | `JPM-4bc29209.png` | <https://www.jpmorganchase.com/etc.clientlibs/cws/clientlibs/clientlib-base/resources/jpmc/images/jpmc-favicon-152.png> | Company website, touch icon | 152 px PNG | As served, scaled to 256 px |
| WMT | `WMT-62268a34.png` | <https://stock.walmart.com/_assets/_ad811fbebaa93c5abb0a97787add62e4/walmart/files/theme/images/favicons/android-chrome-192x192.png> | Company investor site, web app icon | 192 px PNG | Mark centered on white inside the safe circle |
| ORCL | `ORCL-9bb748aa.png` | <https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/oracle.png> | dashboard-icons (github.com/homarr-labs/dashboard-icons) | 819 × 512 px PNG | Mark centered on white inside the safe circle |
| V | `V-b58de635.png` | <https://commons.wikimedia.org/wiki/File:Visa_Inc._logo_%282021%E2%80%93present%29.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| MA | `MA-92a0617e.png` | <https://commons.wikimedia.org/wiki/File:Mastercard_2019_logo.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| XOM | `XOM-af0eae4c.png` | <https://d1io3yog0oux5.cloudfront.net/_463485e5791e41558358bcb634c8302c/exxonmobil/files/theme/images/favicons/android-chrome-192x192.png> | Company investor site, icon | 192 px PNG | Mark centered on white inside the safe circle |
| NFLX | `NFLX-d732fc6e.png` | <https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/netflix.png> | dashboard-icons (github.com/homarr-labs/dashboard-icons) | 282 × 512 px PNG | Mark centered on white inside the safe circle |
| JNJ | `JNJ-ce2c2fd7.png` | <https://commons.wikimedia.org/wiki/File:JNJ_Logo_New.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| COST | `COST-c5e6be10.png` | <https://www.costco.com/apple-touch-icon.png> | Company website, touch icon | 152 px PNG | Mark centered on white inside the safe circle |
| AMD | `AMD-32447760.png` | <https://d1io3yog0oux5.cloudfront.net/_fb337b289c112497a74b3d12c3cd2b8e/amd/files/theme/images/favicons/android-chrome-192x192.png> | Company investor site, web app icon | 192 px PNG | Mark centered on white inside the safe circle |
| BAC | `BAC-462d246e.png` | <https://www.bankofamerica.com/homepage/spa-assets/images/assets-images-global-favicon-android-chrome-192x192-CSXafb7d716.png> | Company website, icon | 192 px PNG | Mark centered on white inside the safe circle |
| HD | `HD-e2dcccf9.png` | <https://commons.wikimedia.org/wiki/File:The_Home_Depot_logo.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| PG | `PG-5e5fd1ca.png` | <https://us.pg.com/assets/favicons/apple-touch-icon.png> | Company website, touch icon | 180 px PNG | As served, scaled to 256 px |
| CVX | `CVX-bee8511a.png` | <https://commons.wikimedia.org/wiki/File:Chevron_Logo.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| UNH | `UNH-5d1fba07.png` | <https://commons.wikimedia.org/wiki/File:UnitedHealth_Group_logo.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| KO | `KO-c756e6fc.png` | <https://static-p58902-e658605.adobeaemcloud.com/0de0f3c7222d6628ac472f2ee57daa1b9c356ae807c93c786823452fa5edaa4f/resources/favicons/apple-touch-icon.png> | Company website, touch icon | 180 px PNG | As served, scaled to 256 px |
| CAT | `CAT-1fc6db1d.png` | <https://commons.wikimedia.org/wiki/File:Caterpillar_logo.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| CRM | `CRM-61d88d6f.png` | <https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/salesforce.png> | dashboard-icons (github.com/homarr-labs/dashboard-icons) | 728 × 512 px PNG | Mark centered on white inside the safe circle |
| MCD | `MCD-e4c74353.png` | <https://commons.wikimedia.org/wiki/File:McDonald%27s_Golden_Arches.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| MRK | `MRK-90b36949.png` | <https://www.merck.com/wp-content/themes/cex-wpvip-mhh-mhh2-mcc-theme/images/apple-touch-icon.png> | Company website, touch icon | 180 px PNG | Mark centered on white inside the safe circle |
| DIS | `DIS-055ca56a.png` | <https://thewaltdisneycompany.com/app/uploads/2026/01/icon-512x512-1.png> | Company website, icon | 512 px PNG | As served, scaled to 256 px |
| PEP | `PEP-23ded0f6.png` | <https://commons.wikimedia.org/wiki/File:PepsiCo_%282025%2C_wordmark%29.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| LIN | `LIN-ccdf6c72.png` | <https://commons.wikimedia.org/wiki/File:Linde_plc_logo.png> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| NEE | `NEE-b8de4f29.png` | <https://commons.wikimedia.org/wiki/File:NextEra_Energy_logo_%281%29.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| INTC | `INTC-767513f2.png` | <https://commons.wikimedia.org/wiki/File:Intel_logo_2023.svg> | Wikimedia Commons, the logo on its Wikipedia article | 960 px wide PNG rendering | Mark centered on white inside the safe circle |
| BA | `BA-f4e83c1b.png` | <https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/boeing.png> | dashboard-icons (github.com/homarr-labs/dashboard-icons) | 622 × 512 px PNG | Mark centered on white inside the safe circle |
| PFE | `PFE-468ebf58.png` | <https://www.pfizer.com/profiles/pfecpfizercomus_profile/themes/pfecpfizercomus/favicons/android-chrome-512x512.png> | Company website, web app icon | 512 px PNG | As served, scaled to 256 px |
| ADBE | `ADBE-119219d8.png` | <https://www.adobe.com/apple-touch-icon.png> | Company website, touch icon | 180 px PNG | As served, scaled to 256 px |
| PLD | `PLD-fb87869d.png` | <https://d1io3yog0oux5.cloudfront.net/_2f71b6cf6e18330419658592dc51d401/prologis/files/theme/images/favicons/android-chrome-192x192.png> | Company investor site, web app icon | 192 px PNG | Mark centered on white inside the safe circle |
| NKE | `NKE-9a015a90.png` | <https://www.nike.ae/on/demandware.static/Sites-Nike_AE-Site/-/default/dw744ea690/favicons/android-icon-128x128.png> | Company website, icon | 192 px PNG | As served, scaled to 256 px |
