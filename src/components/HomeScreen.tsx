import React from 'react';
import { ArrowRight, Download, Play, Trash2, WifiOff } from 'lucide-react';
import { ActiveGame, Language } from '../types';
import { t } from '../data/i18n';
import { BrandLogo } from './BrandLogo';

interface HomeScreenProps {
  lang: Language;
  activeGame: ActiveGame;
  totalGamesPlayed: number;
  freshWordsTotal: number;
  isOnline: boolean;
  canInstall: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onRequestDeleteGame: () => void;
  onInstallClick: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  lang,
  activeGame,
  totalGamesPlayed,
  freshWordsTotal,
  isOnline,
  canInstall,
  isIOS,
  isInstalled,
  onStartNew,
  onContinue,
  onRequestDeleteGame,
  onInstallClick,
}) => {
  const activeCategory = activeGame.card
    ? lang === 'ru'
      ? activeGame.card.cat
      : activeGame.card.catEn || activeGame.card.cat
    : '';

  const showInstallHint = !isInstalled && (canInstall || isIOS);

  return (
    <div className="mx-auto flex h-full w-full max-w-lg flex-col justify-between py-4 sm:py-8 safe-x safe-bottom">
      {/* Top Hero Anchor */}
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <BrandLogo
          size="lg"
          className="mb-5 shadow-lg transition-transform duration-300 hover:scale-[1.03]"
        />

        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] text-balance">
          {t(lang, 'appName')}
        </h1>
        <p className="mt-2 max-w-xs text-sm font-medium text-[var(--ink-muted)] text-balance">
          {t(lang, 'homeTagline')}
        </p>

        {/* Quiet unboxed metadata line */}
        <div className="mt-4 flex items-center justify-center gap-2.5 text-xs font-medium text-[var(--ink-muted)] tabular-nums">
          <span>
            {totalGamesPlayed} {t(lang, 'gamesPlayed').toLowerCase()}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {freshWordsTotal} {t(lang, 'wordsLeft').toLowerCase()}
          </span>
          {!isOnline && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                <WifiOff className="h-3.5 w-3.5" />
                {t(lang, 'offlineReady')}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Bottom Thumb-Zone Action Stack */}
      <div className="flex flex-col gap-3 pt-4">
        {/* Active Game Resume + Convenient Delete */}
        {activeGame.inProgress && activeGame.card && (
          <div
            className="flex items-stretch gap-2 rounded-3xl border border-[var(--accent)]/40 bg-[var(--surface)] p-2"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <button
              type="button"
              onClick={onContinue}
              className="flex flex-1 min-h-[64px] items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-[var(--accent-soft)] active:scale-[0.99]"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--accent)]">
                  {t(lang, 'continueGame')}
                </div>
                <div className="mt-0.5 truncate font-display text-sm font-bold text-[var(--ink)]">
                  {activeCategory}
                </div>
                <div className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums truncate">
                  {t(lang, 'roundShort')} {activeGame.round} {t(lang, 'of7')}
                  {activeGame.guideName ? ` · ${activeGame.guideName}` : ''}
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
                <Play className="h-4 w-4 fill-current ml-0.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={onRequestDeleteGame}
              className="flex w-13 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--danger)] transition-all duration-150 hover:bg-[var(--danger-soft)] hover:border-[var(--danger)]/40 active:scale-95"
              aria-label={t(lang, 'deleteGameTitle')}
              title={t(lang, 'deleteGameTitle')}
            >
              <Trash2 className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* Primary CTA: Start New Game */}
        <button
          type="button"
          onClick={onStartNew}
          className="flex w-full min-h-[58px] items-center justify-center gap-2.5 rounded-2xl bg-[var(--accent)] px-6 text-base font-bold text-[var(--accent-fg)] shadow-md transition-all duration-150 hover:opacity-95 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <span>{t(lang, 'startGame')}</span>
          <ArrowRight className="h-5 w-5" />
        </button>

        {/* Unobtrusive Offline Install Prompt when applicable */}
        {showInstallHint && (
          <button
            type="button"
            onClick={onInstallClick}
            className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--ink)] active:scale-[0.99]"
          >
            <Download className="h-4 w-4 text-[var(--accent)]" />
            <span>{t(lang, 'installAppBtn')}</span>
          </button>
        )}
      </div>
    </div>
  );
};
