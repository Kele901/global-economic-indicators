import DominoLedgerClient from './DominoLedgerClient';
import { describeSnapshot } from '../lib/snapshotMeta';
import { getSnapshotMeta, pickSeries } from '../../server/snapshot';

export default function DominoLedgerPage() {
  return (
    <DominoLedgerClient
      data={pickSeries(['inflationRates', 'unemploymentRates', 'gdpGrowth', 'governmentDebt', 'interestRates'])}
      snapshotLabel={describeSnapshot(getSnapshotMeta())}
    />
  );
}
