export type Language = 'ru' | 'en';
export type Theme = 'dark' | 'light';

export type ScreenId =
  | 'home'
  | 'setup-players'
  | 'setup-deck'
  | 'setup-timer'
  | 'game-handoff'
  | 'game-play'
  | 'game-result';

export type NavDirection = 'forward' | 'back' | 'fade';

export interface WordCard {
  id: string;
  cat: string;
  catEn?: string;
  word: string;
  wordEn?: string;
}

export interface Deck {
  id: string;
  name: string;
  nameEn?: string;
  description: string;
  descriptionEn?: string;
  isCustom?: boolean;
  cards: WordCard[];
}

export interface Player {
  id: string;
  name: string;
}

export interface PlayedCardEntry {
  id: string;
  cat: string;
  word: string;
  deckId: string;
  deckName: string;
  timestamp: number;
}

export interface GameHistoryEntry {
  id: string;
  date: string;
  result: 'victory' | 'defeat';
  cat: string;
  word: string;
  deckName: string;
  guideName: string;
  playersCount: number;
  rounds: number;
  roundThumbs: number[];
  duration: number;
}

export interface ActiveGame {
  inProgress: boolean;
  deckId: string;
  card: WordCard | null;
  guideId: string | null;
  guideName: string;
  players: Player[];
  round: number; // 1..7
  roundThumbs: number[]; // length 7, each 0..3
  timerDuration: number; // 0 = no timer
  timerRemaining: number;
  timerRunning: boolean;
  elapsedSeconds: number;
  wordConfirmedByGuide: boolean;
}

export interface GameResultSnapshot {
  result: 'victory' | 'defeat';
  word: string;
  cat: string;
  deckId: string;
  deckName: string;
  guideId: string | null;
  guideName: string;
  players: Player[];
  rounds: number;
  roundThumbs: number[];
  duration: number;
}

export interface AppSettings {
  theme: Theme;
  lang: Language;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  keepScreenAwake: boolean;
  excludePlayedCards: boolean;
}

export interface AppState {
  settings: AppSettings;
  players: Player[];
  selectedGuideId: string | null;
  selectedDeckId: string;
  selectedTimerDuration: number;
  decks: Deck[];
  playedCardRegistry: Record<string, PlayedCardEntry>;
  history: GameHistoryEntry[];
  game: ActiveGame;
}
