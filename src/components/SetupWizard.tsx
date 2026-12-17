import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Crown,
  Layers,
  Plus,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  UserPlus,
  X,
} from 'lucide-react';
import { Deck, Language, PlayedCardEntry, Player } from '../types';
import { t } from '../data/i18n';

interface SetupWizardProps {
  step: 1 | 2 | 3;
  lang: Language;
  players: Player[];
  selectedGuideId: string | null;
  decks: Deck[];
  selectedDeckId: string;
  selectedTimerDuration: number;
  excludePlayedCards: boolean;
  playedCardRegistry: Record<string, PlayedCardEntry>;
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (id: string) => void;
  onSelectGuide: (id: string) => void;
  onRandomGuide: () => void;
  onSelectDeck: (id: string) => void;
  onResetDeckPlayed: (deckId: string) => void;
  onOpenDeckStudio: () => void;
  onSelectTimer: (seconds: number) => void;
  onBack: () => void;
  onNext: () => void;
  onStartMatch: () => void;
}

const TIMER_OPTIONS = [
  { value: 0, labelKey: 'noTimer', subKey: 'noTimerSub' },
  { value: 60, labelKey: 'sec60', subKey: 'sec60Sub' },
  { value: 90, labelKey: 'sec90', subKey: 'sec90Sub' },
  { value: 120, labelKey: 'sec120', subKey: 'sec120Sub' },
  { value: 180, labelKey: 'sec180', subKey: 'sec180Sub' },
] as const;

