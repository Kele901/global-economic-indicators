import NavHubPage, { hubMetadata } from '../components/NavHubPage';

export const metadata = hubMetadata('/ledgers');

export default function LedgersHub() {
  return <NavHubPage href="/ledgers" />;
}
