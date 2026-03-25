import { useState, useEffect, useRef } from 'react';
import { GameState, PuzzleType, BrainStats } from '../types';
import { ISLANDS, AVATARS } from '../constants';

const INITIAL_STATS: BrainStats = {
  logic: 50,
  speed: 50,
  pattern: 50,
  memory: 50,
  strategy: 50
};

const INITIAL_STATE: GameState = {
  brainPoints: 0,
  level: 1,
  unlockedIslands: ['pattern_peak', 'counting_canyon', 'oddity_forest', 'math_meadow'],
  unlockedAvatars: ['scientist', 'wizard'],
  currentAvatarId: 'wizard',
  stats: INITIAL_STATS,
  completedPuzzles: 0,
  streak: 0,
  lastPlayedDate: null,
  solvedPuzzleIds: [],
  hints: 3,
  settings: {
    bgmEnabled: true,
    sfxEnabled: true,
    notificationsEnabled: true
  },
  photos: []
};

export function useGameState() {
  const [state, setState] = useState<GameState>(INITIAL_STATE);
  const [loading, setLoading] = useState(true);
  const isInitialMount = useRef(true);

  // Load state
  useEffect(() => {
    // Load from local storage
    const saved = localStorage.getItem('logicbrain_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const merged = mergeWithInitial(parsed);
        setState(merged);
      } catch (e) {
        console.error("Failed to parse local game state", e);
      }
    }
    setLoading(false);
  }, []);

  // Save state to local storage
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    localStorage.setItem('logicbrain_state', JSON.stringify(state));
  }, [state]);

  function mergeWithInitial(parsed: any): GameState {
    const merged = {
      ...INITIAL_STATE,
      ...parsed,
      stats: { ...INITIAL_STATE.stats, ...(parsed.stats || {}) },
      settings: { ...INITIAL_STATE.settings, ...(parsed.settings || {}) },
      solvedPuzzleIds: Array.isArray(parsed.solvedPuzzleIds) ? parsed.solvedPuzzleIds : []
    };
    
    // Ensure default islands are always unlocked
    const unlockedSet = new Set([...(merged.unlockedIslands || []), ...INITIAL_STATE.unlockedIslands]);
    merged.unlockedIslands = Array.from(unlockedSet);
    
    return merged;
  }

  // Level calculation: Level 1 (0 BP), Level 2 (100 BP), Level 3 (300 BP), Level 4 (600 BP)...
  // Formula: BP required for level N = 50 * (N-1) * N
  const getLevelFromBP = (bp: number) => {
    let lvl = 1;
    while (50 * lvl * (lvl + 1) <= bp) {
      lvl++;
    }
    return lvl;
  };

  const addPoints = (points: number, category: keyof BrainStats, puzzleId: string) => {
    setState(prev => {
      const today = new Date().toDateString();
      let newStreak = prev.streak || 0;
      
      if (prev.lastPlayedDate !== today) {
        const lastDate = prev.lastPlayedDate ? new Date(prev.lastPlayedDate) : null;
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        if (!lastDate || lastDate.toDateString() === yesterday.toDateString()) {
          newStreak = (prev.streak || 0) + 1;
        } else {
          newStreak = 1; // Reset to 1 if gap
        }
      }
      
      const newBP = (prev.brainPoints || 0) + points;
      const newLevel = getLevelFromBP(newBP);
      
      // Check for new island unlocks
      const newUnlockedIslands = [...(prev.unlockedIslands || [])];
      ISLANDS.forEach(island => {
        if (newBP >= island.unlockBP && !newUnlockedIslands.includes(island.id)) {
          newUnlockedIslands.push(island.id);
        }
      });

      // Check for new avatar unlocks
      const newUnlockedAvatars = [...(prev.unlockedAvatars || [])];
      AVATARS.forEach(avatar => {
        if (newLevel >= avatar.unlockLevel && !newUnlockedAvatars.includes(avatar.id)) {
          newUnlockedAvatars.push(avatar.id);
        }
      });

      // Update stats
      const newStats = { ...INITIAL_STATE.stats, ...prev.stats };
      newStats[category] = Math.min(100, (newStats[category] || 0) + 1);

      // Keep track of solved puzzles to avoid repeats (limit to last 100)
      const newSolvedIds = [puzzleId, ...(prev.solvedPuzzleIds || [])].slice(0, 100);

      return {
        ...prev,
        brainPoints: newBP,
        level: newLevel,
        unlockedIslands: newUnlockedIslands,
        unlockedAvatars: newUnlockedAvatars,
        stats: newStats,
        completedPuzzles: (prev.completedPuzzles || 0) + 1,
        streak: newStreak,
        lastPlayedDate: today,
        solvedPuzzleIds: newSolvedIds
      };
    });
  };

  const setAvatar = (avatarId: string) => {
    setState(prev => ({ ...prev, currentAvatarId: avatarId }));
  };

  const useHint = () => {
    setState(prev => {
      if (prev.hints <= 0) return prev;
      return { ...prev, hints: prev.hints - 1 };
    });
  };

  const resetGame = () => {
    setState(INITIAL_STATE);
  };

  const updateSettings = (settings: Partial<GameState['settings']>) => {
    setState(prev => ({
      ...prev,
      settings: { ...prev.settings, ...settings }
    }));
  };

  const addPhoto = (url: string, caption?: string) => {
    setState(prev => ({
      ...prev,
      photos: [
        {
          id: crypto.randomUUID(),
          url,
          timestamp: new Date().toISOString(),
          caption
        },
        ...(prev.photos || [])
      ].slice(0, 50) // Limit to 50 photos
    }));
  };

  const deletePhoto = (id: string) => {
    setState(prev => ({
      ...prev,
      photos: (prev.photos || []).filter(p => p.id !== id)
    }));
  };

  return {
    state,
    loading,
    addPoints,
    useHint,
    setAvatar,
    resetGame,
    updateSettings,
    addPhoto,
    deletePhoto
  };
}
