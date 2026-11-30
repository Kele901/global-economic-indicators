import NavHubPage, { hubMetadata } from '../components/NavHubPage';

export const metadata = hubMetadata('/explore');

export default function ExploreHub() {
  return <NavHubPage href="/explore" />;
}
