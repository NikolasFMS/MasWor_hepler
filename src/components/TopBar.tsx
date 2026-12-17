import React from 'react';
import { Settings } from 'lucide-react';
import { Language } from '../types';
import { t } from '../data/i18n';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  lang: Language;
  canExit: boolean;
  onLogoClick: () => void;
  onToggleLang: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  lang,
  canExit,
  onLogoClick,
  onToggleLang,
  onOpenSettings,
}) => {
  return (
    <header
      className="sticky top-0 z-30 shrink-0 w-full border-b border-[var(--border-hairline)] backdrop-blur-md transition-colors duration-300 safe-top"
      style={{ backgroundColor: 'var(--header-bg)' }}
    >
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 safe-x">
        {/* Left: App Logo (opens Exit confirmation modal when inside setup/game) */}
        <button
          type="button"
          onClick={onLogoClick}
          className="group flex min-h-[44px] items-center gap-2.5 rounded-xl pr-2 text-left transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          aria-label={canExit ? t(lang, 'exitModalTitle') : t(lang, 'appName')}
        >
          <BrandLogo size="sm" className="transition-transform duration-200 group-hover:scale-105" />
          <span className="font-display text-sm sm:text-base font-bold tracking-tight text-[var(--ink)] whitespace-nowrap shrink-0">
            {t(lang, 'appName')}
          </span>
        </button>

        {/* Right: Language switch & Settings ONLY */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="flex h-11 min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs font-bold tracking-wider text-[var(--ink)] transition-all duration-150 hover:border-[var(--border-strong)] active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            aria-label={lang === 'ru' ? 'Switch to English' : 'Переключить на русский'}
          >
            {lang.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] transition-all duration-150 hover:border-[var(--border-strong)] active:scale-95 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            aria-label={t(lang, 'settingsTitle')}
          >
            <Settings className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>
      </div>
    </header>
  );
};
