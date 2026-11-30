import TradeLedgerClient from './TradeLedgerClient';
import { describeSnapshot } from '../lib/snapshotMeta';
import { getSnapshotMeta, pickSeries } from '../../server/snapshot';

export default function TradeLedgerPage() {
  return (
    <TradeLedgerClient
      data={pickSeries(['exports', 'imports', 'currentAccount', 'tradeOpenness', 'tariffRate'])}
      snapshotLabel={describeSnapshot(getSnapshotMeta())}
    />
  );
}
