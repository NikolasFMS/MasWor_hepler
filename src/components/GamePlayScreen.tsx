import React, { useState } from 'react';
import {
  ChevronRight,
  Crown,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ThumbsUp,
  Trophy,
  XCircle,
} from 'lucide-react';
import { ActiveGame, Language } from '../types';
import { t } from '../data/i18n';
import { HoldToReveal } from './HoldToReveal';

interface GamePlayScreenProps {
  lang: Language;
  game: ActiveGame;
  deckName: string;
  onUnlockPeek: () => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onAdd30s: () => void;
  onSetThumbs: (value: number) => void;
  onNextRound: () => void;
  onRequestVictory: () => void;
  onRequestDefeat: () => void;
}

function formatClock(secs: number): string {
  const safe = Math.max(0, secs);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GamePlayScreen: React.FC<GamePlayScreenProps> = ({
  lang,
  game,
  deckName,
  onUnlockPeek,
  onToggleTimer,
  onResetTimer,
  onAdd30s,
  onSetThumbs,
  onNextRound,
  onRequestVictory,
  onRequestDefeat,
}) => {
  const [peekOverlayOpen, setPeekOverlayOpen] = useState(false);

  const card = game.card;
  if (!card) return null;

  const category = lang === 'ru' ? card.cat : card.catEn || card.cat;
  const word = lang === 'ru' ? card.word : card.wordEn || card.word;
  const currentThumbs = game.roundThumbs[game.round - 1] ?? 0;
  const isFinalRound = game.round >= 7;

  const hasTimer = game.timerDuration > 0;
  const timerRatio = hasTimer
    ? Math.max(0, Math.min(1, game.timerRemaining / Math.max(game.timerDuration, game.timerRemaining || 1)))
    : 1;
  const isDangerTime = hasTimer && game.timerRemaining <= 10 && game.timerRemaining > 0;
  const isTimeUp = hasTimer && game.timerRemaining === 0;

  const ringRadius = 58;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - timerRatio);

  return (
    <div className="relative mx-auto flex h-full w-full max-w-xl flex-col justify-between gap-2.5 py-2.5 sm:py-5 safe-x safe-bottom">
      {/* 1. Compact Category + Private Hold-to-Peek Strip */}
      <div
        className="flex shrink-0 items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-4 py-3"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-muted)] truncate">
            <span>{t(lang, 'categoryLabel')}</span>
            {game.guideName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[var(--accent)] truncate">
                  <Crown className="h-3 w-3 shrink-0" />
                  {game.guideName}
                </span>
              </>
            )}
          </div>
          <div className="mt-0.5 truncate font-display text-lg sm:text-xl font-extrabold tracking-tight text-[var(--ink)]">
            {category}
          </div>
        </div>

        {/* Hold-to-peek secret button */}
        <HoldToReveal
          compact
          holdDurationMs={450}
          idleLabel={t(lang, 'peekSecret')}
          holdingLabel={t(lang, 'peekSecret')}
          onUnlock={onUnlockPeek}
          onHoldingChange={setPeekOverlayOpen}
        />
      </div>

      {/* 2. Center Focal Stage: Timer Ring OR Free-Pace Round Focus */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface)] px-4 py-3">
        {/* Quiet top line: Round & Total time */}
        <div className="flex w-full items-center justify-between text-xs font-semibold text-[var(--ink-muted)] tabular-nums">
          <span className="text-[var(--accent)] font-bold">
            {t(lang, 'roundShort')} {game.round} {t(lang, 'of7')}
          </span>
          <span className="truncate max-w-[44%] text-center opacity-75">{deckName}</span>
          <span>
            {t(lang, 'totalTime')}: {formatClock(game.elapsedSeconds)}
          </span>
        </div>

        {hasTimer ? (
          <div className="my-auto flex flex-col items-center py-2">
            {/* Circular SVG Countdown Ring */}
            <div className="relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center">
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 132 132">
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--surface-subtle)"
                  strokeWidth="8"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    isDangerTime || isTimeUp
                      ? 'var(--danger)'
                      : game.timerRunning
                        ? 'var(--accent)'
                        : 'var(--border-strong)'
                  }
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-linear"
                />
              </svg>

              <div className="relative flex flex-col items-center">
                <span
                  className={`font-mono-num text-3xl sm:text-4xl font-bold tracking-tight ${
                    isDangerTime || isTimeUp
                      ? 'text-[var(--danger)]'
                      : 'text-[var(--ink)]'
                  }`}
                >
                  {formatClock(game.timerRemaining)}
                </span>
              </div>
            </div>

            {/* Compact Timer Controls */}
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={onResetTimer}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)] transition-transform active:scale-95"
                aria-label={t(lang, 'timerReset')}
                title={t(lang, 'timerReset')}
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onToggleTimer}
                className={`flex h-11 min-w-[116px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition-transform active:scale-95 ${
                  game.timerRunning
                    ? 'border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink)]'
                    : 'bg-[var(--accent)] text-[var(--accent-fg)]'
                }`}
              >
                {game.timerRunning ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>{t(lang, 'timerPause')}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>{t(lang, 'timerStart')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onAdd30s}
                className="flex h-11 min-w-[52px] items-center justify-center gap-0.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-bold tabular-nums text-[var(--ink)] transition-transform active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>30</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="my-auto flex flex-col items-center justify-center py-4 text-center">
            <div className="text-xs font-semibold text-[var(--ink-muted)]">
              {t(lang, 'noTimer')}
            </div>
            <div className="mt-1 font-display text-4xl font-extrabold tabular-nums text-[var(--ink)]">
              {game.round} <span className="text-xl text-[var(--ink-muted)]">/ 7</span>
            </div>
          </div>
        )}

        {/* 7-Round Single-Row Visual Tracker */}
        <div className="mt-2 grid w-full grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((r) => {
            const isCurrent = r === game.round;
            const isPast = r < game.round;
            const thumbs = game.roundThumbs[r - 1] ?? 0;

            return (
              <div
                key={r}
                className={`flex flex-col items-center justify-center rounded-xl border py-1.5 text-center transition-all duration-200 ${
                  isCurrent
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : isPast
                      ? 'border-[var(--emerald)]/40 bg-[var(--emerald-soft)]/50'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 opacity-65'
                }`}
              >
                <span
                  className={`text-[10px] font-bold tabular-nums ${
                    isCurrent ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {r}
                </span>
                <span className="mt-0.5 font-mono-num text-xs font-bold text-[var(--ink)]">
                  {isPast || isCurrent ? thumbs : '·'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Fast One-Tap Thumbs Up Evaluation Bar (0 - 3) */}
      <div className="shrink-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3.5 py-2.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--ink-muted)]">
            {t(lang, 'thumbsLabel')}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-[var(--emerald)]">
            <ThumbsUp className="h-3.5 w-3.5" />
            {currentThumbs} / 3
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((val) => {
            const selected = currentThumbs === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => onSetThumbs(val)}
                className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl border font-mono-num text-sm font-bold transition-all duration-150 active:scale-95 ${
                  selected
                    ? 'border-[var(--emerald)] bg-[var(--emerald)] text-white shadow-sm animate-pop'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span>{val}</span>
                {val > 0 && <ThumbsUp className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Bottom Thumb-Zone Action Controls */}
      <div className="grid shrink-0 grid-cols-12 gap-2">
        <button
          type="button"
          onClick={onRequestDefeat}
          className="col-span-3 flex min-h-[52px] items-center justify-center rounded-2xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] text-[var(--danger)] transition-transform duration-150 active:scale-95"
          aria-label={t(lang, 'defeatBtn')}
          title={t(lang, 'defeatBtn')}
        >
          <XCircle className="h-5 w-5" />
        </button>

        {!isFinalRound ? (
          <>
            <button
              type="button"
              onClick={onNextRound}
              className="col-span-5 flex min-h-[52px] items-center justify-center gap-1 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs sm:text-sm font-bold text-[var(--ink)] transition-transform duration-150 active:scale-95 whitespace-nowrap"
            >
              <span>{t(lang, 'nextRound')}</span>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={onRequestVictory}
              className="col-span-4 flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl bg-[var(--emerald)] px-3 text-xs sm:text-sm font-bold text-white shadow-sm transition-transform duration-150 active:scale-95 whitespace-nowrap"
            >
              <Trophy className="h-4 w-4 shrink-0" />
              <span>{t(lang, 'wordGuessed')}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onRequestVictory}
            className="col-span-9 flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[var(--emerald)] px-4 text-sm font-bold text-white shadow-md transition-transform duration-150 active:scale-95 whitespace-nowrap"
          >
            <Trophy className="h-4 w-4 shrink-0" />
            <span>{t(lang, 'wordGuessed')} ({t(lang, 'finalRoundLabel')})</span>
          </button>
        )}
      </div>

      {/* Private Full-Screen Hold Overlay (visible ONLY while finger holds the peek trigger) */}
      {peekOverlayOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92 backdrop-blur-lg p-6 text-center pointer-events-none animate-secret-reveal"
          aria-live="polite"
        >
          <div className="text-xs font-semibold uppercase tracking-widest text-amber-400/80">
            {category}
          </div>
          <div className="mt-3 font-display text-3xl sm:text-5xl font-extrabold tracking-wide text-amber-400 break-words max-w-md">
            {word}
          </div>
          <div className="mt-8 text-xs font-medium text-white/65">
            {t(lang, 'holdOverlayHint')}
          </div>
        </div>
      )}
    </div>
  );
};
