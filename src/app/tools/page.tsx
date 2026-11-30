import NavHubPage, { hubMetadata } from '../components/NavHubPage';

export const metadata = hubMetadata('/tools');

export default function ToolsHub() {
  return <NavHubPage href="/tools" />;
}
