'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import ThemeToggle from '../components/ThemeToggle';
import PageTakeaways from '../components/PageTakeaways';
import CountryFlag from '../components/CountryFlag';
import RelatedPages from '../components/RelatedPages';
import SocialShareMenu from '../components/SocialShareMenu';
import { fetchGlobalData, type CountryData } from '../services/worldbank';
import { COUNTRY_KEYS, COUNTRY_DISPLAY_NAMES, type CountryKey } from '../utils/countryMappings';
import { METRIC_CATEGORIES, formatMetricValue, getMetricByKey } from '../utils/metricCategories';
import { yearSeries } from '../utils/correlationEngine';
import {
  DEFAULT_SETUP,
  MAX_SAVED_REPORTS,
  PERIODS,
  REPORT_TEMPLATES,
  ROW_CHOICES,
  parseSavedReports,
  rankLatest,
  setupFromQuery,
  setupToQuery,
  sourcesForMetrics,
  statsFor,
  summariseMetric,
  type ReportSetup,
  type RowChoice,
  type SavedReport,
} from '../utils/reportSummary';
import { slugify } from '../lib/share';
import { absoluteUrl } from '../lib/site';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const SAVED_KEY = 'saved-reports';
const COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#0ea5e9', '#84cc16', '#a855f7', '#64748b'];
const CURRENT_YEAR = new Date().getFullYear();

