'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocalStorage } from '../hooks/useLocalStorage';
import ThemeToggle from '../components/ThemeToggle';
import PageTakeaways from '../components/PageTakeaways';
import Breadcrumbs from '../components/Breadcrumbs';
import SocialShareMenu from '../components/SocialShareMenu';
import RelatedPages from '../components/RelatedPages';
import { slugify } from '../lib/share';
import {
  COUNTRY_WIDGETS,
  EMBED_PERIODS,
  EMBED_RECIPES,
  customiseRecipe,
  embedSnippets,
  recipeCounts,
  recipePath,
  type EmbedCustomisation,
  type EmbedRecipe,
} from '../data/embedRecipes';
import { COUNTRY_DISPLAY_NAMES, COUNTRY_KEYS, COUNTRY_KEY_TO_SLUG } from '../utils/countryMappings';

type CodeTab = 'fixed' | 'responsive';

const COUNTRY_OPTIONS = [...COUNTRY_KEYS]
  .sort((a, b) => COUNTRY_DISPLAY_NAMES[a].localeCompare(COUNTRY_DISPLAY_NAMES[b]))
  .map(k => ({ slug: COUNTRY_KEY_TO_SLUG[k], name: COUNTRY_DISPLAY_NAMES[k] }));

const PERIOD_LABELS: Record<string, string> = { '5': '5 years', '10': '10 years', '15': '15 years', '20': '20 years', '0': 'All years' };

const counts = recipeCounts();
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const INTRO_COUNTS = [
  plural(counts.chart, 'economic chart'),
  plural(counts.politics, 'politics widget'),
  plural(counts.development, 'development widget'),
  plural(counts.domino, 'Domino Ledger widget'),
];

