import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  History,
  Layers,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sun,
  Trash2,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppSettings, Deck, GameHistoryEntry, Language, PlayedCardEntry } from '../types';
import { t } from '../data/i18n';

type SettingsTab = 'general' | 'decks' | 'history' | 'rules';

interface SettingsDrawerProps {
  open: boolean;
  initialTab?: SettingsTab;
  settings: AppSettings;
  wakeLockSupported: boolean;
  isInstalled: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  decks: Deck[];
  playedCardRegistry: Record<string, PlayedCardEntry>;
  history: GameHistoryEntry[];
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onTriggerInstall: () => void;
  onRequestReinstall: () => void;
  onCreateDeck: (name: string, desc: string) => void;
  onAddWordToDeck: (deckId: string, cat: string, word: string) => void;
  onRequestResetDeck: (deckId: string) => void;
  onRequestDeleteDeck: (deckId: string) => void;
  onRestoreDefaultDecks: () => void;
  onReturnCardToPool: (cardId: string) => void;
  onRequestClearHistory: () => void;
}

function formatClock(secs: number): string {
  const m = Math.floor(Math.max(0, secs) / 60);
  const s = Math.max(0, secs) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  initialTab = 'general',
  settings,
  wakeLockSupported,
  isInstalled,
  isInstallable,
  isIOS,
  decks,
  playedCardRegistry,
  history,
  onClose,
  onUpdateSettings,
  onTriggerInstall,
  onRequestReinstall,
  onCreateDeck,
  onAddWordToDeck,
  onRequestResetDeck,
  onRequestDeleteDeck,
  onRestoreDefaultDecks,
  onReturnCardToPool,
  onRequestClearHistory,
}) => {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [showNewDeckForm, setShowNewDeckForm] = useState(false);
  const [deckName, setDeckName] = useState('');
  const [deckDesc, setDeckDesc] = useState('');
  const [expandedDeckId, setExpandedDeckId] = useState<string | null>(null);
  const [wordCat, setWordCat] = useState('');
  const [wordVal, setWordVal] = useState('');

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const lang: Language = settings.lang;
  const isDark = settings.theme === 'dark';

  const totalGames = history.length;
  const wins = history.filter((h) => h.result === 'victory').length;
  const winrate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;
  const playedEntries = Object.values(playedCardRegistry).sort(
    (a, b) => b.timestamp - a.timestamp
  );

  const handleSaveDeck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckName.trim()) return;
    onCreateDeck(deckName.trim(), deckDesc.trim());
    setDeckName('');
    setDeckDesc('');
    setShowNewDeckForm(false);
  };

  const handleAddWord = (e: React.FormEvent, deckId: string) => {
    e.preventDefault();
    if (!wordCat.trim() || !wordVal.trim()) return;
    onAddWordToDeck(deckId, wordCat.trim().toUpperCase(), wordVal.trim().toUpperCase());
    setWordCat('');
    setWordVal('');
  };

  const renderToggle = (
    checked: boolean,
    onChange: () => void,
    ariaLabel: string,
    disabled = false
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 disabled:opacity-40 ${
        checked ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
      }`}
    >
      <span
        className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4 animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'settingsTitle')}
      onClick={onClose}
    >
      <div
        className="flex h-[88dvh] sm:h-[80dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[var(--border-hairline)] bg-[var(--canvas)] animate-sheet sm:animate-modal"
        style={{ boxShadow: 'var(--shadow-elevated)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle (Mobile) + Drawer Header */}
        <div className="shrink-0 border-b border-[var(--border-hairline)] bg-[var(--surface)] px-4 pt-2.5 pb-3">
          <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-[var(--border-strong)] sm:hidden" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              {t(lang, 'settingsTitle')}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--ink)] transition-transform active:scale-95"
              aria-label={t(lang, 'close')}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 4-Tab Segmented Navigation inside Settings */}
          <div className="mt-3 grid grid-cols-4 gap-1 rounded-2xl bg-[var(--surface-subtle)] p-1">
            {(
              [
                { id: 'general', label: t(lang, 'settingsTabGeneral'), Icon: Sliders },
                { id: 'decks', label: t(lang, 'settingsTabDecks'), Icon: Layers },
                { id: 'history', label: t(lang, 'settingsTabHistory'), Icon: History },
                { id: 'rules', label: t(lang, 'settingsTabRules'), Icon: BookOpen },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-all duration-150 whitespace-nowrap ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--accent)] shadow-sm'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Drawer Body */}
        <div className="thin-scroll flex-1 overflow-y-auto px-4 py-4 safe-bottom">
          {/* TAB 1: GENERAL SETTINGS */}
          {tab === 'general' && (
            <div className="space-y-4">
              {/* Crafted Light / Dark Theme Selector */}
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">
                  {t(lang, 'settingTheme')}
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'dark' })}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-bold transition-all duration-200 ${
                      isDark
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]'
                    }`}
                  >
                    <Moon className="h-4 w-4 transition-transform duration-300" />
                    <span>{t(lang, 'themeDark')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'light' })}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-bold transition-all duration-200 ${
                      !isDark
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]'
                    }`}
                  >
                    <Sun className="h-4 w-4 transition-transform duration-300" />
                    <span>{t(lang, 'themeLight')}</span>
                  </button>
                </div>
              </div>

              {/* Core Switches List */}
              <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]">
                {/* Keep Screen Awake */}
                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--ink)]">
                        {t(lang, 'settingWakeLock')}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {wakeLockSupported
                          ? t(lang, 'settingWakeLockDesc')
                          : t(lang, 'wakeLockUnsupported')}
                      </div>
                    </div>
                  </div>
                  {renderToggle(
                    settings.keepScreenAwake,
                    () => onUpdateSettings({ keepScreenAwake: !settings.keepScreenAwake }),
                    t(lang, 'settingWakeLock'),
                    !wakeLockSupported
                  )}
                </div>

                {/* No Repeat Words */}
                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--emerald)]" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--ink)]">
                        {t(lang, 'settingNoRepeat')}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {t(lang, 'settingNoRepeatDesc')}
                      </div>
                    </div>
                  </div>
                  {renderToggle(
                    settings.excludePlayedCards,
                    () => onUpdateSettings({ excludePlayedCards: !settings.excludePlayedCards }),
                    t(lang, 'settingNoRepeat')
                  )}
                </div>

                {/* Sound Effects */}
                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-start gap-3 min-w-0">
                    {settings.soundEnabled ? (
                      <Volume2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                    ) : (
                      <VolumeX className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ink-muted)]" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--ink)]">
                        {t(lang, 'settingSound')}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {t(lang, 'settingSoundDesc')}
                      </div>
                    </div>
                  </div>
                  {renderToggle(
                    settings.soundEnabled,
                    () => onUpdateSettings({ soundEnabled: !settings.soundEnabled }),
                    t(lang, 'settingSound')
                  )}
                </div>

                {/* Haptic Feedback */}
                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <Vibrate className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--ink)]">
                        {t(lang, 'settingHaptics')}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {t(lang, 'settingHapticsDesc')}
                      </div>
                    </div>
                  </div>
                  {renderToggle(
                    settings.hapticsEnabled,
                    () => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled }),
                    t(lang, 'settingHaptics')
                  )}
                </div>
              </div>

              {/* Offline PWA & Safe Reinstall Section */}
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">
                  {t(lang, 'sectionAppOffline')}
                </div>

                {isInstalled ? (
                  <div className="flex items-center gap-2.5 rounded-xl bg-[var(--emerald-soft)] px-3.5 py-2.5 text-xs font-bold text-[var(--emerald)]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{t(lang, 'installedBadge')}</span>
                  </div>
                ) : (isInstallable || isIOS) ? (
                  <button
                    type="button"
                    onClick={onTriggerInstall}
                    className="flex w-full min-h-[48px] items-center justify-between gap-3 rounded-xl bg-[var(--accent)] px-4 text-left text-sm font-bold text-[var(--accent-fg)] transition-transform active:scale-[0.985]"
                  >
                    <div className="min-w-0">
                      <div>{t(lang, 'installAppBtn')}</div>
                      <div className="text-[11px] font-medium opacity-80">
                        {t(lang, 'installAppDesc')}
                      </div>
                    </div>
                    <Download className="h-5 w-5 shrink-0" />
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={onRequestReinstall}
                  className="flex w-full min-h-[50px] items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-left transition-colors hover:border-[var(--border-strong)] active:scale-[0.99]"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--ink)]">
                      {t(lang, 'reinstallBtn')}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {t(lang, 'reinstallDesc')}
                    </div>
                  </div>
                  <RefreshCw className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: DECKS STUDIO */}
          {tab === 'decks' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewDeckForm((v) => !v)}
                  className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-bold text-[var(--accent-fg)] active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t(lang, 'createDeck')}</span>
                </button>
                <button
                  type="button"
                  onClick={onRestoreDefaultDecks}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] active:scale-[0.98]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t(lang, 'restoreDefaults')}</span>
                </button>
              </div>

              {showNewDeckForm && (
                <form
                  onSubmit={handleSaveDeck}
                  className="space-y-2.5 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-4"
                >
                  <input
                    type="text"
                    value={deckName}
                    onChange={(e) => setDeckName(e.target.value)}
                    placeholder={t(lang, 'deckNamePlaceholder')}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={deckDesc}
                    onChange={(e) => setDeckDesc(e.target.value)}
                    placeholder={t(lang, 'deckDescPlaceholder')}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewDeckForm(false)}
                      className="min-h-[40px] rounded-xl px-3.5 text-xs font-semibold text-[var(--ink-muted)]"
                    >
                      {t(lang, 'cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={!deckName.trim()}
                      className="min-h-[40px] rounded-xl bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-fg)] disabled:opacity-40"
                    >
                      {t(lang, 'confirm')}
                    </button>
                  </div>
                </form>
              )}

              {decks.map((deck) => {
                const total = deck.cards.length;
                const played = deck.cards.filter((c) => Boolean(playedCardRegistry[c.id])).length;
                const title = lang === 'ru' ? deck.name : deck.nameEn || deck.name;
                const isExpanded = expandedDeckId === deck.id;

                return (
                  <div
                    key={deck.id}
                    className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--ink)]">{title}</div>
                        <div className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
                          {total} {t(lang, 'wordsCount')} · {played} {t(lang, 'playedCount')}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {deck.isCustom && (
                          <button
                            type="button"
                            onClick={() => setExpandedDeckId(isExpanded ? null : deck.id)}
                            className="flex h-9 items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-semibold text-[var(--ink)]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>{t(lang, 'addWordBtn')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRequestResetDeck(deck.id)}
                          disabled={played === 0}
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)] disabled:opacity-35"
                          title={t(lang, 'resetDeckShort')}
                          aria-label={t(lang, 'resetDeckShort')}
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                        {deck.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRequestDeleteDeck(deck.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]"
                            aria-label={t(lang, 'deleteDeckTitle')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && deck.isCustom && (
                      <form
                        onSubmit={(e) => handleAddWord(e, deck.id)}
                        className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-3"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={wordCat}
                            onChange={(e) => setWordCat(e.target.value)}
                            placeholder={t(lang, 'addWordCatPlaceholder')}
                            className="min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={wordVal}
                            onChange={(e) => setWordVal(e.target.value)}
                            placeholder={t(lang, 'addWordValPlaceholder')}
                            className="min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={!wordCat.trim() || !wordVal.trim()}
                          className="min-h-[40px] w-full rounded-xl bg-[var(--accent)] text-xs font-bold text-[var(--accent-fg)] disabled:opacity-40"
                        >
                          {t(lang, 'addWordBtn')}
                        </button>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: HISTORY & USED WORDS REGISTRY */}
          {tab === 'history' && (
            <div className="space-y-4">
              {/* Compact 3-Column Metrics */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 text-center">
                  <div className="font-mono-num text-xl font-bold text-[var(--ink)]">
                    {totalGames}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                    {t(lang, 'statGames')}
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 text-center">
                  <div className="font-mono-num text-xl font-bold text-[var(--emerald)]">
                    {winrate}%
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                    {t(lang, 'statWinrate')}
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 text-center">
                  <div className="font-mono-num text-xl font-bold text-[var(--accent)]">
                    {playedEntries.length}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                    {t(lang, 'statUsedWords')}
                  </div>
                </div>
              </div>

              {/* Used Words Registry */}
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  {t(lang, 'registryTitle')}
                </h3>
                {playedEntries.length === 0 ? (
                  <p className="mt-2 text-xs text-[var(--ink-muted)]">
                    {t(lang, 'registryEmpty')}
                  </p>
                ) : (
                  <div className="mt-2.5 divide-y divide-[var(--border-hairline)]">
                    {playedEntries.slice(0, 40).map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[var(--ink)]">
                            {entry.word}
                          </div>
                          <div className="truncate text-[11px] text-[var(--ink-muted)]">
                            {entry.cat} · {entry.deckName}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onReturnCardToPool(entry.id)}
                          className="shrink-0 min-h-[34px] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--ink)] active:scale-95"
                        >
                          {t(lang, 'returnToPool')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Matches */}
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  {t(lang, 'historyTitle')}
                </h3>
                {history.length === 0 ? (
                  <p className="mt-2 text-xs text-[var(--ink-muted)]">
                    {t(lang, 'historyEmpty')}
                  </p>
                ) : (
                  <div className="mt-2.5 divide-y divide-[var(--border-hairline)]">
                    {history.slice(0, 20).map((item) => {
                      const vic = item.result === 'victory';
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-xs font-bold ${
                                  vic ? 'text-[var(--emerald)]' : 'text-[var(--danger)]'
                                }`}
                              >
                                {vic ? '✓' : '✕'}
                              </span>
                              <span className="truncate text-xs font-bold text-[var(--ink)]">
                                {item.word}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-[var(--ink-muted)] tabular-nums">
                              {item.cat} · {item.rounds}/7 · {formatClock(item.duration)}
                            </div>
                          </div>
                          <div className="shrink-0 text-[11px] text-[var(--ink-muted)]">
                            {item.guideName || ''}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {(history.length > 0 || playedEntries.length > 0) && (
                <button
                  type="button"
                  onClick={onRequestClearHistory}
                  className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-xs font-bold text-[var(--danger)] active:scale-[0.99]"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>{t(lang, 'clearHistoryBtn')}</span>
                </button>
              )}
            </div>
          )}

          {/* TAB 4: RULES */}
          {tab === 'rules' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
                <p className="text-sm leading-relaxed text-[var(--ink)]">
                  {t(lang, 'rulesIntro')}
                </p>
              </div>

              {(
                [
                  ['rule1Title', 'rule1Body'],
                  ['rule2Title', 'rule2Body'],
                  ['rule3Title', 'rule3Body'],
                  ['rule4Title', 'rule4Body'],
                ] as const
              ).map(([titleKey, bodyKey]) => (
                <div
                  key={titleKey}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4"
                >
                  <h4 className="font-display text-sm font-bold text-[var(--accent)]">
                    {t(lang, titleKey)}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {t(lang, bodyKey)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
