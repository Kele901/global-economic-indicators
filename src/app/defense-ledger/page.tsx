import DefenseLedgerClient from './DefenseLedgerClient';
import { describeSnapshot } from '../lib/snapshotMeta';
import { getSnapshotMeta, pickSeries } from '../../server/snapshot';

export default function DefenseLedgerPage() {
  return (
    <DefenseLedgerClient
      data={pickSeries(['militaryExpenditureUsd', 'militaryExpenditure', 'armsExports', 'armsImports', 'educationExpenditure', 'gdpPerCapitaPPP'])}
      snapshotLabel={describeSnapshot(getSnapshotMeta())}
    />
  );
}