export const SetupWizard: React.FC<SetupWizardProps> = ({
  step,
  lang,
  players,
  selectedGuideId,
  decks,
  selectedDeckId,
  selectedTimerDuration,
  excludePlayedCards,
  playedCardRegistry,
  onAddPlayer,
  onRemovePlayer,
  onSelectGuide,
  onRandomGuide,
  onSelectDeck,
  onResetDeckPlayed,
  onOpenDeckStudio,
  onSelectTimer,
  onBack,
  onNext,
  onStartMatch,
}) => {
  const [newName, setNewName] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned) return;
    onAddPlayer(cleaned);
    setNewName('');
  };

  const selectedDeck = decks.find((d) => d.id === selectedDeckId) || decks[0];
  const selectedGuide =
    players.find((p) => p.id === selectedGuideId) || players[0] || null;

  const getDeckCounts = (deck: Deck) => {
    const total = deck.cards.length;
    const played = deck.cards.filter((c) => Boolean(playedCardRegistry[c.id])).length;
    const remaining = Math.max(0, total - played);
    return { total, played, remaining };
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-xl flex-col justify-between py-3 sm:py-6 safe-x safe-bottom">
      {/* Compact Step Progress Header */}
      <div className="shrink-0">
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)] tabular-nums">
          <span>
            {t(lang, 'stepOf')} {step} / 3
          </span>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  n === step
                    ? 'w-7 bg-[var(--accent)]'
                    : n < step
                      ? 'w-3 bg-[var(--emerald)]'
                      : 'w-3 bg-[var(--border-strong)]'
                }`}
              />
            ))}
          </div>
        </div>

        <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--ink)]">
          {step === 1
            ? t(lang, 'playersStepTitle')
            : step === 2
              ? t(lang, 'deckStepTitle')
              : t(lang, 'timerStepTitle')}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[var(--ink-muted)]">
          {step === 1
            ? t(lang, 'playersStepHint')
            : step === 2
              ? t(lang, 'deckStepHint')
              : t(lang, 'timerStepHint')}
        </p>
      </div>

      {/* Main Step Content — fits cleanly in remaining viewport */}
      <div className="my-3 flex min-h-0 flex-1 flex-col overflow-hidden">
        {step === 1 && (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            {/* Add player bar */}
            <form onSubmit={handleAdd} className="flex shrink-0 gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={24}
                placeholder={t(lang, 'addPlayerPlaceholder')}
                className="min-h-[48px] flex-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-fg)] transition-all duration-150 active:scale-95 disabled:opacity-40 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">{t(lang, 'addPlayerBtn')}</span>
              </button>
            </form>

            {/* Players List */}
            {players.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/60 p-6 text-center">
                <UserPlus className="h-8 w-8 text-[var(--ink-muted)] opacity-70" />
                <p className="mt-3 max-w-xs text-sm text-[var(--ink-muted)]">
                  {t(lang, 'minPlayersHint')}
                </p>
              </div>
            ) : (
              <>
                <div className="thin-scroll flex-1 space-y-2 overflow-y-auto pr-0.5">
                  {players.map((player) => {
                    const isGuide = selectedGuide?.id === player.id;
                    return (
                      <div
                        key={player.id}
                        className={`flex min-h-[54px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 transition-all duration-150 ${
                          isGuide
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-hairline)] bg-[var(--surface)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectGuide(player.id)}
                          className="flex flex-1 min-h-[40px] items-center gap-3 text-left"
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition-colors ${
                              isGuide
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'bg-[var(--surface-subtle)] text-[var(--ink-muted)]'
                            }`}
                          >
                            {isGuide ? (
                              <Crown className="h-4 w-4" />
                            ) : (
                              player.name.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-[var(--ink)]">
                              {player.name}
                            </div>
                            <div
                              className={`text-xs font-medium ${
                                isGuide ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                              }`}
                            >
                              {isGuide ? t(lang, 'guideRole') : t(lang, 'seekerRole')}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemovePlayer(player.id)}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--ink-muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                          aria-label={`Remove ${player.name}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {players.length >= 2 && (
                  <button
                    type="button"
                    onClick={onRandomGuide}
                    className="flex shrink-0 min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] active:scale-[0.99]"
                  >
                    <Shuffle className="h-4 w-4 text-[var(--accent)]" />
                    <span>{t(lang, 'randomGuide')}</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="flex min-h-0 flex-1 flex-col gap-2.5">
            <div className="thin-scroll flex-1 space-y-2.5 overflow-y-auto pr-0.5">
              {decks.map((deck) => {
                const { total, remaining } = getDeckCounts(deck);
                const isSelected = selectedDeck?.id === deck.id;
                const exhausted = excludePlayedCards && total > 0 && remaining === 0;
                const title = lang === 'ru' ? deck.name : deck.nameEn || deck.name;
                const desc =
                  lang === 'ru' ? deck.description : deck.descriptionEn || deck.description;
                const progressPct = total > 0 ? Math.round((remaining / total) * 100) : 0;

                return (
                  <div
                    key={deck.id}
                    className={`rounded-2xl border p-3.5 transition-all duration-150 ${
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectDeck(deck.id)}
                      className="flex w-full items-start justify-between gap-3 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Layers className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                          <span className="truncate text-sm font-bold text-[var(--ink)]">
                            {title}
                          </span>
                        </div>
                        {desc && (
                          <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-muted)]">
                            {desc}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                exhausted ? 'bg-[var(--danger)]' : 'bg-[var(--emerald)]'
                              }`}
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-[var(--ink-muted)] whitespace-nowrap">
                            {exhausted
                              ? t(lang, 'deckExhausted')
                              : `${remaining} ${t(lang, 'remainingWords')} ${total}`}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isSelected
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border-[var(--border-strong)]'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </div>
                    </button>

                    {exhausted && (
                      <button
                        type="button"
                        onClick={() => onResetDeckPlayed(deck.id)}
                        className="mt-2.5 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] text-xs font-bold text-[var(--accent)] active:scale-[0.99]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{t(lang, 'resetDeckShort')}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenDeckStudio}
              className="flex shrink-0 min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] active:scale-[0.99]"
            >
              <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
              <span>{t(lang, 'manageDecksInSettings')}</span>
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="flex min-h-0 flex-1 flex-col justify-between gap-3">
            {/* Timer Preset Grid */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TIMER_OPTIONS.map((opt) => {
                const active = selectedTimerDuration === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onSelectTimer(opt.value)}
                    className={`flex min-h-[78px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-all duration-150 active:scale-[0.98] ${
                      opt.value === 0 ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Clock
                        className={`h-4 w-4 ${
                          active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                        }`}
                      />
                      {active && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-fg)]">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <div className="mt-2">
                      <div className="font-display text-sm font-bold text-[var(--ink)]">
                        {t(lang, opt.labelKey)}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {t(lang, opt.subKey)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Clean Match Summary Strip */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-4 py-3.5">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    {t(lang, 'summaryGuide')}
                  </div>
                  <div className="mt-0.5 truncate text-xs sm:text-sm font-bold text-[var(--ink)]">
                    {selectedGuide ? selectedGuide.name : t(lang, 'handoffDefaultGuide')}
                  </div>
                </div>
                <div className="min-w-0 border-x border-[var(--border-hairline)] px-1">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    {t(lang, 'summaryDeck')}
                  </div>
                  <div className="mt-0.5 truncate text-xs sm:text-sm font-bold text-[var(--ink)]">
                    {selectedDeck
                      ? lang === 'ru'
                        ? selectedDeck.name
                        : selectedDeck.nameEn || selectedDeck.name
                      : '—'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    {t(lang, 'summaryPlayers')}
                  </div>
                  <div className="mt-0.5 text-xs sm:text-sm font-bold tabular-nums text-[var(--ink)]">
                    {players.length > 0 ? players.length : '—'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Thumb-Zone Navigation */}
      <div className="flex shrink-0 items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[54px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--ink)] transition-transform duration-150 active:scale-[0.98] whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t(lang, 'back')}</span>
        </button>

        {step < 3 ? (
          <button
            type="button"
            onClick={onNext}
            className="flex flex-1 min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-5 text-sm font-bold text-[var(--accent-fg)] transition-transform duration-150 active:scale-[0.985] whitespace-nowrap"
          >
            <span>{step === 1 ? t(lang, 'nextToDeck') : t(lang, 'nextToTimer')}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartMatch}
            className="flex flex-1 min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-5 text-sm font-bold text-[var(--accent-fg)] shadow-md transition-transform duration-150 active:scale-[0.985] whitespace-nowrap"
          >
            <span>{t(lang, 'beginMatch')}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
