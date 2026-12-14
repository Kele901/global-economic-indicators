'use client';

import { parseState, toNotify, metricLabel, formatReading, type WatchState, type WatchlistItem } from '../utils/watchlist';
import { COUNTRY_DISPLAY_NAMES, type CountryKey } from '../utils/countryMappings';

const STATE_KEY = 'economic-watchlist-state';
const NOTIFY_KEY = 'economic-watchlist-notify';

export function readWatchState(): WatchState {
  try {
    return parseState(localStorage.getItem(STATE_KEY));
  } catch {
    return parseState(null);
  }
}

export function writeWatchState(state: WatchState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationsOn(): boolean {
  try {
    return notificationsSupported() && Notification.permission === 'granted' && localStorage.getItem(NOTIFY_KEY) === '1';
  } catch {
    return false;
  }
}

export async function enableNotifications(): Promise<boolean> {
  if (!notificationsSupported()) return false;
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  const on = permission === 'granted';
  try {
    localStorage.setItem(NOTIFY_KEY, on ? '1' : '0');
  } catch { /* ignore */ }
  return on;
}

export function disableNotifications(): void {
  try {
    localStorage.setItem(NOTIFY_KEY, '0');
  } catch { /* ignore */ }
}

/**
 * Shows one browser notification per alert that has started triggering and hasn't been announced yet,
 * and records which alerts have been announced. Does nothing unless the user turned notifications on.
 */
export function announceTriggers(items: WatchlistItem[], triggeredNow: string[], values: Record<string, number>): void {
  const state = readWatchState();
  const { announce, notified } = toNotify(triggeredNow, state);
  if (notificationsOn()) {
    for (const id of announce.slice(0, 5)) {
      const item = items.find(i => i.id === id);
      if (!item || !item.threshold) continue;
      const country = COUNTRY_DISPLAY_NAMES[item.country as CountryKey] ?? item.country;
      try {
        new Notification(`Watchlist alert: ${country}`, {
          body: `${metricLabel(item)} is ${formatReading(item, values[id])}, ${item.threshold.direction} your ${item.threshold.value} threshold.`,
          tag: `watchlist-${id}`,
          icon: '/icon.svg',
        });
      } catch { /* some browsers only allow notifications from a service worker */ }
    }
  }
  writeWatchState({ ...state, notified: notificationsOn() ? notified : state.notified.filter(id => triggeredNow.includes(id)) });
}
