import { describe, expect, it } from 'vitest';
import { OEMBED_TYPE, allowedHosts, embedMetadata, oembedResponse, parseEmbedUrl } from '../oembed';
import { SITE_NAME, SITE_URL } from '../site';

const hosts = allowedHosts(['localhost:3000']);
const site = SITE_URL;

describe('parseEmbedUrl', () => {
  it('accepts the site’s own chart and widget embeds', () => {
    const chart = parseEmbedUrl(`${site}/embed/chart?metric=inflation&countries=USA,uk&period=10`, hosts);
    expect(chart).toMatchObject({ kind: 'chart', title: 'Inflation Rate: United States, United Kingdom', width: 640, height: 400 });

    const gauges = parseEmbedUrl(`${site}/embed/domino/gauges?country=japan&theme=dark`, hosts);
    expect(gauges).toMatchObject({ kind: 'domino', widget: 'gauges', title: 'Pressure gauges: Japan' });

    expect(parseEmbedUrl('http://localhost:3000/embed/politics/regime-map', hosts)?.widget).toBe('regime-map');
  });

  it('accepts the apex domain and drops fragments', () => {
    const apex = site.replace('://www.', '://');
    expect(parseEmbedUrl(`${apex}/embed/development/bubble?year=1980#top`, hosts)?.url).toBe(`${apex}/embed/development/bubble?year=1980`);
  });

  it('rejects other hosts, paths, widgets and schemes', () => {
    for (const bad of [
      'https://evil.example/embed/chart?metric=gdpGrowth',
      `${site}/reports`,
      `${site}/embed/politics/unknown`,
      `${site}/embed/domino/hemicycle`,
      `${site}/embed/chart/extra`,
      site.replace('https:', 'http:') + '/embed/chart',
      `https://user:pass@${new URL(site).host}/embed/chart`,
      'javascript:alert(1)',
      'not a url',
    ]) {
      expect(parseEmbedUrl(bad, hosts), bad).toBeNull();
    }
  });
});

describe('oembedResponse', () => {
  it('returns a rich oEmbed object with escaped iframe code', () => {
    const p = parseEmbedUrl(`${site}/embed/chart?metric=gdpGrowth&countries=USA,Japan`, hosts)!;
    const res = oembedResponse(p);
    expect(res).toMatchObject({ version: '1.0', type: 'rich', provider_name: SITE_NAME, width: 640, height: 400 });
    expect(res.html).toBe(
      `<iframe src="${site}/embed/chart?metric=gdpGrowth&amp;countries=USA,Japan" width="640" height="400" title="GDP Growth: United States, Japan" loading="lazy" style="border:0;border-radius:8px;max-width:100%"></iframe>`,
    );
  });

  it('scales down to fit maxwidth and maxheight', () => {
    const p = parseEmbedUrl(`${site}/embed/chart`, hosts)!;
    expect(oembedResponse(p, 320)).toMatchObject({ width: 320, height: 200 });
    expect(oembedResponse(p, 1000, 100)).toMatchObject({ width: 160, height: 100 });
    expect(oembedResponse(p, 2000)).toMatchObject({ width: 640, height: 400 });
  });
});

describe('embedMetadata', () => {
  it('adds a discovery link pointing at the oEmbed endpoint', () => {
    const meta = embedMetadata('/embed/politics/hemicycle', { country: 'germany', theme: ['dark', 'light'] });
    const links = (meta.alternates?.types as Record<string, { url: string; title: string }[]>)[OEMBED_TYPE];
    const pageUrl = `${site}/embed/politics/hemicycle?country=germany&theme=dark`;
    expect(links[0]).toEqual({ url: `${site}/api/oembed?url=${encodeURIComponent(pageUrl)}&format=json`, title: 'Parliament hemicycle: Germany' });
  });

  it('adds nothing for unknown widgets', () => {
    expect(embedMetadata('/embed/politics/nope')).toEqual({});
  });
});
