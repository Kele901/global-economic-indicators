import InflationClient from './InflationClient';
import { describeSnapshot } from '../lib/snapshotMeta';
import { getSnapshotMeta, pickSeries } from '../../server/snapshot';

export default function InflationPage() {
  return (
    <InflationClient
      data={pickSeries(['inflationRates', 'unemploymentRates', 'exchangeRate', 'cpiData', 'interestRates'])}
      snapshotLabel={describeSnapshot(getSnapshotMeta())}
    />
  );
}
