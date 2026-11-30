import InflationGuide from './InflationGuideClient';
import GuideLiveChart, { changeFrom, peakBetween, pct, type Readings } from '../../components/GuideLiveChart';
import { getMetricGroup } from '../../data/dashboardMetrics';
import type { CountryKey } from '../../utils/countryMappings';

const COUNTRIES: CountryKey[] = ['USA', 'UK', 'Germany', 'Japan', 'China', 'India', 'Brazil'];

function Summary({ latest }: { latest: Readings }) {
  const { USA: us, UK: uk, Germany: de, Japan: jp, China: cn } = latest;
  const ukPeak = peakBetween('inflationRates', 'UK', 2021, 2023);
  const advanced = [us, uk, de, jp].filter(r => r !== undefined);
  const nearTarget = advanced.filter(r => Math.abs(r!.value - 2) <= 1).length;

  return (
    <p>
      {ukPeak && uk && <>The surge described above is clear in the chart: UK inflation peaked at {pct(ukPeak.value)} in {ukPeak.year} and was {pct(uk.value)} in {uk.year}{changeFrom(uk) && `, ${changeFrom(uk)}`}. </>}
      {de && <>Germany&apos;s rate was {pct(de.value)} and </>}
      {jp && <>Japan&apos;s {pct(jp.value)}, after decades in which Japanese prices barely rose. </>}
      {us && <>The latest US figure, for {us.year}, is {pct(us.value)}. </>}
      {advanced.length > 0 && <>{nearTarget} of the {advanced.length} advanced economies shown are within one percentage point of the 2% target most of their central banks aim for. </>}
      {cn && cn.value < 1 && <>China is the exception in the other direction: inflation of {pct(cn.value)} in {cn.year} is close to deflation, a sign of weak domestic demand rather than success.</>}
    </p>
  );
}

export default function Page() {
  const topic = getMetricGroup('rates-inflation-growth')!;
  return (
    <InflationGuide
      liveChart={
        <GuideLiveChart
          dataKey="inflationRates"
          title="Consumer price inflation since 2015, annual (%)"
          countries={COUNTRIES}
          fromYear={2015}
          topic={{ slug: topic.slug, title: topic.title }}
          source="Source: World Bank consumer price inflation (FP.CPI.TOTL.ZG)."
          summary={latest => <Summary latest={latest} />}
        />
      }
    />
  );
}
