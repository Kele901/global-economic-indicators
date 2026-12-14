import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';
import Navbar from './components/Navbar';
import SiteChrome from './components/SiteChrome';
import ThemeProvider from './components/ThemeProvider';
import CommandPalette from './components/CommandPalette';
import RouteTracker from './components/RouteTracker';
import HashAnchorScroll from './components/HashAnchorScroll';
import CitationDropdown from './components/CitationDropdown';
import SocialShareMenu from './components/SocialShareMenu';
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, absoluteUrl } from './lib/site';
import { COUNTRY_COUNT, INDICATOR_COUNT } from './lib/siteStats';
import { AUTHOR } from './lib/author';
import { LEARN_BANNER_KEY } from './lib/learnBanner';

const inter = Inter({ subsets: ['latin'] });

// EEA members plus the UK and Switzerland: where Consent Mode starts denied.
const CONSENT_REGIONS = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
];

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `Global Economic Indicators | ${INDICATOR_COUNT} indicators for ${COUNTRY_COUNT} economies`,
  description: SITE_DESCRIPTION,
  keywords: 'economic indicators, interest rates, inflation, GDP growth, government debt, unemployment, house prices, world bank data, imf data, bis policy rates, economic analysis',
  authors: [{ name: AUTHOR.name, url: absoluteUrl(AUTHOR.url) }],
  creator: AUTHOR.name,
  publisher: SITE_NAME,
  robots: 'index, follow',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    title: 'Global Economic Indicators',
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Global Economic Indicators',
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="light">
      <head>
        {/*
          Google tag (gtag.js) — one copy on every page via this root layout.
          Consent Mode defaults: denied in the EEA, UK and Switzerland until
          Google's certified consent message records a choice, granted
          elsewhere. The CMP sends the consent update itself.
        */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-8XQK4Z8QH6" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500,region:${JSON.stringify(CONSENT_REGIONS)}});gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});gtag('js',new Date());gtag('config','G-8XQK4Z8QH6');`,
          }}
        />
        <meta charSet="utf-8" />
        {/*
          Theme, applied before the browser paints.

          Every page holds `isDarkMode` in localStorage via useLocalStorage,
          which cannot read storage until the React tree mounts. Without this
          script a returning dark-mode reader gets one white frame on every
          navigation. Kept as a raw inline script rather than next/script so
          it is guaranteed to run before first paint, and wrapped in try/catch
          because storage access throws outright in some privacy modes. It also
          hides the homepage Learn banner for readers who dismissed it, so the
          server-rendered banner never flashes and then collapses.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('isDarkMode');var d=s==='true';var r=document.documentElement;r.setAttribute('data-theme',d?'dark':'light');if(d){r.classList.add('dark')}if(localStorage.getItem('${LEARN_BANNER_KEY}')){r.classList.add('learn-banner-dismissed')}}catch(e){}})();`,
          }}
        />
        <meta name="google-adsense-account" content="ca-pub-1726759813423594" />
        {/* After the Consent Mode defaults above: Google's certified CMP (the AdSense
            "European regulations" message) reads them and serves non-personalised ads
            until a visitor in a regulated region agrees. */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1726759813423594"
          crossOrigin="anonymous"
        />
      </head>
      <body className={`${inter.className} min-h-screen`}>
        <ThemeProvider>
          <div className="flex flex-col min-h-screen">
            <SiteChrome>
              <Navbar />
            </SiteChrome>

            <main className="flex-grow">
              {children}
            </main>

            <SiteChrome>
            <footer className="bg-gray-50 dark:bg-gray-800 mt-8 sm:mt-12 transition-colors duration-200">
              <div className="max-w-5xl mx-auto py-6 sm:py-8 px-3 sm:px-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white transition-colors duration-200">About Us</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed transition-colors duration-200 mb-3">
                      Free charts and plain-English explainers covering {INDICATOR_COUNT} economic
                      indicators for {COUNTRY_COUNT} economies, refreshed daily from official sources.
                    </p>
                    <div className="flex flex-col items-start text-xs sm:text-sm [&>a]:py-1">
                      <a href="/about" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">About</a>
                      <a href="/contact" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">Contact</a>
                      <a href="/methodology" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">Methodology</a>
                      <a href="/editorial-policy" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">Editorial Policy</a>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white transition-colors duration-200">Guides</h3>
                    <div className="flex flex-col items-start text-xs sm:text-sm [&>a]:py-1">
                      <a href="/insights" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200 font-medium">Insights: latest analysis</a>
                      <a href="/guides/reading-economic-data" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">How to Read Economic Data</a>
                      <a href="/guides/understanding-interest-rates" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">Understanding Interest Rates</a>
                      <a href="/guides/inflation-guide" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">Understanding Inflation</a>
                      <a href="/guides/how-central-banks-work" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">How Central Banks Work</a>
                      <a href="/glossary" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">Glossary</a>
                      <a href="/guides" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200 font-medium mt-1">View All Guides &rarr;</a>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white transition-colors duration-200">Data Sources</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed transition-colors duration-200">
                      Data sourced from the World Bank, IMF, FRED, OECD, WIPO, ITU,
                      Eurostat, and the Bank for International Settlements.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-white transition-colors duration-200">Legal</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed transition-colors duration-200 mb-3">
                      © {new Date().getFullYear()} Global Economic Indicators.
                      Google Analytics and AdSense use cookies; visitors in the UK and EEA choose through Google&apos;s consent message.
                    </p>
                    <div className="flex flex-col items-start text-xs sm:text-sm [&>a]:py-1">
                      <a href="/privacy" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">Privacy Policy</a>
                      <a href="/terms" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">Terms of Service</a>
                      <a href="/disclaimer" className="text-blue-600 dark:text-blue-400 hover:underline transition-colors duration-200">Disclaimer</a>
                    </div>
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CitationDropdown />
                    <SocialShareMenu subject="page" align="left" placement="up" />
                  </div>
                </div>
                <div className="mt-4 text-center text-xs text-gray-500 dark:text-gray-400 transition-colors duration-200">
                  Written and built by{' '}
                  <a href={AUTHOR.url} className="hover:underline">{AUTHOR.name}</a>
                </div>
              </div>
            </footer>
            </SiteChrome>
          </div>
          <CommandPalette />
          <RouteTracker />
          <HashAnchorScroll />
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
} 