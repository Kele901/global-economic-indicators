import DebtLedgerClient from './DebtLedgerClient';
import { describeSnapshot } from '../lib/snapshotMeta';
import { getSnapshotMeta, pickSeries } from '../../server/snapshot';

export default function DebtLedgerPage() {
  return (
    <DebtLedgerClient
      data={pickSeries(['governmentDebt', 'publicDebtService', 'budgetBalance', 'gdpGrowth', 'interestRates'])}
      snapshotLabel={describeSnapshot(getSnapshotMeta())}
    />
  );
}
