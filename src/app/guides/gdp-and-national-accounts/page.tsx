import GDPGuide from './GdpGuideClient';
import GuideLiveChart, { changeFrom, pct, valueIn, type Readings } from '../../components/GuideLiveChart';
import { getMetricGroup } from '../../data/dashboardMetrics';
import { getSnapshotMeta } from '../../../server/snapshot';
import type { CountryKey } from '../../utils/countryMappings';

const COUNTRIES: CountryKey[] = ['USA', 'UK', 'Germany', 'Japan', 'China', 'India', 'Brazil'];

function Summary({ latest }: { latest: Readings }) {
  const readings = COUNTRIES.map(c => latest[c]).filter(r => r !== undefined);
  const fastest = readings.reduce((a, b) => (b!.value > a!.value ? b : a), readings[0]);
  const { China: cn, Germany: de, UK: uk, USA: us } = latest;
  const uk2020 = valueIn('gdpGrowth', 'UK', 2020);

  return (
    <p>
      {fastest && <>{fastest.name} grew fastest of the economies shown, at {pct(fastest.value)} in {fastest.year}. </>}
      {cn && fastest !== cn && <>China&apos;s growth was {pct(cn.value)}, well below the double-digit rates of the 2000s as its economy matures. </>}
      {us && <>US growth was {pct(us.value)} in {us.year}{changeFrom(us) && `, ${changeFrom(us)}`}; </>}
      {uk && <>the UK managed {pct(uk.value)}; </>}
      {de && <>and Germany {pct(de.value)}{de.previous && de.previous.value < 0 ? `, after shrinking by ${pct(Math.abs(de.previous.value))} in ${de.previous.year}` : ''}. </>}
      Large, rich economies typically grow 1–3% a year, so a few tenths of a point is a meaningful difference.
      {uk2020 !== undefined && <> The 2020 pandemic drop dwarfs everything else on the chart: UK output fell {pct(Math.abs(uk2020))} that year, the deepest fall in more than three centuries.</>}
    </p>
  );
}

export default function Page() {
  const topic = getMetricGroup('rates-inflation-growth')!;
  return (
    <GDPGuide
      liveChart={
        <GuideLiveChart
          dataKey="gdpGrowth"
          title="Real GDP growth since 2015, annual (%)"
          countries={COUNTRIES}
          fromYear={2015}
          topic={{ slug: topic.slug, title: topic.title }}
          source="Source: World Bank real GDP growth (NY.GDP.MKTP.KD.ZG)."
          throughYear={getSnapshotMeta().coverage?.worldBankThrough ?? undefined}
          summary={latest => <Summary latest={latest} />}
        />
      }
    />
  );
}