export default function EmbedGalleryPage() {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  const [origin, setOrigin] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [custom, setCustom] = useState<Record<string, EmbedCustomisation>>({});
  const [tabs, setTabs] = useState<Record<string, CodeTab>>({});

  useEffect(() => { setOrigin(window.location.origin); }, []);

  const cards = useMemo(() => EMBED_RECIPES.map(base => {
    const r = customiseRecipe(base, custom[base.id] ?? {});
    return { base, r, url: `${origin}${recipePath(r)}`, ...embedSnippets(origin, r) };
  }), [origin, custom]);

  const setChoice = (id: string, patch: EmbedCustomisation) =>
    setCustom(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const copy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(prev => (prev === id ? null : prev)), 1600);
    }).catch(() => {});
  };

  const bg = isDarkMode ? 'bg-gray-950 text-gray-100' : 'bg-white text-gray-900';
  const card = isDarkMode ? 'bg-gray-900/60 border-gray-800' : 'bg-white border-gray-200';
  const code = isDarkMode ? 'bg-gray-950 border-gray-800 text-emerald-300' : 'bg-gray-50 border-gray-200 text-emerald-700';
  const textSec = isDarkMode ? 'text-gray-400' : 'text-gray-600';
  const linkTone = isDarkMode ? 'text-blue-300' : 'text-blue-700';
  const input = isDarkMode ? 'bg-gray-900 border-gray-700 text-gray-100' : 'bg-white border-gray-300 text-gray-900';
  const btn = isDarkMode ? 'border-gray-700 text-gray-200 hover:border-gray-500' : 'border-gray-300 text-gray-700 hover:border-gray-500';
  const tabOn = isDarkMode ? 'border-blue-400 text-blue-300' : 'border-blue-600 text-blue-700';
  const tabOff = isDarkMode ? 'border-transparent text-gray-400 hover:text-gray-200' : 'border-transparent text-gray-500 hover:text-gray-800';

  return (
    <div className={`min-h-screen transition-colors ${bg}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <Breadcrumbs isDarkMode={isDarkMode} />
        <header className="mb-8">
          <div className="flex items-start justify-between gap-4 mb-3">
            <h1 className="text-3xl sm:text-4xl font-bold">Embed gallery</h1>
            <ThemeToggle isDarkMode={isDarkMode} className="mt-2" />
          </div>
          <p className={`text-sm sm:text-base ${textSec}`}>
            {EMBED_RECIPES.length} ready-to-paste embeds: {INTRO_COUNTS.slice(0, -1).join(', ')} and {INTRO_COUNTS[INTRO_COUNTS.length - 1]}.
            Change the theme, country or period on any card and the preview and code update to match. All embeds are ad-free
            and update automatically as the underlying data refreshes.
          </p>
          <p className={`text-sm mt-2 ${textSec}`}>
            The <strong>Responsive</strong> code fills the width of your column and grows to fit its content. Platforms that
            support oEmbed, such as WordPress, can also embed a preview link pasted on its own line. Want something custom? Head
            to the <Link className={`underline underline-offset-2 hover:no-underline ${linkTone}`} href="/embed-builder">Embed Builder</Link>.
          </p>
        </header>

        <PageTakeaways page="embed-gallery" isDarkMode={isDarkMode} className="mb-8" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cards.map(({ base, r, url, fixed, responsive }) => {
            const tab = tabs[base.id] ?? 'fixed';
            const snippet = tab === 'fixed' ? fixed : responsive;
            const customised = !!custom[base.id] && JSON.stringify(r) !== JSON.stringify(base);
            const ids = { theme: `${base.id}-theme`, country: `${base.id}-country`, period: `${base.id}-period`, panel: `${base.id}-code` };
            return (
              <article key={base.id} id={slugify(base.title)} className={`rounded-xl border overflow-hidden ${card}`}>
                <div className={`aspect-[16/10] w-full ${r.theme === 'dark' ? 'bg-gray-950' : 'bg-white'}`}>
                  {origin && (
                    <iframe
                      src={url}
                      title={`${base.title} preview`}
                      className="w-full h-full"
                      loading="lazy"
                      tabIndex={-1}
                      style={{ border: 0 }}
                    />
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 flex-wrap mb-1">
                    <h2 className="text-lg font-semibold">{base.title}</h2>
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <SocialShareMenu title={base.title} isDarkMode={isDarkMode} />
                    </div>
                  </div>
                  <p className={`text-sm mb-3 ${textSec}`}>{base.description}</p>

                  <fieldset className="mb-3">
                    <legend className={`text-xs font-medium mb-1.5 ${textSec}`}>Customise</legend>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <label htmlFor={ids.theme}>Theme</label>
                        <select id={ids.theme} value={r.theme} onChange={e => setChoice(base.id, { theme: e.target.value as EmbedRecipe['theme'] })}
                          className={`rounded border px-2 py-1 ${input}`}>
                          <option value="light">Light</option>
                          <option value="dark">Dark</option>
                        </select>
                      </div>
                      {r.widget && COUNTRY_WIDGETS.includes(r.widget) && (
                        <div className="flex items-center gap-1.5">
                          <label htmlFor={ids.country}>Country</label>
                          <select id={ids.country} value={r.country} onChange={e => setChoice(base.id, { country: e.target.value })}
                            className={`rounded border px-2 py-1 max-w-[11rem] ${input}`}>
                            {COUNTRY_OPTIONS.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                          </select>
                        </div>
                      )}
                      {!r.widget && (
                        <div className="flex items-center gap-1.5">
                          <label htmlFor={ids.period}>Period</label>
                          <select id={ids.period} value={r.period} onChange={e => setChoice(base.id, { period: e.target.value })}
                            className={`rounded border px-2 py-1 ${input}`}>
                            {EMBED_PERIODS.map(p => <option key={p} value={p}>{PERIOD_LABELS[p]}</option>)}
                          </select>
                        </div>
                      )}
                      {customised && (
                        <button type="button" onClick={() => setCustom(prev => { const next = { ...prev }; delete next[base.id]; return next; })}
                          className={`hover:underline ${linkTone}`}>
                          Reset
                        </button>
                      )}
                    </div>
                  </fieldset>

                  <div role="tablist" aria-label={`${base.title} code`} className={`flex gap-3 border-b mb-2 text-xs ${isDarkMode ? 'border-gray-800' : 'border-gray-200'}`}>
                    {(['fixed', 'responsive'] as CodeTab[]).map(t => (
                      <button
                        key={t}
                        type="button"
                        role="tab"
                        id={`${base.id}-tab-${t}`}
                        aria-selected={tab === t}
                        aria-controls={ids.panel}
                        tabIndex={tab === t ? 0 : -1}
                        onClick={() => setTabs(prev => ({ ...prev, [base.id]: t }))}
                        onKeyDown={e => {
                          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                          const next: CodeTab = t === 'fixed' ? 'responsive' : 'fixed';
                          setTabs(prev => ({ ...prev, [base.id]: next }));
                          document.getElementById(`${base.id}-tab-${next}`)?.focus();
                        }}
                        className={`-mb-px border-b-2 pb-1.5 ${tab === t ? tabOn : tabOff}`}
                      >
                        {t === 'fixed' ? 'Fixed size' : 'Responsive'}
                      </button>
                    ))}
                  </div>
                  <pre
                    id={ids.panel}
                    role="tabpanel"
                    aria-labelledby={`${base.id}-tab-${tab}`}
                    tabIndex={0}
                    className={`text-[11px] p-2 rounded border overflow-auto whitespace-pre-wrap break-all max-h-32 ${code}`}
                  >
                    {snippet}
                  </pre>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => copy(base.id, snippet)}
                      className={`text-xs px-2.5 py-1 rounded border ${btn}`}
                    >
                      {copiedId === base.id ? 'Copied!' : 'Copy code'}
                    </button>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`text-xs hover:underline ${linkTone}`}
                    >
                      Open preview →
                    </a>
                    <span role="status" className="sr-only">{copiedId === base.id ? 'Code copied' : ''}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10">
          <RelatedPages currentPath="/embed-gallery" isDarkMode={isDarkMode} />
        </div>
      </div>
    </div>
  );
}
