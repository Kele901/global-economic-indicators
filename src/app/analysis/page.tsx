import NavHubPage, { hubMetadata } from '../components/NavHubPage';

export const metadata = hubMetadata('/analysis');

export default function AnalysisHub() {
  return <NavHubPage href="/analysis" />;
}
