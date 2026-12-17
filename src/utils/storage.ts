import { DEFAULT_DECKS } from '../data/decks';
import { AppState } from '../types';

// Strictly namespaced storage key — never collides with other GitHub Pages apps on the same origin
export const STORAGE_KEY = 'mw_companion_v2_state';
const LEGACY_KEY = 'master_word_offline_state_v1';
const CACHE_PREFIX = 'mw-companion-';

export function createInitialState(): AppState {
  return {
    settings: {
      theme: 'dark',
      lang: 'ru',
      soundEnabled: true,
      hapticsEnabled: true,
      keepScreenAwake: true,
      excludePlayedCards: true,
    },
    players: [],
    selectedGuideId: null,
    selectedDeckId: 'base-deck',
    selectedTimerDuration: 90,
    decks: structuredClone(DEFAULT_DECKS),
    playedCardRegistry: {},
    history: [],
    game: {
      inProgress: false,
      deckId: 'base-deck',
      card: null,
      guideId: null,
      guideName: '',
      players: [],
      round: 1,
      roundThumbs: [0, 0, 0, 0, 0, 0, 0],
      timerDuration: 90,
      timerRemaining: 90,
      timerRunning: false,
      elapsedSeconds: 0,
      wordConfirmedByGuide: false,
    },
  };
}

export function loadAppState(): AppState {
  const base = createInitialState();
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<AppState>;
      const mergedDecks =
        Array.isArray(parsed.decks) && parsed.decks.length > 0
          ? ensureBuiltInDecksPresent(parsed.decks)
          : base.decks;

      return {
        ...base,
        ...parsed,
        settings: { ...base.settings, ...(parsed.settings || {}) },
        players: Array.isArray(parsed.players) ? parsed.players : [],
        decks: mergedDecks,
        playedCardRegistry: parsed.playedCardRegistry || {},
        history: Array.isArray(parsed.history) ? parsed.history : [],
        game: {
          ...base.game,
          ...(parsed.game || {}),
          // Never auto-run countdown immediately after reload so player doesn't lose seconds unexpectedly
          timerRunning: false,
        },
      };
    }

    // One-time gentle migration from v1 prototype key (read-only, never clears storage)
    const rawV1 = localStorage.getItem(LEGACY_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1);
      const migrated: AppState = {
        ...base,
        settings: {
          ...base.settings,
          theme: legacy.theme === 'light' ? 'light' : 'dark',
          lang: legacy.lang === 'en' ? 'en' : 'ru',
          soundEnabled: legacy.soundEnabled !== false,
          excludePlayedCards: legacy.excludePlayedCards !== false,
        },
        selectedDeckId: legacy.selectedDeckId || 'base-deck',
        decks:
          Array.isArray(legacy.decks) && legacy.decks.length > 0
            ? ensureBuiltInDecksPresent(legacy.decks)
            : base.decks,
        playedCardRegistry: legacy.playedCardRegistry || {},
        history: Array.isArray(legacy.history)
          ? legacy.history.map((h: Record<string, unknown>) => ({
              id: String(h.id || 'h-' + Date.now()),
              date: String(h.date || ''),
              result: h.result === 'victory' ? 'victory' : 'defeat',
              cat: String(h.cat || ''),
              word: String(h.word || ''),
              deckName: String(h.deckName || ''),
              guideName: '',
              playersCount: 0,
              rounds: Number(h.rounds || 1),
              roundThumbs: [0, 0, 0, 0, 0, 0, 0],
              duration: Number(h.duration || 0),
            }))
          : [],
      };
      saveAppState(migrated);
      return migrated;
    }
  } catch (err) {
    console.warn('Could not load saved state:', err);
  }
  return base;
}

function ensureBuiltInDecksPresent(savedDecks: AppState['decks']): AppState['decks'] {
  const existingIds = new Set(savedDecks.map((d) => d.id));
  const missingBuiltIns = DEFAULT_DECKS.filter((d) => !existingIds.has(d.id));
  return [...savedDecks, ...structuredClone(missingBuiltIns)];
}

export function saveAppState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('Could not save state:', err);
    return false;
  }
}

/**
 * Safely reinstalls/refreshes ONLY this app's Service Worker and caches (prefixed with `mw-companion-`)
 * while preserving 100% of saves in localStorage and NEVER touching any other GitHub Pages app on the same domain.
 */
export async function reinstallAppPreservingSaves(currentState: AppState): Promise<void> {
  // 1. Guarantee latest state is persisted before refresh
  saveAppState({
    ...currentState,
    game: {
      ...currentState.game,
      timerRunning: false,
    },
  });

  // 2. Delete ONLY caches belonging to Master Word Companion
  if ('caches' in window) {
    try {
      const cacheNames = await caches.keys();
      const ownCaches = cacheNames.filter(
        (name) =>
          name.startsWith(CACHE_PREFIX) ||
          name.includes('mw-companion')
      );
      await Promise.all(ownCaches.map((name) => caches.delete(name)));
    } catch (err) {
      console.warn('Scoped cache cleanup skipped:', err);
    }
  }

  // 3. Unregister ONLY the Service Worker for THIS app's current directory scope (not other GitHub Pages apps)
  if ('serviceWorker' in navigator) {
    try {
      const currentScopeUrl = new URL('./', window.location.href).href;
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        regs
          .filter((reg) => reg.scope === currentScopeUrl || reg.scope === currentScopeUrl.replace(/\/$/, ''))
          .map((reg) => reg.unregister())
      );
    } catch (err) {
      console.warn('Scoped SW unregister skipped:', err);
    }
  }

  // 4. Reload cleanly with cache-busting parameter
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('refresh', String(Date.now()));
  window.location.replace(nextUrl.toString());
}
