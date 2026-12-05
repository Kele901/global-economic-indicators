'use client';

import { useLocalStorage } from '../hooks/useLocalStorage';
import ThemeToggle from '../components/ThemeToggle';
import { useEffect } from 'react';
import Link from 'next/link';
import { formatLongDate } from '../lib/dates';
import { AUTHOR } from '../lib/author';
import { COUNTRY_COUNT, CORE_SOURCE_LIST, FIRST_DATA_YEAR, INDICATOR_COUNT, TOPIC_COUNT } from '../lib/siteStats';

const ABOUT_UPDATED = '2026-11-30';

export default function AboutPage() {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.classList.remove('dark');
    }
  }, [isDarkMode]);

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="max-w-4xl mx-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-2">
          <h1 className="text-3xl sm:text-4xl font-bold">About Global Economic Indicators</h1>
          <ThemeToggle isDarkMode={isDarkMode} className="mt-2" />
        </div>
        <p className={`text-sm mb-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          Last updated <time dateTime={ABOUT_UPDATED}>{formatLongDate(ABOUT_UPDATED)}</time>
        </p>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-4">Our Mission</h2>
            <p className="mb-4 text-base leading-relaxed">
              Global Economic Indicators is a free, open-access platform dedicated to making complex economic
              data accessible and understandable for everyone. We believe that informed citizens, students,
              researchers, and professionals should be able to explore and compare economic performance across
              nations without paywalls or complicated interfaces.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              Our goal is to bridge the gap between raw institutional datasets and meaningful insight. By
              combining data from the world&apos;s most trusted economic institutions with interactive
              visualisations, we empower users to discover trends, compare countries, and develop a deeper
              understanding of the global economy.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">What We Offer</h2>
            <p className="mb-4 text-base leading-relaxed">
              The platform provides a comprehensive suite of tools and dashboards that cover the full
              spectrum of macroeconomic analysis. Each feature is designed to present data in a clear,
              interactive format that supports both casual exploration and serious research.
            </p>
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              {[
                {
                  title: 'The Ledgers',
                  desc: 'Chapter-by-chapter explainers on politics, human development, inequality, defence, climate, trade, migration, AI, health, energy, labour, debt and natural resources, each built from curated institutional datasets with sources on every chart.'
                },
                {
                  title: 'Guides and Insights',
                  desc: 'Plain-English guides to the concepts behind the data, from interest rates to Kondratiev waves, and dated Insights pieces that explain what recent figures show and why they matter.'
                },
                {
                  title: 'Economic Dashboard',
                  desc: `Headline charts for policy rates, inflation, growth, unemployment, government debt and house prices, plus ${INDICATOR_COUNT} indicators across ${TOPIC_COUNT} topic pages for ${COUNTRY_COUNT} economies, with history back to ${FIRST_DATA_YEAR} where the sources have it.`
                },
                {
                  title: 'Currency Hierarchy',
                  desc: 'Analyse currency strength, central bank policy rates, reserve currency composition, real effective exchange rates, and safe-haven indicators across global markets.'
                },
                {
                  title: 'Economic Centre of Gravity',
                  desc: 'Track the GDP-weighted centre of the world economy from 1 CE to today, calculated from Maddison and World Bank data, with the history behind each shift.'
                },
                {
                  title: 'Economic Cycles',
                  desc: 'Explore historical business cycles, debt super-cycles, and financial crises through interactive timelines, maps, and comparison tools.'
                },
                {
                  title: 'Technology & Innovation',
                  desc: 'Compare R&D spending, patent applications, high-tech exports, AI development, venture capital, and digital economy metrics across countries.'
                },
                {
                  title: 'Trading Places',
                  desc: 'Analyse global trade flows, bilateral trade balances, export composition, and trade openness with detailed breakdowns by sector and partner.'
                },
                {
                  title: 'Country Comparison',
                  desc: 'Select any combination of countries and compare them side-by-side across dozens of economic metrics with interactive charts and data exports.'
                },
                {
                  title: 'Inflation Tools',
                  desc: 'Track consumer price inflation across economies and use our inflation calculator to understand the real purchasing power impact over time.'
                }
              ].map(item => (
                <div
                  key={item.title}
                  className={`p-4 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`}
                >
                  <h3 className="font-semibold mb-2">{item.title}</h3>
                  <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Our Data Sources</h2>
            <p className="mb-4 text-base leading-relaxed">
              Accuracy and reliability are foundational to our platform. We source data exclusively from
              internationally recognised institutions that maintain rigorous standards for data collection,
              verification, and publication. Below are the primary sources we draw from and how each
              contributes to the platform.
            </p>
            <div className="space-y-4">
              {[
                {
                  name: 'World Bank',
                  desc: 'The World Development Indicators database is the main source for cross-country comparisons: growth, inflation, labour markets, trade, public spending, health, education, governance and the environment, standardised across more than 200 economies.'
                },
                {
                  name: 'Bank for International Settlements (BIS)',
                  desc: 'The BIS central bank policy rate database is the primary source for interest rates, including the ECB rate for euro-area members, and its residential property price series drive the house price charts.'
                },
                {
                  name: 'International Monetary Fund (IMF)',
                  desc: 'The World Economic Outlook supplies general government gross debt for every country it covers, so debt ratios use one definition across countries. IMF projections are used only on pages that label them as projections.'
                },
                {
                  name: 'OECD',
                  desc: 'The Organisation for Economic Co-operation and Development supplies short-term and 10-year interest rates for its members, used for the term spread, and house price indices where the BIS lacks a country.'
                },
                {
                  name: 'Federal Reserve Economic Data (FRED)',
                  desc: 'Maintained by the Federal Reserve Bank of St. Louis, FRED supplies the US federal funds rate, 10-year government bond yields, and policy rates for central banks outside BIS coverage.'
                },
                {
                  name: 'WIPO',
                  desc: 'The World Intellectual Property Organization provides global patent and trademark filing statistics, which we use to track innovation activity and intellectual property trends across nations.'
                },
                {
                  name: 'ITU',
                  desc: 'The International Telecommunication Union supplies data on internet penetration, mobile subscriptions, and broadband access, forming the foundation of our digital infrastructure metrics.'
                },
                {
                  name: 'Eurostat',
                  desc: 'The statistical office of the European Union provides detailed data on EU member states, including R&D expenditure, high-tech trade, and digital economy indicators with granular breakdowns.'
                }
              ].map(source => (
                <div
                  key={source.name}
                  className={`p-4 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`}
                >
                  <h3 className="font-semibold mb-1">{source.name}</h3>
                  <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    {source.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">How It Works</h2>
            <p className="mb-4 text-base leading-relaxed">
              Every morning a scheduled job downloads the core series from {CORE_SOURCE_LIST}, checks
              them against the previous day&apos;s data, and publishes a fixed snapshot that the site is
              rebuilt from. Pages therefore load with the numbers already in them, every reader sees the
              same figures, and each dashboard states the latest year each source covers and when the
              snapshot was refreshed.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              Where live API data is unavailable or delayed, we supplement with curated fallback datasets
              compiled from official publications and reports. These fallback values are clearly sourced and
              updated periodically to reflect the latest available figures. Our technology page, for example,
              combines live World Bank data with static datasets for venture capital funding, AI patent
              filings, and startup ecosystem metrics.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              Charts are drawn with Recharts, an open-source charting library built on React and D3, and
              each one carries a text summary of its latest values for screen readers and search engines. Maps use react-simple-maps for geographic visualisations. The
              application is built with Next.js and deployed on Vercel for global performance and reliability.
            </p>
          </section>

          <section id="author" className="scroll-mt-24">
            <h2 className="text-2xl font-semibold mb-4">Who Writes This Site</h2>
            {AUTHOR.bio.map(paragraph => (
              <p key={paragraph.slice(0, 24)} className="mb-4 text-base leading-relaxed">
                {paragraph}
              </p>
            ))}
            <p className="text-base leading-relaxed">
              Questions, corrections and suggestions are welcome through the{' '}
              <Link href="/contact" className="text-blue-600 dark:text-blue-400 hover:underline">contact page</Link>.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">How We Work</h2>
            <p className="mb-4 text-base leading-relaxed">
              The site is independently written and maintained by {AUTHOR.name}. It does not take payment
              for coverage, and advertising never influences what is published or how data is presented.
            </p>
            <ul className={`list-disc pl-6 space-y-2 mb-4 text-base leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              <li>
                <strong>Sourcing.</strong> Every chart names its source and edition. We use official statistics and
                peer-reviewed research datasets, and label anything we have compiled or estimated ourselves as
                &ldquo;curated&rdquo; or &ldquo;estimate&rdquo;.
              </li>
              <li>
                <strong>Review.</strong> Curated tables are re-checked against their publishers when a new edition comes
                out. Fast-moving data, such as who leads each government, is checked at least monthly, and each page
                shows when its data was last verified.
              </li>
              <li>
                <strong>Change log.</strong> Every significant addition or correction is recorded in the{' '}
                <Link href="/changelog" className="text-blue-600 dark:text-blue-400 hover:underline">changelog</Link>.
              </li>
              <li>
                <strong>Corrections.</strong> If you spot an error, tell us through the{' '}
                <Link href="/contact" className="text-blue-600 dark:text-blue-400 hover:underline">contact page</Link>. We fix
                confirmed errors promptly and record material corrections in the changelog.
              </li>
            </ul>
            <p className="text-base leading-relaxed">
              Read the full{' '}
              <Link href="/editorial-policy" className="text-blue-600 dark:text-blue-400 hover:underline">editorial policy</Link>{' '}
              and our{' '}
              <Link href="/methodology" className="text-blue-600 dark:text-blue-400 hover:underline">methodology</Link>.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Who This Is For</h2>
            <p className="mb-4 text-base leading-relaxed">
              Global Economic Indicators serves a diverse audience. Economics students use the platform to
              supplement their coursework with real data. Journalists and analysts reference our charts for
              quick comparisons. Policy researchers explore long-term trends across countries.
              Individual investors and business professionals use the data to understand the macroeconomic
              environment in markets they operate in. Educators use our guides to introduce economic
              concepts with real-world context.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              Whether you are comparing R&amp;D spending between nations, tracking inflation trends over
              two decades, or exploring how currency strength correlates with trade balances, our platform
              is designed to make that exploration intuitive and informative.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Open and Free</h2>
            <p className="mb-4 text-base leading-relaxed">
              The platform is entirely free to use. There are no subscriptions, no premium tiers, and no
              registration required. We believe economic literacy is a public good, and access to quality
              data should not be restricted by cost. The site is supported by non-intrusive advertising
              to cover hosting and development costs.
            </p>
          </section>

          <section className={`mt-8 p-6 rounded-lg ${isDarkMode ? 'bg-blue-900/20 border border-blue-700' : 'bg-blue-50 border border-blue-200'}`}>
            <h2 className="text-xl font-semibold mb-3">Get Started</h2>
            <p className="mb-3 leading-relaxed">
              Ready to explore? Here are some good starting points:
            </p>
            <ul className="space-y-2">
              <li>
                <a href="/" className="text-blue-600 dark:text-blue-400 hover:underline">Dashboard</a> &mdash; Overview of key indicators across all tracked economies
              </li>
              <li>
                <a href="/compare" className="text-blue-600 dark:text-blue-400 hover:underline">Compare Countries</a> &mdash; Side-by-side analysis of any combination of nations
              </li>
              <li>
                <a href="/technology" className="text-blue-600 dark:text-blue-400 hover:underline">Technology &amp; Innovation</a> &mdash; R&amp;D, patents, AI, and digital economy metrics
              </li>
              <li>
                <a href="/guides/reading-economic-data" className="text-blue-600 dark:text-blue-400 hover:underline">How to Read Economic Data</a> &mdash; A beginner-friendly guide to interpreting charts and indicators
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
