import MigrationLedgerClient from './MigrationLedgerClient';
import { describeSnapshot } from '../lib/snapshotMeta';
import { getSnapshotMeta, pickSeries } from '../../server/snapshot';

export default function MigrationLedgerPage() {
  return (
    <MigrationLedgerClient
      data={pickSeries(['remittancesReceived', 'migrantStock', 'refugeesByOrigin', 'netMigration'])}
      snapshotLabel={describeSnapshot(getSnapshotMeta())}
    />
  );
}
