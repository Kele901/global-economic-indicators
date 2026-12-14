import { useState, useEffect, useCallback } from 'react';
import { MAX_ITEMS, makeItem, mergeDrafts, type WatchlistItem } from '../utils/watchlist';

export type { WatchlistItem } from '../utils/watchlist';

type Draft = Omit<WatchlistItem, 'id' | 'addedAt'>;

const STORAGE_KEY = 'economic-watchlist';

export function useWatchlist() {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setItems(JSON.parse(stored));
    } catch { /* ignore */ }
    setLoaded(true);
  }, []);

  const persist = useCallback((newItems: WatchlistItem[]) => {
    setItems(newItems);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(newItems)); } catch { /* ignore */ }
  }, []);

  const addItem = useCallback((item: Draft) => {
    if (items.length >= MAX_ITEMS) return;
    persist([...items, makeItem(item)]);
  }, [items, persist]);

  const removeItem = useCallback((id: string) => {
    persist(items.filter(i => i.id !== id));
  }, [items, persist]);

  const updateThreshold = useCallback((id: string, threshold?: WatchlistItem['threshold']) => {
    persist(items.map(i => i.id === id ? { ...i, threshold } : i));
  }, [items, persist]);

  const mergeItems = useCallback((drafts: Draft[]) => {
    persist(mergeDrafts(items, drafts));
  }, [items, persist]);

  const replaceItems = useCallback((drafts: Draft[]) => {
    persist(mergeDrafts([], drafts));
  }, [persist]);

  return { items, loaded, addItem, removeItem, updateThreshold, mergeItems, replaceItems };
}
