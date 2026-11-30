import InterestRatesGuide from './InterestRatesGuideClient';
import GuideLiveChart, { changeFrom, pct, type Readings } from '../../components/GuideLiveChart';
import { getMetricGroup } from '../../data/dashboardMetrics';
import type { CountryKey } from '../../utils/countryMappings';

const COUNTRIES: CountryKey[] = ['USA', 'UK', 'Germany', 'Japan', 'Canada', 'India', 'Brazil'];

function Summary({ latest }: { latest: Readings }) {
  const { USA: us, UK: uk, Germany: de, Japan: jp, Brazil: br } = latest;
  const advanced = [us, uk, de, jp, latest.Canada].filter(r => r !== undefined);
  const lowest = advanced.reduce((a, b) => (b!.value < a!.value ? b : a), advanced[0]);
  const cutting = advanced.filter(r => r!.previous && r!.value < r!.previous.value - 0.05).length;
  const jpRising = jp?.previous && jp.value > jp.previous.value + 0.05;

  return (
    <p>
      These are calendar-year averages, so the latest year blends rates before and after the most recent
      decisions.
      {us && <> The Federal Reserve&apos;s rate averaged {pct(us.value)} in {us.year}{changeFrom(us) && `, ${changeFrom(us)}`}.</>}
      {uk && <> The Bank of England&apos;s averaged {pct(uk.value)}{changeFrom(uk) && ` (${changeFrom(uk)})`}.</>}
      {de && <> The European Central Bank&apos;s rate, shown through Germany, averaged {pct(de.value)}.</>}{' '}
      {cutting >= 3
        ? `${cutting} of the ${advanced.length} advanced-economy central banks shown were cutting on average, unwinding part of the 2022–23 tightening as inflation eased.`
        : 'Most advanced-economy central banks shown held rates broadly steady on average.'}
      {jp && lowest === jp && <> Japan remains the lowest at {pct(jp.value)}{jpRising ? ', and is moving the other way: the Bank of Japan has been raising rates since ending negative rates in 2024.' : '.'}</>}
      {br && <> Emerging-market rates sit far higher: Brazil&apos;s averaged {pct(br.value)}, reflecting a much longer history of high inflation.</>}
    </p>
  );
}

export default function Page() {
  const topic = getMetricGroup('rates-inflation-growth')!;
  return (
    <InterestRatesGuide
      liveChart={
        <GuideLiveChart
          dataKey="interestRates"
          title="Central bank policy rates since 2015, annual average (%)"
          countries={COUNTRIES}
          fromYear={2015}
          topic={{ slug: topic.slug, title: topic.title }}
          source="Source: BIS central bank policy rates (euro area via the ECB rate), FRED for the United States."
          summary={latest => <Summary latest={latest} />}
        />
      }
    />
  );
}
