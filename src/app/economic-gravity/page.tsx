import Link from 'next/link';
import GravityMap from '../components/GravityMap';
import RegionShareCharts from '../components/RegionShareCharts';
import SocialShareMenu from '../components/SocialShareMenu';
import ThemeToggle from '../components/ThemeToggle';
import {
  ANALYSIS_PERIODS,
  GRAVITY_ERAS,
  ILLUSTRATIVE_SHARES,
  asiaReturnText,
  historyTakeaways,
  type AnalysisPeriod,
  type Source,
} from '../data/gravityEras';
import { AUTHOR } from '../lib/author';
import { formatLongDate } from '../lib/dates';
import {
  CONTINENTS,
  CONTINENT_COLORS,
  GRAVITY,
  formatCoord,
  formatKm as km,
  kmBetween,
  latestPoint,
  latestShares,
  leader,
  pctText,
  periodStats,
  placeName,
  pointIn,
  sharesIn,
  yearLabel,
  type PeriodStats,
  type ShareRow,
} from '../lib/gravity';
import { slugify } from '../lib/share';
import { GravityInfo, GravityRelated } from './GravityIslands';
import HistoryControls from './HistoryControls';

const KEY_YEARS = [1, 1000, 1500, 1700, 1820, 1870, 1900, 1950, 1980, 2000, GRAVITY.extendedThrough];

const card = 'rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-700 dark:bg-gray-800';
const h2 = 'text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100';
const body = 'text-sm sm:text-base leading-relaxed text-gray-700 dark:text-gray-300';
const link = 'text-blue-700 underline hover:no-underline dark:text-blue-400';

const HISTORY_ID = 'history-periods';

function SectionHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <h2 id={slugify(title)} className={`${h2} scroll-mt-24`}>
        {title}
      </h2>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

function CalculationDiagram() {
  // Three economies on a circle of radius 95, weighted 3, 2 and 4; `mean` is
  // their weighted average and `surface` its projection onto the circle.
  const o = { x: 150, y: 140 };
  const countries = [
    { x: 63.9, y: 180.1, r: 10, label: 'A', lx: 44, ly: 196 },
    { x: 109.9, y: 53.9, r: 8, label: 'B', lx: 92, ly: 44 },
    { x: 241.8, y: 115.4, r: 12, label: 'C', lx: 259, ly: 112 },
  ];
  const mean = { x: 153.2, y: 123.3 };
  const surface = { x: 167.9, y: 46.7 };
  return (
    <figure>
    <svg viewBox="20 20 290 225" className="h-auto w-full" role="img" aria-labelledby="cog-diagram-title">
      <title id="cog-diagram-title">
        Three economies on the Earth&apos;s surface, sized by GDP. Their weighted average lies inside the Earth and is
        projected outward to the surface to give the centre of gravity.
      </title>
      <circle cx={o.x} cy={o.y} r={95} className="fill-sky-50 stroke-gray-400 dark:fill-slate-900 dark:stroke-gray-500" strokeWidth={1.5} />
      <line x1={o.x} y1={o.y} x2={surface.x} y2={surface.y} className="stroke-gray-500 dark:stroke-gray-400" strokeWidth={1.2} strokeDasharray="4 3" />
      {countries.map(c => (
        <g key={c.label}>
          <line x1={c.x} y1={c.y} x2={mean.x} y2={mean.y} className="stroke-gray-300 dark:stroke-gray-600" strokeWidth={1} />
          <circle cx={c.x} cy={c.y} r={c.r} className="fill-orange-400/80 stroke-white dark:stroke-slate-900" strokeWidth={1.5} />
        </g>
      ))}
      <circle cx={o.x} cy={o.y} r={2.5} className="fill-gray-500 dark:fill-gray-400" />
      <circle cx={mean.x} cy={mean.y} r={4} className="fill-gray-900 dark:fill-gray-100" />
      <circle cx={surface.x} cy={surface.y} r={5.5} className="fill-blue-600 stroke-white dark:fill-blue-400 dark:stroke-slate-900" strokeWidth={1.5} />
      <g className="fill-gray-800 dark:fill-gray-200" style={{ fontSize: 12 }}>
        {countries.map(c => (
          <text key={c.label} x={c.lx} y={c.ly} fontWeight={600}>
            {c.label}
          </text>
        ))}
        <text x={o.x - 8} y={o.y + 18} textAnchor="end">O</text>
        <text x={mean.x + 9} y={mean.y + 15} fontWeight={600}>M</text>
        <text x={surface.x + 9} y={surface.y - 8} fontWeight={600} className="fill-blue-700 dark:fill-blue-300">G</text>
      </g>
    </svg>
      <figcaption className="mt-2 space-y-1 text-sm text-gray-600 dark:text-gray-400">
        <p><strong className="text-gray-900 dark:text-gray-100">A, B, C</strong>: economies, sized by GDP</p>
        <p><strong className="text-gray-900 dark:text-gray-100">M</strong>: their weighted average, inside the Earth</p>
        <p><strong className="text-gray-900 dark:text-gray-100">G</strong>: M pushed out from the Earth&apos;s centre (O) to the surface: the centre of gravity</p>
      </figcaption>
    </figure>
  );
}

