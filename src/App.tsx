import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  LogOut,
  RefreshCw,
  RotateCcw,
  Share,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  AppSettings,
  AppState,
  GameResultSnapshot,
  NavDirection,
  ScreenId,
} from './types';
import { DEFAULT_DECKS } from './data/decks';
import { t } from './data/i18n';
import {
  loadAppState,
  reinstallAppPreservingSaves,
  saveAppState,
} from './utils/storage';
import { playSound, triggerHaptic } from './utils/feedback';
import { useWakeLock } from './hooks/useWakeLock';
import { usePWAInstall } from './hooks/usePWAInstall';
import { TopBar } from './components/TopBar';
import { HomeScreen } from './components/HomeScreen';
import { SetupWizard } from './components/SetupWizard';
import { GameHandoffScreen } from './components/GameHandoffScreen';
import { GamePlayScreen } from './components/GamePlayScreen';
import { GameResultScreen } from './components/GameResultScreen';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ConfirmModal } from './components/ConfirmModal';

type ModalIntent =
  | null
  | { type: 'exit' }
  | { type: 'delete-active-game' }
  | { type: 'victory' }
  | { type: 'defeat' }
  | { type: 'reinstall' }
  | { type: 'deck-exhausted-start'; deckId: string }
  | { type: 'reset-deck'; deckId: string }
  | { type: 'delete-deck'; deckId: string }
  | { type: 'clear-history' }
  | { type: 'ios-install' };

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [screen, setScreen] = useState<ScreenId>('home');
  const [navDir, setNavDir] = useState<NavDirection>('fade');
  const [resultSnapshot, setResultSnapshot] = useState<GameResultSnapshot | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<
    'general' | 'decks' | 'history' | 'rules'
  >('general');
  const [modal, setModal] = useState<ModalIntent>(null);
  const [themeRippleKey, setThemeRippleKey] = useState(0);
  const [isReinstalling, setIsReinstalling] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;

  const { settings } = state;
  const lang = settings.lang;

  // Persist every state change immediately (namespaced localStorage)
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply Dark/Light theme class + dynamic iOS/Android status-bar theme-color
  useEffect(() => {
    const html = document.documentElement;
    if (settings.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    html.lang = settings.lang;

    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', settings.theme === 'dark' ? '#0D1117' : '#F6F4EF');
    }
  }, [settings.theme, settings.lang]);

  // Reload Protection: save on visibilitychange/pagehide & warn on accidental refresh during active match
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      saveAppState(stateRef.current);
      if (stateRef.current.game.inProgress && screen !== 'home') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const onSaveNow = () => saveAppState(stateRef.current);

    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onSaveNow);
    document.addEventListener('visibilitychange', onSaveNow);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onSaveNow);
      document.removeEventListener('visibilitychange', onSaveNow);
    };
  }, [screen]);

  // Keep Screen Awake (Screen Wake Lock API)
  const wakeLock = useWakeLock(settings.keepScreenAwake);

  // PWA install & offline status
  const pwa = usePWAInstall();

  // Tactile feedback helper
  const feedback = useCallback(
    (
      soundType: Parameters<typeof playSound>[0],
      hapticType: Parameters<typeof triggerHaptic>[0] = 'light'
    ) => {
      playSound(soundType, stateRef.current.settings.soundEnabled);
      triggerHaptic(hapticType, stateRef.current.settings.hapticsEnabled);
    },
    []
  );

  // Navigate helper with directional slide animation
  const goTo = useCallback((next: ScreenId, dir: NavDirection = 'forward') => {
    setNavDir(dir);
    setScreen(next);
  }, []);

  // Round Timer & Total Elapsed Clock Engine
  useEffect(() => {
    if (screen !== 'game-play' || !state.game.inProgress) return;

    const timer = window.setInterval(() => {
      setState((prev) => {
        if (!prev.game.inProgress) return prev;
        const nextElapsed = prev.game.elapsedSeconds + 1;

        if (!prev.game.timerRunning || prev.game.timerDuration <= 0) {
          return {
            ...prev,
            game: { ...prev.game, elapsedSeconds: nextElapsed },
          };
        }

        const nextRem = Math.max(0, prev.game.timerRemaining - 1);
        if (nextRem > 0 && nextRem <= 5) {
          playSound('tick', prev.settings.soundEnabled);
          triggerHaptic('light', prev.settings.hapticsEnabled);
        } else if (nextRem === 0 && prev.game.timerRemaining > 0) {
          playSound('alarm', prev.settings.soundEnabled);
          triggerHaptic('warning', prev.settings.hapticsEnabled);
        }

        return {
          ...prev,
          game: {
            ...prev.game,
            elapsedSeconds: nextElapsed,
            timerRemaining: nextRem,
            timerRunning: nextRem > 0,
          },
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [screen, state.game.inProgress]);

  // Fresh words count across all decks for Home summary
  const freshWordsTotal = useMemo(() => {
    return state.decks.reduce((acc, deck) => {
      const fresh = deck.cards.filter((c) => !state.playedCardRegistry[c.id]).length;
      return acc + fresh;
    }, 0);
  }, [state.decks, state.playedCardRegistry]);

  // Update settings (with smooth theme pulse animation when switching light/dark)
  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    if (patch.theme && patch.theme !== state.settings.theme) {
      setThemeRippleKey((k) => k + 1);
    }
    const nextSound = patch.soundEnabled ?? state.settings.soundEnabled;
    const nextHaptic = patch.hapticsEnabled ?? state.settings.hapticsEnabled;
    playSound('tap', nextSound);
    triggerHaptic('light', nextHaptic);

    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  // Start Match (draws unplayed card, registers immediately so it never repeats)
  const launchMatchFromDeck = (deckId: string, forceResetPool = false) => {
    const deck = state.decks.find((d) => d.id === deckId) || state.decks[0];
    if (!deck || deck.cards.length === 0) return;

    let nextRegistry = { ...state.playedCardRegistry };
    if (forceResetPool) {
      deck.cards.forEach((c) => {
        delete nextRegistry[c.id];
      });
    }

    let pool = deck.cards;
    if (state.settings.excludePlayedCards) {
      pool = deck.cards.filter((c) => !nextRegistry[c.id]);
    }

    if (pool.length === 0) {
      setModal({ type: 'deck-exhausted-start', deckId: deck.id });
      return;
    }

    const picked = pool[Math.floor(Math.random() * pool.length)];

    // Immediately register card as used so it never repeats even after reload
    nextRegistry[picked.id] = {
      id: picked.id,
      cat: state.settings.lang === 'ru' ? picked.cat : picked.catEn || picked.cat,
      word: state.settings.lang === 'ru' ? picked.word : picked.wordEn || picked.word,
      deckId: deck.id,
      deckName: state.settings.lang === 'ru' ? deck.name : deck.nameEn || deck.name,
      timestamp: Date.now(),
    };

    const guide =
      state.players.find((p) => p.id === state.selectedGuideId) ||
      state.players[0] ||
      null;

    feedback('confirm', 'medium');

    setState((prev) => ({
      ...prev,
      playedCardRegistry: nextRegistry,
      selectedDeckId: deck.id,
      game: {
        inProgress: true,
        deckId: deck.id,
        card: picked,
        guideId: guide ? guide.id : null,
        guideName: guide ? guide.name : '',
        players: [...prev.players],
        round: 1,
        roundThumbs: [0, 0, 0, 0, 0, 0, 0],
        timerDuration: prev.selectedTimerDuration,
        timerRemaining: prev.selectedTimerDuration,
        timerRunning: false,
        elapsedSeconds: 0,
        wordConfirmedByGuide: false,
      },
    }));

    goTo('game-handoff', 'forward');
  };

  // Finish Match (Victory / Defeat)
  const finishMatch = (outcome: 'victory' | 'defeat') => {
    const g = state.game;
    if (!g.card) return;

    const deck = state.decks.find((d) => d.id === g.deckId);
    const deckName = deck
      ? lang === 'ru'
        ? deck.name
        : deck.nameEn || deck.name
      : '';
    const cat = lang === 'ru' ? g.card.cat : g.card.catEn || g.card.cat;
    const word = lang === 'ru' ? g.card.word : g.card.wordEn || g.card.word;

    if (outcome === 'victory') {
      feedback('victory', 'victory');
    } else {
      feedback('defeat', 'defeat');
    }

    const snapshot: GameResultSnapshot = {
      result: outcome,
      word,
      cat,
      deckId: g.deckId,
      deckName,
      guideId: g.guideId,
      guideName: g.guideName,
      players: g.players,
      rounds: g.round,
      roundThumbs: [...g.roundThumbs],
      duration: g.elapsedSeconds,
    };

    // Smartly rotate to next player as default Guide for the rematch
    let nextGuideId = state.selectedGuideId;
    if (state.players.length >= 2 && g.guideId) {
      const idx = state.players.findIndex((p) => p.id === g.guideId);
      if (idx !== -1) {
        nextGuideId = state.players[(idx + 1) % state.players.length].id;
      }
    }

    setResultSnapshot(snapshot);
    setState((prev) => ({
      ...prev,
      selectedGuideId: nextGuideId,
      history: [
        {
          id: 'h-' + Date.now(),
          date: new Date().toLocaleString(),
          result: outcome,
          cat,
          word,
          deckName,
          guideName: g.guideName,
          playersCount: g.players.length,
          rounds: g.round,
          roundThumbs: [...g.roundThumbs],
          duration: g.elapsedSeconds,
        },
        ...prev.history,
      ],
      game: {
        ...prev.game,
        inProgress: false,
        timerRunning: false,
      },
    }));

    setModal(null);
    goTo('game-result', 'forward');
  };

  // Next guide name for Rematch button label
  const nextGuideName = useMemo(() => {
    if (state.players.length < 2) return null;
    const next = state.players.find((p) => p.id === state.selectedGuideId);
    return next ? next.name : null;
  }, [state.players, state.selectedGuideId]);

  // PWA Install click handler
  const handleInstallClick = async () => {
    feedback('tap', 'light');
    if (pwa.isInstallable) {
      await pwa.install();
    } else if (pwa.isIOS) {
      setSettingsOpen(false);
      setModal({ type: 'ios-install' });
    }
  };

  // Current active deck display name
  const activeDeckName = useMemo(() => {
    const deck = state.decks.find((d) => d.id === state.game.deckId);
    if (!deck) return '';
    return lang === 'ru' ? deck.name : deck.nameEn || deck.name;
  }, [state.decks, state.game.deckId, lang]);

  const animClass =
    navDir === 'forward'
      ? 'animate-screen-forward'
      : navDir === 'back'
        ? 'animate-screen-back'
        : 'animate-screen-fade';

  return (
    <div className="parlour-bg relative flex h-dvh w-full flex-col overflow-hidden">
      {/* Subtle Theme Switch Wave Overlay */}
      {themeRippleKey > 0 && (
        <div
          key={themeRippleKey}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 bg-[var(--accent)]/10 theme-ripple"
        />
      )}

      {/* Minimalist Top Bar: ONLY Logo (exit modal), Language toggle, and Settings */}
      <TopBar
        lang={lang}
        canExit={screen !== 'home'}
        onLogoClick={() => {
          feedback('tap', 'light');
          if (screen !== 'home') {
            setModal({ type: 'exit' });
          }
        }}
        onToggleLang={() => {
          handleUpdateSettings({ lang: lang === 'ru' ? 'en' : 'ru' });
        }}
        onOpenSettings={() => {
          feedback('tap', 'light');
          setSettingsInitialTab('general');
          setSettingsOpen(true);
        }}
      />

      {/* Sequential Single-Screen Viewport Stage */}
      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <div key={screen} className={`h-full w-full ${animClass}`}>
          {screen === 'home' && (
            <HomeScreen
              lang={lang}
              activeGame={state.game}
              totalGamesPlayed={state.history.length}
              freshWordsTotal={freshWordsTotal}
              isOnline={pwa.isOnline}
              canInstall={pwa.isInstallable}
              isIOS={pwa.isIOS}
              isInstalled={pwa.isInstalled}
              onStartNew={() => {
                feedback('tap', 'medium');
                goTo('setup-players', 'forward');
              }}
              onContinue={() => {
                feedback('confirm', 'medium');
                if (state.game.wordConfirmedByGuide) {
                  goTo('game-play', 'forward');
                } else {
                  goTo('game-handoff', 'forward');
                }
              }}
              onRequestDeleteGame={() => {
                feedback('tap', 'light');
                setModal({ type: 'delete-active-game' });
              }}
              onInstallClick={handleInstallClick}
            />
          )}

          {(screen === 'setup-players' ||
            screen === 'setup-deck' ||
            screen === 'setup-timer') && (
            <SetupWizard
              step={screen === 'setup-players' ? 1 : screen === 'setup-deck' ? 2 : 3}
              lang={lang}
              players={state.players}
              selectedGuideId={state.selectedGuideId}
              decks={state.decks}
              selectedDeckId={state.selectedDeckId}
              selectedTimerDuration={state.selectedTimerDuration}
              excludePlayedCards={settings.excludePlayedCards}
              playedCardRegistry={state.playedCardRegistry}
              onAddPlayer={(name) => {
                feedback('tap', 'light');
                const id = 'p-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
                setState((prev) => ({
                  ...prev,
                  players: [...prev.players, { id, name }],
                  selectedGuideId: prev.selectedGuideId || id,
                }));
              }}
              onRemovePlayer={(id) => {
                feedback('tap', 'light');
                setState((prev) => {
                  const nextPlayers = prev.players.filter((p) => p.id !== id);
                  const nextGuide =
                    prev.selectedGuideId === id
                      ? nextPlayers[0]?.id || null
                      : prev.selectedGuideId;
                  return {
                    ...prev,
                    players: nextPlayers,
                    selectedGuideId: nextGuide,
                  };
                });
              }}
              onSelectGuide={(id) => {
                feedback('tap', 'light');
                setState((prev) => ({ ...prev, selectedGuideId: id }));
              }}
              onRandomGuide={() => {
                if (state.players.length < 2) return;
                feedback('confirm', 'medium');
                const candidates = state.players.filter(
                  (p) => p.id !== state.selectedGuideId
                );
                const pick =
                  candidates[Math.floor(Math.random() * candidates.length)] ||
                  state.players[0];
                setState((prev) => ({ ...prev, selectedGuideId: pick.id }));
              }}
              onSelectDeck={(id) => {
                feedback('tap', 'light');
                setState((prev) => ({ ...prev, selectedDeckId: id }));
              }}
              onResetDeckPlayed={(deckId) => {
                feedback('tap', 'light');
                setModal({ type: 'reset-deck', deckId });
              }}
              onOpenDeckStudio={() => {
                feedback('tap', 'light');
                setSettingsInitialTab('decks');
                setSettingsOpen(true);
              }}
              onSelectTimer={(seconds) => {
                feedback('tap', 'light');
                setState((prev) => ({ ...prev, selectedTimerDuration: seconds }));
              }}
              onBack={() => {
                feedback('tap', 'light');
                if (screen === 'setup-players') goTo('home', 'back');
                else if (screen === 'setup-deck') goTo('setup-players', 'back');
                else goTo('setup-deck', 'back');
              }}
              onNext={() => {
                feedback('tap', 'light');
                if (screen === 'setup-players') goTo('setup-deck', 'forward');
                else if (screen === 'setup-deck') goTo('setup-timer', 'forward');
              }}
              onStartMatch={() => launchMatchFromDeck(state.selectedDeckId, false)}
            />
          )}

          {screen === 'game-handoff' && (
            <GameHandoffScreen
              lang={lang}
              game={state.game}
              onUnlockFeedback={() => feedback('unlock', 'unlock')}
              onProceedToRounds={() => {
                feedback('round', 'medium');
                setState((prev) => ({
                  ...prev,
                  game: { ...prev.game, wordConfirmedByGuide: true },
                }));
                goTo('game-play', 'forward');
              }}
            />
          )}

          {screen === 'game-play' && (
            <GamePlayScreen
              lang={lang}
              game={state.game}
              deckName={activeDeckName}
              onUnlockPeek={() => feedback('unlock', 'unlock')}
              onToggleTimer={() => {
                feedback('tap', 'light');
                setState((prev) => {
                  const shouldRun = !prev.game.timerRunning;
                  const resetIfZero =
                    shouldRun && prev.game.timerRemaining === 0
                      ? prev.game.timerDuration
                      : prev.game.timerRemaining;
                  return {
                    ...prev,
                    game: {
                      ...prev.game,
                      timerRunning: shouldRun,
                      timerRemaining: resetIfZero,
                    },
                  };
                });
              }}
              onResetTimer={() => {
                feedback('tap', 'light');
                setState((prev) => ({
                  ...prev,
                  game: {
                    ...prev.game,
                    timerRunning: false,
                    timerRemaining: prev.game.timerDuration,
                  },
                }));
              }}
              onAdd30s={() => {
                feedback('tap', 'light');
                setState((prev) => ({
                  ...prev,
                  game: {
                    ...prev.game,
                    timerRemaining: prev.game.timerRemaining + 30,
                  },
                }));
              }}
              onSetThumbs={(val) => {
                feedback('tap', 'light');
                setState((prev) => {
                  const nextThumbs = [...prev.game.roundThumbs];
                  nextThumbs[prev.game.round - 1] = val;
                  return {
                    ...prev,
                    game: { ...prev.game, roundThumbs: nextThumbs },
                  };
                });
              }}
              onNextRound={() => {
                if (state.game.round >= 7) return;
                feedback('round', 'medium');
                setState((prev) => ({
                  ...prev,
                  game: {
                    ...prev.game,
                    round: Math.min(7, prev.game.round + 1),
                    timerRunning: false,
                    timerRemaining: prev.game.timerDuration,
                  },
                }));
              }}
              onRequestVictory={() => {
                feedback('tap', 'medium');
                setModal({ type: 'victory' });
              }}
              onRequestDefeat={() => {
                feedback('tap', 'medium');
                setModal({ type: 'defeat' });
              }}
            />
          )}

          {screen === 'game-result' && resultSnapshot && (
            <GameResultScreen
              lang={lang}
              snapshot={resultSnapshot}
              nextGuideName={nextGuideName}
              onPlayAgain={() => {
                feedback('tap', 'medium');
                goTo('setup-players', 'forward');
              }}
              onGoHome={() => {
                feedback('tap', 'light');
                goTo('home', 'back');
              }}
            />
          )}
        </div>
      </main>

      {/* Settings Drawer (General, Decks, Registry/History, Rules) */}
      <SettingsDrawer
        open={settingsOpen}
        initialTab={settingsInitialTab}
        settings={settings}
        wakeLockSupported={wakeLock.isSupported}
        isInstalled={pwa.isInstalled}
        isInstallable={pwa.isInstallable}
        isIOS={pwa.isIOS}
        decks={state.decks}
        playedCardRegistry={state.playedCardRegistry}
        history={state.history}
        onClose={() => {
          feedback('tap', 'light');
          setSettingsOpen(false);
        }}
        onUpdateSettings={handleUpdateSettings}
        onTriggerInstall={handleInstallClick}
        onRequestReinstall={() => {
          feedback('tap', 'light');
          setModal({ type: 'reinstall' });
        }}
        onCreateDeck={(name, desc) => {
          feedback('confirm', 'medium');
          const id = 'custom-' + Date.now();
          setState((prev) => ({
            ...prev,
            decks: [
              ...prev.decks,
              {
                id,
                name,
                nameEn: name,
                description: desc || (lang === 'ru' ? 'Пользовательская колода' : 'Custom deck'),
                isCustom: true,
                cards: [],
              },
            ],
          }));
        }}
        onAddWordToDeck={(deckId, cat, word) => {
          feedback('tap', 'light');
          setState((prev) => ({
            ...prev,
            decks: prev.decks.map((d) =>
              d.id === deckId
                ? {
                    ...d,
                    cards: [
                      ...d.cards,
                      { id: 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5), cat, catEn: cat, word, wordEn: word },
                    ],
                  }
                : d
            ),
          }));
        }}
        onRequestResetDeck={(deckId) => {
          feedback('tap', 'light');
          setModal({ type: 'reset-deck', deckId });
        }}
        onRequestDeleteDeck={(deckId) => {
          feedback('tap', 'light');
          setModal({ type: 'delete-deck', deckId });
        }}
        onRestoreDefaultDecks={() => {
          feedback('confirm', 'medium');
          setState((prev) => {
            const customs = prev.decks.filter((d) => d.isCustom);
            return {
              ...prev,
              decks: [...structuredClone(DEFAULT_DECKS), ...customs],
            };
          });
        }}
        onReturnCardToPool={(cardId) => {
          feedback('tap', 'light');
          setState((prev) => {
            const nextReg = { ...prev.playedCardRegistry };
            delete nextReg[cardId];
            return { ...prev, playedCardRegistry: nextReg };
          });
        }}
        onRequestClearHistory={() => {
          feedback('tap', 'light');
          setModal({ type: 'clear-history' });
        }}
      />

      {/* CONFIRMATION MODALS (strictly for action confirmations) */}

      {/* 1. Exit to Home via Logo */}
      <ConfirmModal
        open={modal?.type === 'exit'}
        title={t(lang, 'exitModalTitle')}
        description={
          screen === 'game-play' || screen === 'game-handoff'
            ? t(lang, 'exitModalGameDesc')
            : t(lang, 'exitModalSetupDesc')
        }
        confirmLabel={t(lang, 'exitToHome')}
        cancelLabel={t(lang, 'stayHere')}
        icon={<LogOut className="h-5 w-5" />}
        onCancel={() => setModal(null)}
        onConfirm={() => {
          feedback('tap', 'light');
          setState((prev) => ({
            ...prev,
            game: { ...prev.game, timerRunning: false },
          }));
          setModal(null);
          goTo('home', 'back');
        }}
      />

      {/* 2. Delete Active Game on Home */}
      <ConfirmModal
        open={modal?.type === 'delete-active-game'}
        title={t(lang, 'deleteGameTitle')}
        description={t(lang, 'deleteGameDesc')}
        confirmLabel={t(lang, 'deleteConfirm')}
        cancelLabel={t(lang, 'cancel')}
        variant="danger"
        icon={<Trash2 className="h-5 w-5 text-[var(--danger)]" />}
        onCancel={() => setModal(null)}
        onConfirm={() => {
          feedback('tap', 'medium');
          setState((prev) => ({
            ...prev,
            game: {
              ...prev.game,
              inProgress: false,
              card: null,
              timerRunning: false,
            },
          }));
          setModal(null);
        }}
      />

      {/* 3. Confirm Victory */}
      <ConfirmModal
        open={modal?.type === 'victory'}
        title={t(lang, 'victoryConfirmTitle')}
        description={t(lang, 'victoryConfirmDesc')}
        confirmLabel={t(lang, 'confirmVictory')}
        cancelLabel={t(lang, 'cancel')}
        variant="success"
        icon={<Trophy className="h-5 w-5 text-[var(--emerald)]" />}
        onCancel={() => setModal(null)}
        onConfirm={() => finishMatch('victory')}
      />

      {/* 4. Confirm Defeat */}
      <ConfirmModal
        open={modal?.type === 'defeat'}
        title={t(lang, 'defeatConfirmTitle')}
        description={t(lang, 'defeatConfirmDesc')}
        confirmLabel={t(lang, 'confirmDefeat')}
        cancelLabel={t(lang, 'cancel')}
        variant="danger"
        icon={<XCircle className="h-5 w-5 text-[var(--danger)]" />}
        onCancel={() => setModal(null)}
        onConfirm={() => finishMatch('defeat')}
      />

      {/* 5. Deck Exhausted -> Shuffle & Start */}
      <ConfirmModal
        open={modal?.type === 'deck-exhausted-start'}
        title={t(lang, 'deckExhaustedModalTitle')}
        description={t(lang, 'deckExhaustedModalDesc')}
        confirmLabel={t(lang, 'resetAndStart')}
        cancelLabel={t(lang, 'cancel')}
        icon={<RotateCcw className="h-5 w-5" />}
        onCancel={() => setModal(null)}
        onConfirm={() => {
          if (modal?.type === 'deck-exhausted-start') {
            const deckId = modal.deckId;
            setModal(null);
            launchMatchFromDeck(deckId, true);
          }
        }}
      />

      {/* 6. Reset Deck Played Registry */}
      <ConfirmModal
        open={modal?.type === 'reset-deck'}
        title={t(lang, 'resetPlayedTitle')}
        description={t(lang, 'resetPlayedDesc')}
        confirmLabel={t(lang, 'resetDeckShort')}
        cancelLabel={t(lang, 'cancel')}
        icon={<RotateCcw className="h-5 w-5" />}
        onCancel={() => setModal(null)}
        onConfirm={() => {
          if (modal?.type === 'reset-deck') {
            feedback('confirm', 'medium');
            const deck = state.decks.find((d) => d.id === modal.deckId);
            if (deck) {
              setState((prev) => {
                const nextReg = { ...prev.playedCardRegistry };
                deck.cards.forEach((c) => {
                  delete nextReg[c.id];
                });
                return { ...prev, playedCardRegistry: nextReg };
              });
            }
          }
          setModal(null);
        }}
      />

      {/* 7. Delete Custom Deck */}
      <ConfirmModal
        open={modal?.type === 'delete-deck'}
        title={t(lang, 'deleteDeckTitle')}
        description={t(lang, 'deleteDeckDesc')}
        confirmLabel={t(lang, 'deleteConfirm')}
        cancelLabel={t(lang, 'cancel')}
        variant="danger"
        icon={<Trash2 className="h-5 w-5 text-[var(--danger)]" />}
        onCancel={() => setModal(null)}
        onConfirm={() => {
          if (modal?.type === 'delete-deck') {
            feedback('tap', 'medium');
            const targetId = modal.deckId;
            setState((prev) => {
              const nextDecks = prev.decks.filter((d) => d.id !== targetId);
              return {
                ...prev,
                decks: nextDecks,
                selectedDeckId:
                  prev.selectedDeckId === targetId
                    ? nextDecks[0]?.id || 'base-deck'
                    : prev.selectedDeckId,
              };
            });
          }
          setModal(null);
        }}
      />

      {/* 8. Clear History & Registry */}
      <ConfirmModal
        open={modal?.type === 'clear-history'}
        title={t(lang, 'clearHistoryConfirmTitle')}
        description={t(lang, 'clearHistoryConfirmDesc')}
        confirmLabel={t(lang, 'deleteConfirm')}
        cancelLabel={t(lang, 'cancel')}
        variant="danger"
        icon={<AlertTriangle className="h-5 w-5 text-[var(--danger)]" />}
        onCancel={() => setModal(null)}
        onConfirm={() => {
          feedback('tap', 'medium');
          setState((prev) => ({
            ...prev,
            history: [],
            playedCardRegistry: {},
          }));
          setModal(null);
        }}
      />

      {/* 9. Reinstall App Preserving Saves (GitHub-Pages Isolated) */}
      <ConfirmModal
        open={modal?.type === 'reinstall'}
        title={t(lang, 'reinstallModalTitle')}
        description={t(lang, 'reinstallModalDesc')}
        confirmLabel={isReinstalling ? t(lang, 'reinstallingText') : t(lang, 'reinstallConfirm')}
        cancelLabel={t(lang, 'cancel')}
        icon={<RefreshCw className={`h-5 w-5 ${isReinstalling ? 'animate-spin' : ''}`} />}
        onCancel={() => {
          if (!isReinstalling) setModal(null);
        }}
        onConfirm={async () => {
          if (isReinstalling) return;
          setIsReinstalling(true);
          feedback('confirm', 'medium');
          await reinstallAppPreservingSaves(stateRef.current);
        }}
      />

      {/* 10. iOS Safari Guided Install Sheet */}
      {modal?.type === 'ios-install' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface)] p-6 animate-modal safe-bottom"
            style={{ boxShadow: 'var(--shadow-elevated)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Share className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--ink)]">
              {t(lang, 'iosInstallTitle')}
            </h3>
            <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-muted)] list-decimal pl-5">
              <li>{t(lang, 'iosInstallStep1')}</li>
              <li>{t(lang, 'iosInstallStep2')}</li>
              <li>{t(lang, 'iosInstallStep3')}</li>
            </ol>
            <button
              type="button"
              onClick={() => setModal(null)}
              className="mt-6 flex w-full min-h-[48px] items-center justify-center rounded-2xl bg-[var(--accent)] text-sm font-bold text-[var(--accent-fg)] active:scale-[0.985]"
            >
              {t(lang, 'close')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
