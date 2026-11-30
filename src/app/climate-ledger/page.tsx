import ClimateLedgerClient from './ClimateLedgerClient';
import { describeSnapshot } from '../lib/snapshotMeta';
import { getSnapshotMeta, pickSeries } from '../../server/snapshot';

export default function ClimateLedgerPage() {
  return (
    <ClimateLedgerClient
      data={pickSeries(['co2EmissionsKt', 'co2Emissions', 'elecFromCoal', 'elecFromRenewables', 'pm25'])}
      snapshotLabel={describeSnapshot(getSnapshotMeta())}
    />
  );
}
