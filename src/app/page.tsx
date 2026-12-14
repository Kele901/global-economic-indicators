import GlobalInterestRateApp from './components/GlobalInterestRateApp';
import LearnBanner from './components/LearnBanner';
import WatchlistAlertBanner from './components/WatchlistAlertBanner';
import { HOMEPAGE_METRICS, dataKeysFor } from './data/dashboardMetrics';
import { getSnapshotMeta, getTopAnomalies, pickSeries } from '../server/snapshot';
import { COUNTRY_KEYS } from './utils/countryMappings';

export default function Home() {
  return (
    <main className="min-h-screen p-4">
      <LearnBanner />
      <WatchlistAlertBanner />
      <GlobalInterestRateApp
        pageKey="home"
        title="Global Economic Indicators"
        intro={`Interest rates, inflation, growth, jobs, debt and house prices for ${COUNTRY_KEYS.length} economies, drawn from the World Bank, IMF, BIS, OECD and FRED. These are the headline charts; every other indicator has its own topic page below.`}
        initialData={pickSeries(dataKeysFor(HOMEPAGE_METRICS))}
        metrics={HOMEPAGE_METRICS}
        meta={getSnapshotMeta()}
        anomalies={getTopAnomalies()}
      />
    </main>
  );
}
