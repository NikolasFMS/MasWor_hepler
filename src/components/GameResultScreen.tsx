import React, { useEffect, useRef } from 'react';
import { ArrowRight, Crown, Home, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { GameResultSnapshot, Language } from '../types';
import { t } from '../data/i18n';

interface GameResultScreenProps {
  lang: Language;
  snapshot: GameResultSnapshot;
  nextGuideName: string | null;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

function formatClock(secs: number): string {
  const safe = Math.max(0, secs);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  color: string;
  alpha: number;
}

export const GameResultScreen: React.FC<GameResultScreenProps> = ({
  lang,
  snapshot,
  nextGuideName,
  onPlayAgain,
  onGoHome,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isVictory = snapshot.result === 'victory';

  // Canvas Confetti Celebration for Victory (respects prefers-reduced-motion)
  useEffect(() => {
    if (!isVictory) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const palette = ['#F5A623', '#FDE08D', '#10B981', '#34D399', '#FFFFFF', '#D97706'];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.3;

    const pieces: ConfettiPiece[] = Array.from({ length: 85 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 85 + (Math.random() - 0.5) * 0.4;
      const speed = 3.2 + Math.random() * 6.8;
      return {
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.6,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        color: palette[i % palette.length],
        alpha: 1,
      };
    });

    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14; // gravity
        p.vx *= 0.992;
        p.rot += p.vRot;
        if (elapsed > 1900) {
          p.alpha = Math.max(0, p.alpha - 0.018);
        }

        if (p.alpha > 0.02 && p.y < window.innerHeight + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }

      if (alive && elapsed < 4200) {
        rafId = requestAnimationFrame(loop);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isVictory]);

  return (
    <div className="relative mx-auto flex h-full w-full max-w-lg flex-col justify-between py-4 sm:py-8 safe-x safe-bottom">
      {/* Confetti Canvas Layer */}
      {isVictory && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 h-full w-full"
        />
      )}

      {/* Center Celebration / Result Stage */}
      <div className="flex flex-1 flex-col items-center justify-center text-center animate-victory-enter">
        {/* Animated Emblem Badge */}
        <div className="relative flex h-24 w-24 items-center justify-center">
          {isVictory && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 rounded-full animate-victory-halo"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent, rgba(245,166,35,0.42), transparent, rgba(16,185,129,0.35), transparent)',
                filter: 'blur(10px)',
              }}
            />
          )}
          <div
            className={`relative flex h-20 w-20 items-center justify-center rounded-3xl border shadow-lg ${
              isVictory
                ? 'border-amber-400/50 bg-[var(--accent-soft)] text-[var(--accent)] animate-trophy'
                : 'border-[var(--danger)]/35 bg-[var(--danger-soft)] text-[var(--danger)]'
            }`}
          >
            {isVictory ? (
              <Trophy className="h-10 w-10" strokeWidth={2} />
            ) : (
              <XCircle className="h-10 w-10" strokeWidth={2} />
            )}
          </div>
        </div>

        <h1 className="mt-5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink)] text-balance">
          {isVictory ? t(lang, 'victoryTitle') : t(lang, 'defeatTitle')}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
          {isVictory ? t(lang, 'victorySubtitle') : t(lang, 'defeatSubtitle')}
        </p>

        {/* Revealed Secret Word Card */}
        <div
          className="mt-6 w-full rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="text-xs font-semibold text-[var(--ink-muted)]">
            {t(lang, 'secretWas')} · {snapshot.cat}
          </div>
          <div
            className={`mt-1.5 font-display text-2xl sm:text-3xl font-extrabold tracking-wide break-words ${
              isVictory ? 'text-[var(--emerald)]' : 'text-[var(--accent)]'
            }`}
          >
            {snapshot.word}
          </div>

          <div className="my-4 h-px w-full bg-[var(--border-hairline)]" />

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                {t(lang, 'roundsUsed')}
              </div>
              <div className="mt-0.5 font-mono-num text-base font-bold text-[var(--ink)]">
                {snapshot.rounds} / 7
              </div>
            </div>
            <div className="border-x border-[var(--border-hairline)]">
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                {t(lang, 'matchDuration')}
              </div>
              <div className="mt-0.5 font-mono-num text-base font-bold text-[var(--ink)]">
                {formatClock(snapshot.duration)}
              </div>
            </div>
            <div className="min-w-0 px-1">
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                {t(lang, 'summaryGuide')}
              </div>
              <div className="mt-0.5 truncate text-sm font-bold text-[var(--ink)]">
                {snapshot.guideName || '—'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="flex shrink-0 flex-col gap-2.5 pt-4">
        <button
          type="button"
          onClick={onPlayAgain}
          className="flex w-full min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-6 text-sm sm:text-base font-bold text-[var(--accent-fg)] shadow-md transition-transform duration-150 active:scale-[0.985]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>{t(lang, 'playAgainSameTeam')}</span>
          {nextGuideName && (
            <span className="inline-flex items-center gap-1 opacity-85 text-xs font-semibold">
              · <Crown className="h-3.5 w-3.5" /> {nextGuideName}
            </span>
          )}
          <ArrowRight className="h-4 w-4 ml-auto sm:ml-0" />
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--ink)] transition-transform duration-150 active:scale-[0.985]"
        >
          <Home className="h-4 w-4 text-[var(--ink-muted)]" />
          <span>{t(lang, 'backHome')}</span>
        </button>
      </div>
    </div>
  );
};
