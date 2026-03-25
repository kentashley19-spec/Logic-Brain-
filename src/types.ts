export enum PuzzleType {
  PATTERN = 'PATTERN',
  COUNTING = 'COUNTING',
  ODD_ONE_OUT = 'ODD_ONE_OUT',
  STRATEGY = 'STRATEGY',
  MATH = 'MATH',
  MASTER = 'MASTER'
}

export interface BrainStats {
  logic: number;
  speed: number;
  pattern: number;
  memory: number;
  strategy: number;
}

export interface Avatar {
  id: string;
  name: string;
  emoji: string;
  bonus: string;
  unlockLevel: number;
}

export interface Island {
  id: string;
  type: PuzzleType;
  name: string;
  description: string;
  unlockBP: number;
  color: string;
}

export interface GameSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  notificationsEnabled: boolean;
}

export interface Photo {
  id: string;
  url: string;
  timestamp: string;
  caption?: string;
}

export interface GameState {
  brainPoints: number;
  level: number;
  unlockedIslands: string[];
  unlockedAvatars: string[];
  currentAvatarId: string;
  stats: BrainStats;
  completedPuzzles: number;
  streak: number;
  lastPlayedDate: string | null;
  solvedPuzzleIds: string[];
  hints: number;
  settings: GameSettings;
  photos: Photo[];
}

export interface Puzzle {
  id: string;
  type: PuzzleType;
  difficulty: number;
  question: string;
  options?: any[];
  answer: any;
  points: number;
}
