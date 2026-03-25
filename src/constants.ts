import { PuzzleType, Avatar, Island } from './types';

export const ISLANDS: Island[] = [
  {
    id: 'pattern_peak',
    type: PuzzleType.PATTERN,
    name: 'Pattern Peak',
    description: 'Master the art of recognition.',
    unlockBP: 0,
    color: 'bg-blue-500'
  },
  {
    id: 'counting_canyon',
    type: PuzzleType.COUNTING,
    name: 'Counting Canyon',
    description: 'Quickly count the items!',
    unlockBP: 0,
    color: 'bg-emerald-500'
  },
  {
    id: 'oddity_forest',
    type: PuzzleType.ODD_ONE_OUT,
    name: 'Oddity Forest',
    description: 'Spot the logical inconsistencies.',
    unlockBP: 0,
    color: 'bg-orange-500'
  },
  {
    id: 'math_meadow',
    type: PuzzleType.MATH,
    name: 'Math Meadow',
    description: 'Fun with numbers!',
    unlockBP: 0,
    color: 'bg-purple-500'
  },
  {
    id: 'master_cortex',
    type: PuzzleType.MASTER,
    name: 'Master Cortex',
    description: 'The ultimate test of mind.',
    unlockBP: 1000,
    color: 'bg-rose-500'
  },
  {
    id: 'quantum_core',
    type: PuzzleType.STRATEGY,
    name: 'Quantum Core',
    description: 'Beyond standard logic.',
    unlockBP: 2500,
    color: 'bg-indigo-900'
  }
];

export const AVATARS: Avatar[] = [
  { id: 'scientist', name: 'Celine', emoji: '👩‍🔬', bonus: '+5% BP', unlockLevel: 1 },
  { id: 'wizard', name: 'Nica', emoji: '🧙‍♀️', bonus: 'Extra Hint', unlockLevel: 1 },
  { id: 'robo', name: 'Robo Thinker', emoji: '🤖', bonus: 'Faster Unlock', unlockLevel: 10 },
  { id: 'cat', name: 'Brain Cat', emoji: '🐱', bonus: '+10% Speed', unlockLevel: 15 },
  { id: 'alien', name: 'Alien Analyst', emoji: '👽', bonus: 'Master Vision', unlockLevel: 20 },
  { id: 'monk', name: 'Zen Master', emoji: '🧘', bonus: 'Focus Shield', unlockLevel: 30 },
  { id: 'dragon', name: 'Logic Dragon', emoji: '🐲', bonus: 'Fire Mind', unlockLevel: 50 }
];