const periodLabel = (p: number) => (p === 0 ? 'All time' : `${p} years`);
const rowsLabel = (r: RowChoice) => (r === 0 ? 'All rows' : `Latest ${r}`);
const name = (ck: string) => COUNTRY_DISPLAY_NAMES[ck as CountryKey] ?? ck;
const metricLabel = (mk: string) => getMetricByKey(mk)?.label ?? mk;
/** Mid-sentence label: "Inflation Rate" becomes "inflation rate"; acronyms keep their capitals. */
const plain = (mk: string) => metricLabel(mk).split(' ').map(w => (/^[A-Z0-9]{2,}/.test(w) ? w : w.toLowerCase())).join(' ');
/** jsPDF's built-in fonts only cover Latin-1, so swap typographic characters for plain ones. */
const pdfText = (s: string) => s.replace(/[−–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...');

type Row = { year: number } & Record<string, number>;

export default function ReportsPage() {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  const [data, setData] = useState<Record<string, CountryData[] | undefined> | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [setup, setSetup] = useState<ReportSetup>(DEFAULT_SETUP);
  const [urlRead, setUrlRead] = useState(false);
  const [saved, setSaved] = useState<SavedReport[]>([]);
  const [saveName, setSaveName] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [status, setStatus] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const { countries: selectedCountries, metrics: selectedMetrics, period, rows } = setup;
  const update = (patch: Partial<ReportSetup>) => setSetup(s => ({ ...s, ...patch }));

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.classList.remove('dark');
    }
  }, [isDarkMode]);

  const load = () => {
    setLoading(true);
    setFailed(false);
    fetchGlobalData()
      .then(d => { setData(d as unknown as Record<string, CountryData[]>); setLoading(false); })
      .catch(() => { setFailed(true); setLoading(false); });
  };

  useEffect(() => {
    load();
    const fromUrl = setupFromQuery(window.location.search);
    if (fromUrl) setSetup(fromUrl);
    try { setSaved(parseSavedReports(window.localStorage.getItem(SAVED_KEY))); } catch { /* storage unavailable */ }
    setUrlRead(true);
  }, []);

  useEffect(() => {
    if (!urlRead) return;
    window.history.replaceState(null, '', `${window.location.pathname}?${setupToQuery(setup)}`);
  }, [urlRead, setup]);

  const say = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus(s => (s === msg ? '' : s)), 4000);
  };

  const persist = (list: SavedReport[]) => {
    setSaved(list);
    try { window.localStorage.setItem(SAVED_KEY, JSON.stringify(list)); } catch { say('Your browser blocked saving.'); }
  };

  const startYear = period === 0 ? 0 : CURRENT_YEAR - period;

  const sections = useMemo(() => {
    if (!data) return [];
    return selectedMetrics.map(mk => {
      const byYear = new Map<number, Row>();
      for (const ck of selectedCountries) {
        for (const [year, v] of yearSeries(data[mk], ck)) {
          if (year < startYear) continue;
          const row = byYear.get(year) ?? ({ year } as Row);
          row[ck] = v;
          byYear.set(year, row);
        }
      }
      const chartData = [...byYear.values()].sort((a, b) => a.year - b.year);
      const stats = Object.fromEntries(selectedCountries.map(ck => [ck, statsFor(data[mk], ck, startYear)]));
      const fmt = (v: number) => formatMetricValue(mk, v);
      return {
        mk,
        label: metricLabel(mk),
        chartData,
        stats,
        ranks: rankLatest(stats),
        summary: summariseMetric(plain(mk), selectedCountries.map(ck => ({ name: name(ck), stats: stats[ck] })), fmt),
        fmt,
      };
    });
  }, [data, selectedMetrics, selectedCountries, startYear]);

  const downloadCSV = () => {
    const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
    let csv = 'Year,Country,Metric,Value\n';
    for (const s of sections) {
      for (const row of s.chartData) {
        for (const ck of selectedCountries) {
          if (row[ck] !== undefined) csv += `${row.year},${esc(name(ck))},${esc(s.label)},${row[ck]}\n`;
        }
      }
    }
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `economic-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPDF = async () => {
    if (!reportRef.current || sections.length === 0) return;
    setPdfBusy(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;
      const pdf = new jsPDF('p', 'mm', 'a4');
      const W = pdf.internal.pageSize.getWidth();
      const H = pdf.internal.pageSize.getHeight();
      const M = 15;
      const width = W - 2 * M;
      const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

      let y = 40;
      const block = (label: string, text: string) => {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(11);
        pdf.text(label, M, y);
        pdf.setFont('helvetica', 'normal');
        const lines = pdf.splitTextToSize(pdfText(text), width) as string[];
        pdf.text(lines, M, y + 6);
        y += 6 + lines.length * 5 + 6;
      };
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(24);
      pdf.text('Economic report', M, y);
      y += 10;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);
      pdf.text(`Generated ${date} from Global Economic Indicators`, M, y);
      y += 16;
      block('Countries', selectedCountries.map(name).join(', '));
      block('Metrics', selectedMetrics.map(metricLabel).join(', '));
      block('Period', period === 0 ? 'All available years' : `${startYear} to ${CURRENT_YEAR} (last ${period} years)`);
      const link = absoluteUrl(`/reports?${setupToQuery(setup)}`);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Open this report online', M, y);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(37, 99, 235);
      const linkLines = pdf.splitTextToSize(link, width) as string[];
      linkLines.forEach((l, i) => pdf.textWithLink(l, M, y + 6 + i * 5, { url: link }));
      pdf.setTextColor(0, 0, 0);

      const footer = 12;
      const usable = H - 2 * M - footer;
      for (const s of sections) {
        const el = reportRef.current.querySelector<HTMLElement>(`[data-report-section="${s.mk}"]`);
        if (!el) continue;
        const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: isDarkMode ? '#1f2937' : '#ffffff' });
        const pxPerMm = canvas.width / width;
        const sliceH = Math.floor(usable * pxPerMm);
        for (let top = 0; top < canvas.height; top += sliceH) {
          const h = Math.min(sliceH, canvas.height - top);
          const part = document.createElement('canvas');
          part.width = canvas.width;
          part.height = h;
          part.getContext('2d')?.drawImage(canvas, 0, top, canvas.width, h, 0, 0, canvas.width, h);
          pdf.addPage();
          pdf.addImage(part.toDataURL('image/jpeg', 0.85), 'JPEG', M, M, width, h / pxPerMm);
        }
      }

      pdf.addPage();
      y = M + 10;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(18);
      pdf.text('Sources and notes', M, y);
      y += 12;
      pdf.setFontSize(11);
      for (const src of sourcesForMetrics(selectedMetrics)) {
        pdf.setFont('helvetica', 'bold');
        pdf.text(pdfText(`${src.name} (${src.provider})`), M, y);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(37, 99, 235);
        pdf.textWithLink(src.url, M, y + 5, { url: src.url });
        pdf.setTextColor(0, 0, 0);
        y += 13;
        if (y > H - M - footer) { pdf.addPage(); y = M + 10; }
      }
      const notes = pdf.splitTextToSize(
        'Figures are annual and the most recent years are often revised. The summary lines are written by simple rules from the data shown; they describe the figures and do not explain causes. Full definitions are on the methodology page.',
        width,
      ) as string[];
      pdf.text(notes, M, y + 4);

      const pages = pdf.getNumberOfPages();
      pdf.setFontSize(9);
      pdf.setTextColor(107, 114, 128);
      for (let i = 1; i <= pages; i++) {
        pdf.setPage(i);
        pdf.text('Global Economic Indicators', M, H - 8);
        pdf.text(`Page ${i} of ${pages}`, W - M, H - 8, { align: 'right' });
      }
      pdf.save(`economic-report-${new Date().toISOString().slice(0, 10)}.pdf`);
      say('PDF downloaded.');
    } catch (err) {
      console.error('PDF generation failed:', err);
      say('The PDF could not be created. Try again, or download the CSV.');
    } finally {
      setPdfBusy(false);
    }
  };

  const saveReport = () => {
    const nameText = saveName.trim() || `Report ${new Date().toLocaleDateString('en-GB')}`;
    if (saved.length >= MAX_SAVED_REPORTS) { say(`You can keep up to ${MAX_SAVED_REPORTS} reports. Delete one first.`); return; }
    persist([{ ...setup, id: `r-${Date.now()}`, name: nameText.slice(0, 80), savedAt: Date.now() }, ...saved]);
    setSaveName('');
    say(`Saved “${nameText}”.`);
  };

  const copyLink = async (s: ReportSetup) => {
    const url = `${window.location.origin}/reports?${setupToQuery(s)}`;
    try { await navigator.clipboard.writeText(url); say('Link copied.'); } catch { say(url); }
  };

  const tc = isDarkMode ? {
    bg: 'bg-gray-900', card: 'bg-gray-800 border-gray-700', text: 'text-white',
    textSec: 'text-gray-400', grid: '#374151', axis: '#9ca3af',
    tooltip: { backgroundColor: '#1f2937', border: '1px solid #374151', color: '#fff', borderRadius: '8px' } as React.CSSProperties,
    inputBg: 'bg-gray-700 border-gray-600 text-white',
    activeBtn: 'bg-blue-500/20 border-blue-500 text-blue-300', inactiveBtn: 'border-gray-600 text-gray-300',
    rowBorder: 'border-gray-700', head: 'bg-gray-700/50',
  } : {
    bg: 'bg-gray-50', card: 'bg-white border-gray-200', text: 'text-gray-900',
    textSec: 'text-gray-600', grid: '#e5e7eb', axis: '#6b7280',
    tooltip: { backgroundColor: '#fff', border: '1px solid #e5e7eb', color: '#111827', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' } as React.CSSProperties,
    inputBg: 'bg-white border-gray-300 text-gray-900',
    activeBtn: 'bg-blue-50 border-blue-500 text-blue-700', inactiveBtn: 'border-gray-300 text-gray-600',
    rowBorder: 'border-gray-100', head: 'bg-gray-50',
  };
  const smallBtn = `px-2.5 py-1 rounded-md border text-xs ${tc.inactiveBtn} hover:border-blue-500`;

  return (
    <div className={`min-h-screen transition-colors duration-200 ${tc.bg} ${tc.text}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
          <div>
            <h1 className="text-3xl font-bold mb-2">Report Builder</h1>
            <p className={tc.textSec}>Build a report on any countries and metrics, with charts, summary statistics and plain-English highlights.</p>
          </div>
          <ThemeToggle isDarkMode={isDarkMode} />
        </div>

        <PageTakeaways page="reports" isDarkMode={isDarkMode} className="mt-4 mb-4" />

        <p role="status" aria-live="polite" className={`min-h-[1.25rem] text-sm mb-2 ${tc.textSec}`}>{status}</p>

        <section aria-labelledby="rp-templates" className="mb-6">
          <h2 id="rp-templates" className="text-lg font-semibold mb-1">Start from a template</h2>
          <p className={`text-sm mb-3 ${tc.textSec}`}>Each template fills in the countries, metrics and period. You can change anything afterwards.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {REPORT_TEMPLATES.map(t => (
              <button key={t.id} type="button" onClick={() => { setSetup(t.build(setup)); say(`Loaded the ${t.title.toLowerCase()} template.`); }}
                className={`text-left rounded-xl border p-4 hover:border-blue-500 transition-colors ${tc.card}`}>
                <span className="block font-medium text-sm">{t.title}</span>
                <span className={`block text-xs mt-1 ${tc.textSec}`}>{t.description}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <fieldset className={`rounded-xl border p-5 ${tc.card}`}>
            <legend className="sr-only">Countries</legend>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold" aria-hidden>Countries</h3>
              <span className={`text-xs ${tc.textSec}`}>{selectedCountries.length} selected</span>
            </div>
            <div className="max-h-[300px] overflow-y-auto space-y-1 pr-1">
              {COUNTRY_KEYS.map(ck => {
                const on = selectedCountries.includes(ck);
                return (
                  <button key={ck} type="button" aria-pressed={on}
                    onClick={() => update({ countries: on ? selectedCountries.filter(c => c !== ck) : [...selectedCountries, ck] })}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border transition-colors ${on ? tc.activeBtn : tc.inactiveBtn}`}>
                    <span aria-hidden="true" className="inline-flex shrink-0"><CountryFlag countryKey={ck} className="w-5 h-3.5 rounded-sm shrink-0" /></span>
                    <span>{COUNTRY_DISPLAY_NAMES[ck]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className={`rounded-xl border p-5 ${tc.card}`}>
            <legend className="sr-only">Metrics</legend>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold" aria-hidden>Metrics</h3>
              <span className={`text-xs ${tc.textSec}`}>{selectedMetrics.length} selected</span>
            </div>
            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
              {METRIC_CATEGORIES.map(cat => (
                <div key={cat.id} role="group" aria-label={cat.label}>
                  <p className={`text-xs uppercase tracking-wider mb-1 ${tc.textSec}`}>{cat.label}</p>
                  {cat.metrics.map(m => {
                    const id = `rp-m-${cat.id}-${m.key}`;
                    return (
                      <div key={m.key} className="flex items-center gap-2 py-0.5 text-sm">
                        <input id={id} type="checkbox" checked={selectedMetrics.includes(m.key)}
                          onChange={() => update({ metrics: selectedMetrics.includes(m.key) ? selectedMetrics.filter(k => k !== m.key) : [...selectedMetrics, m.key] })}
                          className="rounded" />
                        <label htmlFor={id} className="cursor-pointer">{m.label}</label>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </fieldset>

          <div className={`rounded-xl border p-5 ${tc.card}`}>
            <h3 className="font-semibold mb-3">Options</h3>
            <div role="group" aria-labelledby="rp-period" className="mb-4">
              <p id="rp-period" className={`text-xs mb-1 ${tc.textSec}`}>Time range</p>
              <div className="flex flex-wrap gap-2">
                {PERIODS.map(p => (
                  <button key={p} type="button" aria-pressed={period === p} onClick={() => update({ period: p })}
                    className={`px-3 py-1 rounded text-xs border ${period === p ? tc.activeBtn : tc.inactiveBtn}`}>
                    {periodLabel(p)}
                  </button>
                ))}
              </div>
            </div>
            <label htmlFor="rp-rows" className={`block text-xs mb-1 ${tc.textSec}`}>Rows in each data table</label>
            <select id="rp-rows" value={rows} onChange={e => update({ rows: Number(e.target.value) as RowChoice })}
              className={`w-full mb-5 px-3 py-2 rounded-lg border text-sm ${tc.inputBg}`}>
              {ROW_CHOICES.map(r => <option key={r} value={r}>{rowsLabel(r)}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={downloadCSV} disabled={sections.length === 0}
                className="px-4 py-2 rounded-lg bg-green-700 text-white text-sm hover:bg-green-800 disabled:opacity-50">
                Download CSV
              </button>
              <button type="button" onClick={downloadPDF} disabled={sections.length === 0 || pdfBusy}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 disabled:opacity-50">
                {pdfBusy ? 'Building PDF…' : 'Download PDF'}
              </button>
            </div>
            <div className="mt-5">
              <label htmlFor="rp-save" className={`block text-xs mb-1 ${tc.textSec}`}>Save this report in your browser</label>
              <div className="flex gap-2">
                <input id="rp-save" value={saveName} onChange={e => setSaveName(e.target.value)} placeholder="Report name" maxLength={80}
                  onKeyDown={e => { if (e.key === 'Enter') saveReport(); }}
                  className={`flex-1 min-w-0 px-3 py-2 rounded-lg border text-sm ${tc.inputBg}`} />
                <button type="button" onClick={saveReport} className={`px-3 py-2 rounded-lg border text-sm ${tc.inactiveBtn} hover:border-blue-500`}>Save</button>
              </div>
              <button type="button" onClick={() => copyLink(setup)} className={`mt-2 text-xs underline underline-offset-2 ${tc.textSec}`}>
                Copy a link to this report
              </button>
            </div>
          </div>
        </div>

        {saved.length > 0 && (
          <section aria-labelledby="rp-saved" className={`rounded-xl border p-5 mb-6 ${tc.card}`}>
            <h2 id="rp-saved" className="font-semibold mb-3">My reports ({saved.length} of {MAX_SAVED_REPORTS})</h2>
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {saved.map(r => (
                <li key={r.id} className="py-2 flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="flex-1 min-w-0">
                    {renaming?.id === r.id ? (
                      <form className="flex gap-2" onSubmit={e => {
                        e.preventDefault();
                        persist(saved.map(x => (x.id === r.id ? { ...x, name: renaming.name.trim().slice(0, 80) || x.name } : x)));
                        setRenaming(null);
                      }}>
                        <label htmlFor={`rn-${r.id}`} className="sr-only">New name</label>
                        <input id={`rn-${r.id}`} autoFocus value={renaming.name} onChange={e => setRenaming({ id: r.id, name: e.target.value })}
                          className={`flex-1 min-w-0 px-2 py-1 rounded border text-sm ${tc.inputBg}`} />
                        <button type="submit" className={smallBtn}>Save</button>
                        <button type="button" onClick={() => setRenaming(null)} className={smallBtn}>Cancel</button>
                      </form>
                    ) : (
                      <>
                        <p className="text-sm font-medium truncate">{r.name}</p>
                        <p className={`text-xs truncate ${tc.textSec}`}>
                          {r.countries.map(name).join(', ')} · {r.metrics.length} metric{r.metrics.length === 1 ? '' : 's'} · {periodLabel(r.period)}
                        </p>
                      </>
                    )}
                  </div>
                  {renaming?.id !== r.id && (
                    <div className="flex flex-wrap gap-1.5 shrink-0">
                      <button type="button" className={smallBtn} onClick={() => { setSetup({ countries: r.countries, metrics: r.metrics, period: r.period, rows: r.rows }); say(`Opened “${r.name}”.`); }}>Open</button>
                      <button type="button" className={smallBtn} onClick={() => setRenaming({ id: r.id, name: r.name })} aria-label={`Rename ${r.name}`}>Rename</button>
                      <button type="button" className={smallBtn} onClick={() => copyLink(r)} aria-label={`Copy link to ${r.name}`}>Copy link</button>
                      <button type="button" className={`${smallBtn} text-red-600 dark:text-red-400`} onClick={() => persist(saved.filter(x => x.id !== r.id))} aria-label={`Delete ${r.name}`}>Delete</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {failed && (
          <div role="alert" className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-4 mb-6 text-sm flex flex-wrap items-center gap-3">
            The report data couldn&apos;t be loaded.
            <button type="button" onClick={load} className="px-3 py-1 rounded-lg bg-blue-600 text-white">Try again</button>
          </div>
        )}

        <div ref={reportRef} className={`rounded-xl border p-4 sm:p-6 ${tc.card}`}>
          <h2 className="text-xl font-semibold mb-6">Report preview</h2>
          {loading ? (
            <div className="flex flex-col items-center gap-4 py-16">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className={tc.textSec}>Loading the report data…</p>
            </div>
          ) : selectedMetrics.length === 0 || selectedCountries.length === 0 ? (
            <p className={tc.textSec}>Select at least one country and one metric, or start from a template.</p>
          ) : (
            <div className="space-y-12">
              {sections.map(s => {
                const tableRows = [...s.chartData].reverse();
                const shown = rows === 0 ? tableRows : tableRows.slice(0, rows);
                return (
                  <section key={s.mk} id={slugify(s.label)} data-report-section={s.mk} aria-labelledby={`rp-h-${s.mk}`} className="p-1">
                    <div className="flex items-start justify-between gap-2 flex-wrap mb-3">
                      <h3 id={`rp-h-${s.mk}`} className="text-lg font-semibold">{s.label}</h3>
                      <div className="flex items-center gap-2 flex-wrap shrink-0" data-html2canvas-ignore="true">
                        <SocialShareMenu title={s.label} isDarkMode={isDarkMode} />
                      </div>
                    </div>
                    <ul className={`mb-4 space-y-1 text-sm list-disc pl-5 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                      {s.summary.map(line => <li key={line}>{line}</li>)}
                    </ul>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={s.chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={tc.grid} />
                          <XAxis dataKey="year" stroke={tc.axis} tick={{ fontSize: 11 }} />
                          <YAxis stroke={tc.axis} tick={{ fontSize: 11 }} width={48} />
                          <Tooltip contentStyle={tc.tooltip} formatter={(v: number) => s.fmt(v)} />
                          <Legend wrapperStyle={{ fontSize: 12 }} />
                          {selectedCountries.map((ck, i) => (
                            <Line key={ck} type="monotone" dataKey={ck} name={name(ck)}
                              stroke={COLORS[i % COLORS.length]} dot={false} strokeWidth={2} connectNulls isAnimationActive={false} />
                          ))}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="overflow-x-auto mt-4">
                      <table className="w-full text-xs">
                        <caption className={`text-left text-xs font-medium mb-1 ${tc.textSec}`}>Summary statistics, {periodLabel(period).toLowerCase()}</caption>
                        <thead>
                          <tr className={tc.head}>
                            <th scope="col" className="text-left px-2 py-1">Country</th>
                            <th scope="col" className="text-right px-2 py-1">Latest</th>
                            <th scope="col" className="text-right px-2 py-1">Average</th>
                            <th scope="col" className="text-right px-2 py-1">High</th>
                            <th scope="col" className="text-right px-2 py-1">Low</th>
                            <th scope="col" className="text-right px-2 py-1">Rank</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedCountries.map(ck => {
                            const st = s.stats[ck];
                            return (
                              <tr key={ck} className={`border-t ${tc.rowBorder}`}>
                                <th scope="row" className="text-left px-2 py-1 font-normal">
                                  <span className="inline-flex items-center gap-1.5">
                                    <span aria-hidden="true" className="inline-flex shrink-0"><CountryFlag countryKey={ck} className="w-4 h-3 rounded-sm shrink-0" /></span>{name(ck)}
                                  </span>
                                </th>
                                {st ? (
                                  <>
                                    <td className="text-right px-2 py-1 tabular-nums">{s.fmt(st.latest.value)} <span className={tc.textSec}>({st.latest.year})</span></td>
                                    <td className="text-right px-2 py-1 tabular-nums">{s.fmt(st.average)}</td>
                                    <td className="text-right px-2 py-1 tabular-nums">{s.fmt(st.high.value)} <span className={tc.textSec}>({st.high.year})</span></td>
                                    <td className="text-right px-2 py-1 tabular-nums">{s.fmt(st.low.value)} <span className={tc.textSec}>({st.low.year})</span></td>
                                    <td className="text-right px-2 py-1 tabular-nums">{s.ranks[ck]} of {Object.keys(s.ranks).length}</td>
                                  </>
                                ) : (
                                  <td colSpan={5} className={`text-right px-2 py-1 ${tc.textSec}`}>No data in this period</td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="overflow-x-auto mt-4">
                      <table className="w-full text-xs">
                        <caption className={`text-left text-xs font-medium mb-1 ${tc.textSec}`}>
                          Data, newest first ({rows === 0 ? `all ${tableRows.length} years` : `latest ${Math.min(rows, tableRows.length)} of ${tableRows.length} years`})
                        </caption>
                        <thead>
                          <tr className={tc.head}>
                            <th scope="col" className="text-left px-2 py-1">Year</th>
                            {selectedCountries.map(ck => (
                              <th key={ck} scope="col" className="text-right px-2 py-1">{name(ck)}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {shown.map(row => (
                            <tr key={row.year} className={`border-t ${tc.rowBorder}`}>
                              <th scope="row" className="text-left px-2 py-1 font-normal">{row.year}</th>
                              {selectedCountries.map(ck => (
                                <td key={ck} className="text-right px-2 py-1 tabular-nums">
                                  {row[ck] !== undefined ? s.fmt(row[ck]) : '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-10">
          <RelatedPages currentPath="/reports" isDarkMode={isDarkMode} />
        </div>
      </div>
    </div>
  );
}
