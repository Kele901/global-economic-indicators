'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import GuideByline from '../../components/GuideByline';
import ThemeToggle from '../../components/ThemeToggle';
import { SRC } from '../../services/dominoCurated';
import type { Source } from '../../services/dominoCurated/types';

function Cite({ s, children }: { s: Source; children: React.ReactNode }) {
  return (
    <a
      href={s.url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-blue-600 dark:text-blue-400 underline decoration-blue-600/40 underline-offset-2 hover:decoration-blue-600"
      title={s.text}
    >
      {children}
    </a>
  );
}

const READING: Source[] = [
  SRC.lewisBeck,
  SRC.bellemare,
  SRC.arezki,
  SRC.imfEnergy,
  SRC.bbd,
  SRC.alesinaSummers,
  SRC.binder,
  SRC.neuenkirch,
  SRC.peksen,
  SRC.powellThyne,
  SRC.kim,
  SRC.alesina1996,
  SRC.collier,
  SRC.funke2016,
  SRC.funke2023,
];

export default function PoliticalEconomyGuide() {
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

  const sec = isDarkMode ? 'text-gray-300' : 'text-gray-700';
  const box = `p-4 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`;
  const link = 'text-blue-600 dark:text-blue-400 underline decoration-blue-600/40 underline-offset-2 hover:decoration-blue-600';

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="max-w-4xl mx-auto p-6 sm:p-8">
        <div className="flex justify-between items-center gap-4 mb-4">
          <Link href="/guides" className={`${link} text-sm`}>&larr; All Guides</Link>
          <ThemeToggle isDarkMode={isDarkMode} />
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold mb-4">How Economics and Politics Cause Each Other</h1>
        <GuideByline slug="political-economy-cause-and-effect" isDarkMode={isDarkMode} />
        <p className={`text-sm mb-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          What the research says about the links behind the{' '}
          <Link href="/domino-ledger" className={link}>Domino Ledger</Link>: inflation and the ballot box, food prices and protest, uncertainty and
          markets, central bank independence, sanctions, coups and the politics that follows financial crises.
        </p>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-4">Two directions, one chain</h2>
            <p className="mb-4 text-base leading-relaxed">
              Economic shocks change politics: a jump in prices can cost a government its majority, and a food price spike can fill the streets.
              Political shocks change the economy too: a coup, a sanctions package or an unfunded budget can move a currency within hours. Most
              real episodes run in both directions at once. Sri Lanka&apos;s 2022 collapse began with tax cuts and a fertiliser ban, ran through a
              currency crisis and a default, and ended with a president fleeing the country and an IMF programme.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              None of these links is a law. Each one holds on average, under some conditions, with exceptions. The useful questions are how the
              link works, how long it takes, how strong the evidence is, which kinds of country it applies to, and where it failed to happen.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">The economy and the ballot box</h2>
            <p className="mb-4 text-base leading-relaxed">
              Economic voting is one of the best-established findings in political science: when growth is weak, unemployment is rising or
              prices are climbing, voters punish the party in charge (<Cite s={SRC.lewisBeck}>Lewis-Beck and Stegmaier</Cite>). The punishment is
              larger when it is clear who is responsible, as under a single-party government, and smaller when blame is shared across a coalition.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              Governing parties also lose votes in ordinary times, simply from being in office. The inflation surge after 2021 made that cost of
              ruling unusually steep. Across the national elections since 2020 that the Politics Ledger can match, the governing party lost vote
              share at 26 of 45, including a fall of almost 20 points for the UK Conservatives in 2024. In today&apos;s democracies since 1995,
              governing parties lost 8.5 points on average where the misery index (inflation plus unemployment) had risen by more than 2 points in
              the three years before the vote, against less than 1 point where it had fallen by as much.
            </p>
            <div className={box}>
              <h3 className="font-semibold mb-1">Where it doesn&apos;t apply</h3>
              <p className={`text-sm leading-relaxed ${sec}`}>
                In an autocracy there may be no competitive election to lose, so the same economic pain is more likely to surface as protests,
                repression or a split inside the ruling group. The regime type decides which domino falls next.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Food, fuel and the street</h2>
            <p className="mb-4 text-base leading-relaxed">
              Rising food prices are associated with more social unrest, most clearly in poorer countries where food takes a large share of
              household budgets (<Cite s={SRC.bellemare}>Bellemare</Cite>). In low-income countries, food price spikes have also been followed by
              weaker democratic institutions and more anti-government demonstrations (<Cite s={SRC.arezki}>Arezki and Brückner</Cite>). The 2007–08
              and 2010–11 price spikes both coincided with waves of protest, the second with the Arab Spring.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              Cutting fuel subsidies is one of the riskiest reforms a government can make, because the price rise is immediate, visible and felt by
              everyone at once. The IMF&apos;s review of reforms found that they succeed more often when they are phased in, explained in advance and
              paired with cash support for poorer households (<Cite s={SRC.imfEnergy}>IMF 2013</Cite>). Kazakhstan&apos;s doubling of the
              liquefied gas price in January 2022 set off nationwide protests within days; the cap was restored and the government resigned.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              Most price spikes pass without upheaval. Governments that cushion prices, credible opposition channels and strong social safety nets
              all make the step from hardship to unrest less likely.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Uncertainty and the markets</h2>
            <p className="mb-4 text-base leading-relaxed">
              Political events move markets through uncertainty. The Economic Policy Uncertainty index counts how often newspapers mention
              economic policy uncertainty; spikes in it are followed by lower investment, hiring and output, as firms wait to see what happens (
              <Cite s={SRC.bbd}>Baker, Bloom and Davis</Cite>). The biggest spikes on record are political: the Brexit vote, debt-ceiling
              standoffs, elections and trade wars. The global index hit its highest reading in April 2025, when the United States announced
              sweeping tariffs.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              Bond markets react fastest. When the UK government announced unfunded tax cuts in September 2022, long-dated gilt yields jumped by
              more than a percentage point in days and the pound hit a record low. Within weeks the chancellor had been sacked, the tax cuts
              reversed and the prime minister replaced.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Who controls the money</h2>
            <p className="mb-4 text-base leading-relaxed">
              A government facing an election is tempted to push for lower interest rates or to have the central bank pay for its spending.
              Central bank independence is the institutional guard against that temptation. Rich countries with more independent central banks
              had lower inflation from the 1950s to the 1980s, with no loss of growth (
              <Cite s={SRC.alesinaSummers}>Alesina and Summers</Cite>), and more recent evidence links political pressure on central banks to
              higher inflation later (<Cite s={SRC.binder}>Binder</Cite>).
            </p>
            <div className={box}>
              <h3 className="font-semibold mb-1">A recent test</h3>
              <p className={`text-sm leading-relaxed ${sec}`}>
                Türkiye cut interest rates while inflation was rising in 2021 and 2022, after repeated changes of central bank governor. Inflation
                passed 80% and the lira lost most of its value before a new economic team raised rates sharply from 2023.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Sanctions</h2>
            <p className="mb-4 text-base leading-relaxed">
              Sanctions reliably hurt the target&apos;s economy. One study found UN sanctions cut growth by more than 2 percentage points a year
              while they last, and US sanctions by roughly half a point to a point (<Cite s={SRC.neuenkirch}>Neuenkirch and Neumeier</Cite>). They
              change the targeted policy much less often. Regimes under sanctions tend to survive by shifting the pain onto their opponents, and
              sanctions are associated with worse, not better, democratic freedoms (<Cite s={SRC.peksen}>Peksen and Drury</Cite>).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Coups, conflict and growth</h2>
            <p className="mb-4 text-base leading-relaxed">
              Coups both follow and cause weak economies. Economic shocks raise the risk of a coup attempt (<Cite s={SRC.kim}>Kim</Cite>), and
              political instability, including coups, is followed by lower growth (<Cite s={SRC.alesina1996}>Alesina and others</Cite>). Because
              the causation runs both ways, a simple before-and-after chart overstates the damage a coup does. A coup also makes another coup more
              likely, which is why they cluster: the{' '}
              <Cite s={SRC.powellThyne}>Powell and Thyne</Cite> dataset records a run of attempts across the Sahel and West Africa since 2020,
              after two decades of decline.
            </p>
            <p className="mb-4 text-base leading-relaxed">
              Civil wars do the most lasting damage. A typical civil war lowers growth by about 2 percentage points a year while it lasts, and the
              economy takes years to recover after the fighting stops (<Cite s={SRC.collier}>Collier</Cite>).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Crises and populism</h2>
            <p className="mb-4 text-base leading-relaxed">
              Financial crises leave a political mark that ordinary recessions do not. Across 140 years of data, the vote share of far-right
              parties rose by about 30% on average in the five years after a financial crisis, and governing majorities shrank (
              <Cite s={SRC.funke2016}>Funke, Schularick and Trebesch</Cite>). The arrow then runs back the other way: a later study by the same
              authors found that GDP per capita was more than 10% lower 15 years after a populist leader took office than in comparable countries (
              <Cite s={SRC.funke2023}>Funke, Schularick and Trebesch</Cite>).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Reading cause and effect responsibly</h2>
            <ul className={`list-disc ml-6 space-y-2 text-base leading-relaxed ${sec}`}>
              <li><strong>Correlation is not causation.</strong> A war can raise food prices and cause unrest at the same time, without one causing the other.</li>
              <li><strong>Watch for reverse causation.</strong> Slow growth makes coups more likely, and coups slow growth; a chart can&apos;t tell which came first.</li>
              <li><strong>A chain is only as strong as its weakest link.</strong> Three well-evidenced steps joined by one disputed step make a disputed chain.</li>
              <li><strong>Check the regime.</strong> The same shock runs through elections in a democracy and through protests or the army in an autocracy.</li>
              <li><strong>Look for the dominoes that stayed standing.</strong> Survivor bias makes the famous collapses look inevitable; most shocks are absorbed.</li>
            </ul>
          </section>

          <div className={`rounded-lg p-4 sm:p-5 ${isDarkMode ? 'bg-emerald-900/20 border border-emerald-700' : 'bg-emerald-50 border border-emerald-200'}`}>
            <h2 className={`text-sm font-semibold uppercase tracking-wide mb-2 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>Key Takeaways</h2>
            <ul className={`text-sm space-y-1.5 ${sec}`}>
              <li>&bull; Voters punish governments for inflation and unemployment, most clearly when responsibility is clear.</li>
              <li>&bull; Food and fuel price spikes raise the risk of unrest, mainly in poorer countries, but most pass without upheaval.</li>
              <li>&bull; Political uncertainty is followed by lower investment and hiring; bond markets react within days.</li>
              <li>&bull; Independent central banks are associated with lower inflation; political pressure on them with higher inflation.</li>
              <li>&bull; Sanctions damage economies far more reliably than they change policies.</li>
              <li>&bull; Coups and economic weakness feed each other, and financial crises push voters towards the extremes.</li>
            </ul>
          </div>

          <section className={`p-6 rounded-lg ${isDarkMode ? 'bg-blue-900/20 border border-blue-700' : 'bg-blue-50 border border-blue-200'}`}>
            <h2 className="text-xl font-semibold mb-3">Explore on the platform</h2>
            <p className={`mb-4 text-base leading-relaxed ${sec}`}>
              The Domino Ledger maps these links between 36 economic and political factors, with the evidence and counterexamples for each, step-by-step
              dominoes and 16 case studies.
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Link href="/domino-ledger" className={`${link} font-semibold`}>Open the Domino Ledger &rarr;</Link>
              <Link href="/domino-ledger?domino=oil-collapse" className={link}>Watch an oil price collapse play out</Link>
              <Link href="/domino-ledger?case=uk-2022" className={link}>The UK mini-budget, 2022</Link>
              <Link href="/politics-ledger" className={link}>Politics Ledger</Link>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Further reading</h2>
            <ul className={`text-sm space-y-1.5 ${sec}`}>
              {READING.map(s => (
                <li key={s.text}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className={link}>{s.text}</a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
