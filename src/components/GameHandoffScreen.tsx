import React, { useState } from 'react';
import { ArrowRight, Crown, ShieldAlert } from 'lucide-react';
import { ActiveGame, Language } from '../types';
import { t } from '../data/i18n';
import { HoldToReveal } from './HoldToReveal';

interface GameHandoffScreenProps {
  lang: Language;
  game: ActiveGame;
  onUnlockFeedback: () => void;
  onProceedToRounds: () => void;
}

export const GameHandoffScreen: React.FC<GameHandoffScreenProps> = ({
  lang,
  game,
  onUnlockFeedback,
  onProceedToRounds,
}) => {
  const [hasPeekedOnce, setHasPeekedOnce] = useState(game.wordConfirmedByGuide);

  const card = game.card;
  if (!card) return null;

  const category = lang === 'ru' ? card.cat : card.catEn || card.cat;
  const word = lang === 'ru' ? card.word : card.wordEn || card.word;
  const guideLabel = game.guideName || t(lang, 'handoffDefaultGuide');

  return (
    <div className="mx-auto flex h-full w-full max-w-lg flex-col justify-between py-4 sm:py-8 safe-x safe-bottom">
      {/* Top Instruction */}
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
          <Crown className="h-4 w-4" />
          <span>{t(lang, 'handoffBadge')}</span>
        </div>

        <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--ink)] text-balance">
          {t(lang, 'handoffTitle')}
          {game.guideName ? `: ${guideLabel}` : ''}
        </h2>
        <p className="mx-auto mt-1.5 max-w-sm text-xs sm:text-sm text-[var(--ink-muted)]">
          {t(lang, 'handoffDesc')}
        </p>
      </div>

      {/* Center Focal Seal Card */}
      <div
        className="my-4 flex flex-col items-center rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 sm:p-6"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        {/* Public Category */}
        <div className="text-xs font-semibold text-[var(--ink-muted)]">
          {t(lang, 'publicCategory')}
        </div>
        <div className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-[var(--ink)] text-center">
          {category}
        </div>

        <div className="my-4 h-px w-full bg-[var(--border-hairline)]" />

        {/* Hold-to-Reveal Secret Area */}
        <HoldToReveal
          holdDurationMs={550}
          idleLabel={t(lang, 'holdToReveal')}
          holdingLabel={t(lang, 'holdingReleaseToHide')}
          onUnlock={() => {
            setHasPeekedOnce(true);
            onUnlockFeedback();
          }}
        >
          {(isRevealed) => (
            <div className="flex min-h-[84px] w-full flex-col items-center justify-center rounded-2xl bg-[var(--surface-subtle)] px-4 py-3 text-center">
              {isRevealed ? (
                <div className="animate-secret-reveal">
                  <div className="text-[11px] font-semibold text-[var(--emerald)]">
                    {t(lang, 'secretWordLabel')}
                  </div>
                  <div className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-[var(--accent)] break-words">
                    {word}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-[var(--ink-muted)]">
                  <ShieldAlert className="h-5 w-5 opacity-75" />
                  <span className="font-mono-num text-lg tracking-[0.35em] opacity-55 select-none">
                    ••••••••
                  </span>
                </div>
              )}
            </div>
          )}
        </HoldToReveal>
      </div>

      {/* Bottom Primary CTA */}
      <div className="shrink-0">
        {!hasPeekedOnce && (
          <p className="mb-2 text-center text-xs text-[var(--ink-muted)]">
            {t(lang, 'revealFirstHint')}
          </p>
        )}
        <button
          type="button"
          onClick={onProceedToRounds}
          disabled={!hasPeekedOnce}
          className="flex w-full min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-6 text-sm sm:text-base font-bold text-[var(--accent-fg)] shadow-md transition-all duration-150 active:scale-[0.985] disabled:opacity-40"
        >
          <span>{t(lang, 'iRememberedWord')}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