function ShareTable() {
  const rows = KEY_YEARS.map(y => ({ share: sharesIn(y)!, point: pointIn(y)! }));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <caption className="sr-only">Share of world output by continent and position of the centre of gravity in key years</caption>
        <thead>
          <tr className="border-b border-gray-200 text-gray-900 dark:border-gray-700 dark:text-gray-100">
            <th scope="col" className="py-2 pr-3 font-semibold">Year</th>
            {CONTINENTS.map(c => (
              <th key={c} scope="col" className="px-2 py-2 text-right font-semibold">
                <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CONTINENT_COLORS[c] }} aria-hidden />
                {c}
              </th>
            ))}
            <th scope="col" className="py-2 pl-4 font-semibold">Centre of gravity nearest</th>
          </tr>
        </thead>
        <tbody className="text-gray-700 dark:text-gray-300">
          {rows.map(({ share, point }) => {
            const top = leader(share).continent;
            return (
              <tr key={share.year} className="border-b border-gray-100 last:border-0 dark:border-gray-700/60">
                <th scope="row" className="py-2 pr-3 font-medium text-gray-900 dark:text-gray-100">
                  {share.year < 1000 ? `${share.year} CE` : share.year}
                </th>
                {CONTINENTS.map(c => (
                  <td key={c} className={`px-2 py-2 text-right tabular-nums ${c === top ? 'font-semibold text-gray-900 dark:text-gray-100' : ''}`}>
                    {share[c] < 1 ? '<1' : Math.round(share[c])}%
                  </td>
                ))}
                <td className="py-2 pl-4">
                  {placeName(point.nearest.place)} ({km(point.nearest.km)})
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const shareList = (row: ShareRow, continents: readonly (typeof CONTINENTS)[number][] = CONTINENTS) =>
  continents.map(c => `${c} ${row[c] < 1 ? '<1%' : pctText(row[c])}`).join(', ');

function dataLine(stats: PeriodStats): string {
  const { start, end } = stats;
  if (!start) {
    const top = [...CONTINENTS].sort((a, b) => end.share[b] - end.share[a]).slice(0, 3);
    return `No GDP estimates before 1 CE. In 1 CE: ${shareList(end.share, top)}.`;
  }
  const movers = [...CONTINENTS]
    .sort((a, b) => Math.abs(end.share[b] - start.share[b]) - Math.abs(end.share[a] - start.share[a]))
    .slice(0, 2)
    .map(c => `${c} ${pctText(start.share[c])} to ${pctText(end.share[c])}`);
  return `${start.share.year}–${end.share.year}: ${movers.join(', ')}; the centre moved ${km(stats.km!)} ${stats.direction}.`;
}

function PeriodShareBars({ stats }: { stats: PeriodStats }) {
  const rows = [stats.start, stats.end].flatMap(r => (r ? [r.share] : []));
  const labelWidth = 56, barWidth = 300, rowHeight = 26;
  return (
    <svg
      viewBox={`0 0 ${labelWidth + barWidth} ${rows.length * rowHeight}`}
      className="mt-3 h-auto w-full max-w-md"
      role="img"
      aria-label={`Share of world output: ${rows.map(r => `${yearLabel(r.year)}: ${shareList(r)}`).join('; ')}`}
    >
      {rows.map((row, i) => {
        const total = CONTINENTS.reduce((s, c) => s + row[c], 0);
        let x = labelWidth;
        return (
          <g key={row.year}>
            <text x={0} y={i * rowHeight + 15} className="fill-gray-700 dark:fill-gray-300" style={{ fontSize: 12, fontWeight: 600 }}>
              {yearLabel(row.year)}
            </text>
            {CONTINENTS.map(c => {
              const w = (row[c] / total) * barWidth;
              const rect = <rect key={c} x={x} y={i * rowHeight + 3} width={w} height={16} fill={CONTINENT_COLORS[c]} />;
              x += w;
              return rect;
            })}
          </g>
        );
      })}
    </svg>
  );
}

function SourceList({ title, sources }: { title: string; sources: Source[] }) {
  if (sources.length === 0) return null;
  return (
    <div>
      <h5 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h5>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-600 dark:text-gray-400">
        {sources.map(s => (
          <li key={s.text}>
            {s.text}
            {s.url && (
              <>
                {' '}
                <a className={link} href={s.url}>
                  Link
                  <span className="sr-only">: {s.text}</span>
                </a>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function HistoryPeriod({ period, open }: { period: AnalysisPeriod; open: boolean }) {
  const stats = periodStats(period.startYear, period.endYear);
  const era = GRAVITY_ERAS.find(e => e.year === period.mapEra);
  return (
    <details id={period.slug} open={open} className="group scroll-mt-24 rounded-xl border border-gray-200 dark:border-gray-700">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/40 sm:p-5">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 sm:text-lg">
          {period.title}
          <span className="ml-2 text-sm font-normal text-gray-600 dark:text-gray-400">{period.range}</span>
        </h3>
        <svg className="h-5 w-5 shrink-0 text-gray-500 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </summary>
      <div className="border-t border-gray-200 px-4 pb-5 dark:border-gray-700 sm:px-5">
        <p className="mt-4 text-sm font-medium text-gray-900 dark:text-gray-100">{dataLine(stats)}</p>
        <PeriodShareBars stats={stats} />
        <p className={`${body} mt-4`}>{period.content}</p>
        <p className="mt-4 rounded-lg border-l-4 border-blue-500 bg-blue-50 px-4 py-3 text-sm leading-relaxed text-gray-800 dark:bg-blue-900/20 dark:text-gray-200">
          <strong>For the centre of gravity: </strong>
          {period.impact}
        </p>
        <h4 className="mb-2 mt-5 text-sm font-semibold text-gray-900 dark:text-gray-100">Key events and why they mattered</h4>
        <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          {period.events.map(event => (
            <li key={event.text} className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" aria-hidden />
              <span>
                <span className="font-medium text-gray-900 dark:text-gray-100">{event.text}.</span> {event.why}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-5 grid gap-4 border-t border-gray-200 pt-4 dark:border-gray-700 md:grid-cols-2">
          <SourceList title="Data" sources={period.sources.filter(s => s.kind === 'data')} />
          <SourceList title="Further reading" sources={period.sources.filter(s => s.kind === 'history')} />
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a href={`#era-${period.mapEra}`} className={link}>
            Show {era?.label ?? period.mapEra} on the map
          </a>
          <a href={`#${period.slug}`} className={link}>
            Link to this period
          </a>
        </div>
      </div>
    </details>
  );
}

export default function EconomicGravityPage() {
  const latest = latestPoint();
  const shares = latestShares();
  const p1980 = pointIn(1980)!;
  const p2000 = pointIn(2000)!;
  const since1980 = kmBetween(p1980, latest);
  const perYear = kmBetween(p2000, latest) / (latest.year - 2000);
  const modern = GRAVITY.centroid.filter(p => p.year >= 1820);
  const westmost = modern.reduce((a, b) => (b.lon < a.lon ? b : a));
  const latestLeader = leader(shares);
  const updated = formatLongDate(GRAVITY.generatedAt);
  const estimatedYears = Object.keys(GRAVITY.estimatedRegionTotals).join(', ');

  const eraShares: Record<number, ShareRow> = {};
  for (const era of GRAVITY_ERAS) {
    const row = era.illustrative ? ILLUSTRATIVE_SHARES.find(s => s.year === era.year) : era.shareYear !== undefined ? sharesIn(era.shareYear) : undefined;
    if (row) eraShares[era.year] = row;
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl bg-gray-50 p-4 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <header className="mb-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-bold sm:text-3xl">Economic Centre of Gravity Through History</h1>
          <ThemeToggle />
        </div>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          By{' '}
          <Link href={AUTHOR.url} rel="author" className="underline hover:no-underline">
            {AUTHOR.name}
          </Link>
          <span aria-hidden> &middot; </span>
          Data updated <time dateTime={GRAVITY.generatedAt.slice(0, 10)}>{updated}</time>
          <span aria-hidden> &middot; </span>
          <a href="#methodology-and-sources" className="underline hover:no-underline">
            Method and sources
          </a>
        </p>
        <div className="mt-4 max-w-3xl space-y-3">
          <p className={body}>
            If every economy were a weight on a globe, sized by its output, where would the globe balance? That point
            is the world economy&apos;s centre of gravity. For most of the last 2,000 years it sat in Central Asia,
            between the great economies of China, India and the Mediterranean. Industrialisation pulled it north-west
            towards the Atlantic until about 1950. Since 1980 it has been travelling back east as Asia grows.
          </p>
          <p className={body}>
            This page calculates the point from GDP estimates for every economy, from Angus Maddison&apos;s historical
            estimates for 1 CE to the World Bank&apos;s latest growth figures. In {latest.year} it lay at{' '}
            {formatCoord(latest)}, about {km(latest.nearest.km)} from {latest.nearest.place}.
          </p>
        </div>
      </header>

      <section aria-labelledby={slugify('The journey on the map')} className={`${card} mb-8`}>
        <SectionHeading title="The journey on the map">
          <GravityInfo metric="economicCenterOfGravity" />
          <SocialShareMenu title="Economic centre of gravity, 1 CE to today" />
        </SectionHeading>
        <p className={`${body} mb-4 max-w-3xl`}>
          The blue line is the calculated centre of gravity. The grey diamonds mark the leading economic centres of
          each era, chosen by hand to anchor the history; they are not part of the calculation. Step through the eras
          below the map.
        </p>
        <GravityMap eras={GRAVITY_ERAS} centroid={GRAVITY.centroid} eraShares={eraShares} />
      </section>

      <section aria-labelledby={slugify('Where it is now')} className={`${card} mb-8`}>
        <SectionHeading title="Where it is now" />
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Position in ' + latest.year, formatCoord(latest), `About ${km(latest.nearest.km)} from ${latest.nearest.place}`],
            ['Moved since 1980', km(since1980), `From near ${placeName(p1980.nearest.place)}, heading east`],
            ['Pace since 2000', `${km(perYear)} a year`, `Roughly ${Math.round(perYear / 1.6).toLocaleString('en-GB')} miles a year`],
            ['Largest share', `${latestLeader.continent} ${pctText(latestLeader.share)}`, 'Of world output at purchasing power parity'],
          ].map(([label, value, note]) => (
            <div key={label} className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900/60">
              <dt className="text-sm text-gray-600 dark:text-gray-400">{label}</dt>
              <dd className="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100">{value}</dd>
              <dd className="mt-1 text-sm text-gray-600 dark:text-gray-400">{note}</dd>
            </div>
          ))}
        </dl>
        <div className={`${body} mt-5 max-w-3xl space-y-3`}>
          <p>
            The centre reached its furthest west in {westmost.year}, near {placeName(westmost.nearest.place)}, when the
            United States and western Europe together dominated world output. For the next half-century it drifted
            over the Norwegian Sea and the Arctic north of Scandinavia, because the average of North American,
            European and Asian locations lies deep inside the Earth and projects to a high latitude. Since 1980 it has
            moved {km(since1980)} east.
          </p>
          <p>
            In {shares.year} Asia produced {pctText(shares.Asia)} of world output, the Americas {pctText(shares.Americas)},
            Europe {pctText(shares.Europe)}, Africa {pctText(shares.Africa)} and Oceania {pctText(shares.Oceania)}.{' '}
            {asiaReturnText()}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Figures after 2022 extend Maddison&apos;s estimates with World Bank real GDP growth. Data last rebuilt on{' '}
            {updated}.
          </p>
        </div>
      </section>

      <section aria-labelledby={slugify('Who produced the world’s output')} className={`${card} mb-8`}>
        <SectionHeading title="Who produced the world’s output">
          <GravityInfo metric="gdpShareByRegion" />
          <SocialShareMenu title="Share of world output by continent" subject="dataset" />
        </SectionHeading>
        <p className={`${body} mb-4 max-w-3xl`}>
          Each continent&apos;s share of world GDP, measured in international dollars that adjust for price differences
          between countries. Europe includes Russia and the former Soviet Union. The two charts use different time
          scales because estimates before 1820 exist only for a handful of benchmark years.
        </p>
        <RegionShareCharts shares={GRAVITY.shares} illustrative={ILLUSTRATIVE_SHARES} />
        <h3 className="mb-3 mt-8 text-lg font-semibold text-gray-900 dark:text-gray-100">Key years</h3>
        <ShareTable />
      </section>

      <section aria-labelledby={slugify('How the centre of gravity is calculated')} className={`${card} mb-8`}>
        <SectionHeading title="How the centre of gravity is calculated" />
        <div className="grid items-start gap-6 md:grid-cols-[1fr_auto]">
          <ol className={`${body} list-decimal space-y-3 pl-5`}>
            <li>
              <strong>Place every economy on the globe.</strong> Each country sits at its capital, except the largest,
              where the capital is far from economic activity: the United States, China, India, Russia, Brazil, Canada
              and Australia are placed at an approximate economic centre instead.
            </li>
            <li>
              <strong>Turn each location into a point in three dimensions.</strong> Latitude and longitude become a
              point on a sphere (x, y, z), so the calculation treats the Earth as round rather than as a flat map.
            </li>
            <li>
              <strong>Weight by GDP and average.</strong> Each point is multiplied by the country&apos;s real GDP and
              the results are added together and divided by world GDP.
            </li>
            <li>
              <strong>Project back to the surface.</strong> The average of points spread around a sphere lies inside
              it, so it is pushed straight out to the surface. That surface point is the centre of gravity. The method
              follows Danny Quah&apos;s 2011 study for the London School of Economics.
            </li>
            <li>
              <strong>Fill the gaps.</strong> Before 1950 Maddison&apos;s regional totals include economies without
              their own estimates. That remainder is placed at a representative point in each region, so that, for
              example, Africa is not left out of 19th-century figures.
            </li>
          </ol>
          <div className="mx-auto w-full max-w-xs md:w-80">
            <CalculationDiagram />
          </div>
        </div>
        <p className={`${body} mt-4 max-w-3xl`}>
          A projected point can sit somewhere with little economic activity of its own, such as the Arctic Ocean. What
          matters is the direction and speed of its movement, which show where economic weight is shifting. The
          McKinsey Global Institute (2012) used the same approach and traced the same path: west across the Atlantic
          during the 20th century, then back east.
        </p>
      </section>

      <section aria-labelledby={slugify('Why it moved: the debates')} className={`${card} mb-8`}>
        <SectionHeading title="Why it moved: the debates" />
        <div className={`${body} max-w-3xl space-y-4`}>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Why did Europe pull ahead?</h3>
          <p>
            The westward swing after 1820 is the Great Divergence, and economists still argue about its causes.{' '}
            <strong>Kenneth Pomeranz</strong> (<cite>The Great Divergence</cite>, 2000) argued that the Yangzi delta was as
            prosperous as England until about 1800, and that Britain broke away because it had accessible coal and
            land and resources from the Americas. <strong>Robert Allen</strong> (
            <cite>The British Industrial Revolution in Global Perspective</cite>, 2009) stressed prices: British wages
            were high and coal was cheap, so it paid to invent machines that replaced labour with energy.{' '}
            <strong>Daron Acemoglu and James Robinson</strong> (<cite>Why Nations Fail</cite>, 2012) put institutions
            first: secure property rights and limits on rulers, strengthened in England by Atlantic trade, encouraged
            investment and innovation.
          </p>
          <p>
            Later reconstructions of historical national accounts, led by Stephen Broadberry and colleagues, suggest
            the richest parts of north-west Europe were already ahead of China in income per person well before 1800.
            On that view the divergence started earlier and industrialisation accelerated it.
          </p>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Convergence, or a return to the norm?</h3>
          <p>
            Asia&apos;s rising share is often described as a return to the historical norm: for most of recorded history
            Asia produced most of the world&apos;s output, because most people lived there and incomes everywhere were
            close to subsistence. But the mechanism today is different. Then, Asia&apos;s share reflected its
            population; now it reflects catch-up growth in income per person, as countries adopt existing technology
            and move workers from farms to factories and offices. Asia&apos;s income per person is still well below
            that of North America and western Europe, which leaves room for further convergence, while ageing in China,
            Japan and Korea pulls the other way.
          </p>
          <p>
            Quah projected in 2011 that the centre would lie between India and China by 2050. That would require it to
            move further south as well as east, which depends on growth in India, Southeast Asia and, in time, Africa.
          </p>
        </div>
      </section>

      <section aria-labelledby={slugify('The history, era by era')} className={`${card} mb-8`}>
        <SectionHeading title="The history, era by era">
          <HistoryControls containerId={HISTORY_ID} />
        </SectionHeading>
        <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20 sm:p-5">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 sm:text-lg">2,000 years in five points</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-gray-800 dark:text-gray-200 sm:text-base">
            {historyTakeaways().map(point => (
              <li key={point}>{point}</li>
            ))}
          </ol>
        </div>
        <p className={`${body} mb-3 max-w-3xl`}>
          Each period opens with its calculated figures and a bar comparing continents&apos; shares of world output at its
          start and end, then explains what drove the change.
        </p>
        <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-700 dark:text-gray-300" aria-label="Bar colours">
          {CONTINENTS.map(c => (
            <li key={c} className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: CONTINENT_COLORS[c] }} aria-hidden />
              {c}
            </li>
          ))}
        </ul>
        <div id={HISTORY_ID} className="space-y-3">
          {ANALYSIS_PERIODS.map((period, i) => (
            <HistoryPeriod key={period.slug} period={period} open={i === 0} />
          ))}
        </div>
      </section>

      <section aria-labelledby={slugify('Methodology and sources')} className={card}>
        <SectionHeading title="Methodology and sources" />
        <div className={`${body} max-w-3xl space-y-3`}>
          <p>
            <strong>1 CE to 1700:</strong> Angus Maddison&apos;s 2010 estimates for major countries and regions in
            benchmark years (1, 1000, 1500, 1600 and 1700), in 1990 international dollars. The Maddison Project&apos;s
            2023 release does not cover these years for China or India, so the older estimates are used.
          </p>
          <p>
            <strong>1820 to 2022:</strong> the Maddison Project Database 2023 (Bolt and van Zanden), in 2011
            international dollars, for 1820, 1850, 1870, 1900, 1920 and 1940 and every year from 1950. Coverage of
            world GDP by individual countries rises from about 70% in 1820 to over 99% after 1950; the remainder of each
            region is placed at a representative point. Where Maddison gives no regional total for Africa or the Middle
            East ({estimatedYears}), it is estimated from that region&apos;s share of world output in the nearest years.
            The former Soviet Union, Czechoslovakia, Yugoslavia and Sudan are treated as single economies throughout to
            avoid counting their successor states twice.
          </p>
          <p>
            <strong>2023 to {GRAVITY.extendedThrough}:</strong> each country&apos;s 2022 level is carried forward with
            World Bank real GDP growth (NY.GDP.MKTP.KD.ZG). Nominal GDP in US dollars (NY.GDP.MKTP.CD,{' '}
            {GRAVITY.latest.nominalYear}) is quoted for the latest era.
          </p>
          <p>
            <strong>Caveats.</strong> The two Maddison editions use different price bases (1990 and 2011 international
            dollars), so the 1700 and 1820 shares are not strictly comparable. Ancient and medieval estimates are
            educated reconstructions with wide margins of error. Placing countries at their capitals (or chosen
            economic centres) is a simplification; other choices move the point by a few hundred kilometres but not its
            overall path. Shares before 1 CE are illustrative only, and the leading centres on the map are an editorial
            choice.
          </p>
          <p className="font-semibold text-gray-900 dark:text-gray-100">Sources</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>
              Maddison, A. (2010). <cite>Historical Statistics of the World Economy: 1–2008 AD</cite>.{' '}
              <a className={link} href="https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-database-2010">
                Groningen Growth and Development Centre
              </a>
            </li>
            <li>
              Bolt, J. and van Zanden, J. L. (2024). Maddison style estimates of the evolution of the world economy: a
              new 2023 update. <cite>Journal of Economic Surveys</cite>.{' '}
              <a className={link} href="https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-project-database-2023">
                Maddison Project Database 2023
              </a>
              , via{' '}
              <a className={link} href="https://ourworldindata.org/grapher/gdp-maddison-project-database">
                Our World in Data
              </a>
            </li>
            <li>
              World Bank,{' '}
              <a className={link} href="https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG">
                World Development Indicators
              </a>
              : real GDP growth, nominal GDP and capital city coordinates
            </li>
            <li>
              Quah, D. (2011). The Global Economy&apos;s Shifting Centre of Gravity. <cite>Global Policy</cite>, 2(1),
              3–9.{' '}
              <a className={link} href="https://doi.org/10.1111/j.1758-5899.2010.00066.x">
                doi:10.1111/j.1758-5899.2010.00066.x
              </a>
            </li>
            <li>
              McKinsey Global Institute (2012). <cite>Urban World: Cities and the Rise of the Consuming Class</cite>.
            </li>
          </ul>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Rebuild the data with <code className="rounded bg-gray-100 px-1 py-0.5 dark:bg-gray-900">npm run data:gravity</code>.
            See also the site&apos;s{' '}
            <Link href="/editorial-policy" className={link}>
              editorial policy
            </Link>
            .
          </p>
        </div>
      </section>

      <GravityRelated />
    </main>
  );
}
