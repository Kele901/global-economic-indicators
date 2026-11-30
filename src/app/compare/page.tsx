import CompareClient from './CompareClient';
import { pickSeries, getSnapshotMeta } from '../../server/snapshot';
import { COMPARE_PAGE_SERIES } from '../utils/compareMetrics';
import { COUNTRY_KEYS } from '../utils/countryMappings';
import { describeSnapshot } from '../lib/snapshotMeta';

export default function ComparePage() {
  const data = pickSeries([...COMPARE_PAGE_SERIES]);
  return (
    <CompareClient
      data={data as Parameters<typeof CompareClient>[0]['data']}
      countryCount={COUNTRY_KEYS.length}
      snapshotLabel={describeSnapshot(getSnapshotMeta())}
    />
  );
}
