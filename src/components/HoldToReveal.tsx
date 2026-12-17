import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Fingerprint, Lock } from 'lucide-react';

interface HoldToRevealProps {
  holdDurationMs?: number;
  idleLabel: string;
  holdingLabel: string;
  compact?: boolean;
  onUnlock?: () => void;
  onHoldingChange?: (isRevealed: boolean) => void;
  children?: (isRevealed: boolean) => React.ReactNode;
}

export const HoldToReveal: React.FC<HoldToRevealProps> = ({
  holdDurationMs = 550,
  idleLabel,
  holdingLabel,
  compact = false,
  onUnlock,
  onHoldingChange,
  children,
}) => {
  const [progress, setProgress] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const unlockedRef = useRef<boolean>(false);

  const stopHold = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsPressed(false);
    setProgress(0);
    if (unlockedRef.current) {
      unlockedRef.current = false;
      setIsRevealed(false);
      onHoldingChange?.(false);
    }
  }, [onHoldingChange]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    setIsPressed(true);
    unlockedRef.current = false;
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(1, elapsed / holdDurationMs);
      setProgress(pct);

      if (pct >= 1) {
        if (!unlockedRef.current) {
          unlockedRef.current = true;
          setIsRevealed(true);
          onUnlock?.();
          onHoldingChange?.(true);
        }
        rafRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const radius = compact ? 15 : 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  if (compact) {
    return (
      <button
        type="button"
        onPointerDown={handlePointerDown}
        onPointerUp={stopHold}
        onPointerCancel={stopHold}
        onPointerLeave={stopHold}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative flex min-h-[44px] items-center gap-2 rounded-2xl border px-3.5 text-xs font-bold touch-none select-none transition-transform duration-150 ${
          isPressed
            ? 'scale-[0.97] border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)]'
        }`}
      >
        <div className="relative flex h-8 w-8 items-center justify-center shrink-0">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 36 36">
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke="var(--border-hairline)"
              strokeWidth="2.5"
            />
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          {isRevealed ? (
            <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
          ) : (
            <Lock className="h-3.5 w-3.5" />
          )}
        </div>
        <span className="whitespace-nowrap">{idleLabel}</span>
      </button>
    );
  }

  return (
    <div className="w-full flex flex-col items-center">
      {children?.(isRevealed)}

      <button
        type="button"
        onPointerDown={handlePointerDown}
        onPointerUp={stopHold}
        onPointerCancel={stopHold}
        onPointerLeave={stopHold}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative mt-4 flex w-full min-h-[60px] items-center justify-center gap-3 overflow-hidden rounded-2xl border px-5 py-3 text-sm font-bold touch-none select-none transition-all duration-150 ${
          isRevealed
            ? 'border-[var(--emerald)] bg-[var(--emerald-soft)] text-[var(--emerald)] scale-[0.99]'
            : isPressed
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] scale-[0.985]'
              : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]'
        }`}
      >
        {/* Linear fill shimmer under button while holding */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--accent)]/15 transition-none"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />

        <div className="relative flex h-11 w-11 items-center justify-center shrink-0">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 52 52">
            <circle
              cx="26"
              cy="26"
              r={radius}
              fill="none"
              stroke="var(--border-hairline)"
              strokeWidth="3"
            />
            <circle
              cx="26"
              cy="26"
              r={radius}
              fill="none"
              stroke={isRevealed ? 'var(--emerald)' : 'var(--accent)'}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          {isRevealed ? (
            <Eye className="h-5 w-5 text-[var(--emerald)]" />
          ) : (
            <Fingerprint className="h-5 w-5 text-[var(--accent)]" />
          )}
        </div>

        <span className="relative z-10 text-left leading-tight">
          {isRevealed ? holdingLabel : idleLabel}
        </span>
      </button>
    </div>
  );
};
