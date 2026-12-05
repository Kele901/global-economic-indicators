'use client';

import { useCallback, useEffect, useState } from 'react';

// "Expand all" for the history periods, and opening the period named in the
// URL hash so links such as #early-modern land on an open section.

export default function HistoryControls({ containerId }: { containerId: string }) {
  const [allOpen, setAllOpen] = useState(false);

  const periods = useCallback(
    () => Array.from(document.getElementById(containerId)?.querySelectorAll('details') ?? []),
    [containerId],
  );

  useEffect(() => {
    const container = document.getElementById(containerId);
    const sync = () => setAllOpen(periods().every(d => d.open));
    const openFromHash = () => {
      let id = '';
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return;
      }
      const target = id ? document.getElementById(id) : null;
      if (target instanceof HTMLDetailsElement && container?.contains(target)) target.open = true;
    };

    openFromHash();
    sync();
    // `toggle` does not bubble, so listen in the capture phase.
    container?.addEventListener('toggle', sync, true);
    window.addEventListener('hashchange', openFromHash);
    return () => {
      container?.removeEventListener('toggle', sync, true);
      window.removeEventListener('hashchange', openFromHash);
    };
  }, [containerId, periods]);

  const toggleAll = () => {
    const next = !allOpen;
    for (const d of periods()) d.open = next;
    setAllOpen(next);
  };

  return (
    <button
      type="button"
      onClick={toggleAll}
      aria-controls={containerId}
      className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
    >
      {allOpen ? 'Collapse all periods' : 'Expand all periods'}
    </button>
  );
}
