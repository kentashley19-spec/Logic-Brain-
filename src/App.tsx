import React, { useState, useEffect, ErrorInfo, ReactNode, Component } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Brain, 
  Map as MapIcon, 
  User as UserIcon, 
  BarChart3, 
  Settings as SettingsIcon, 
  Trophy,
  ChevronLeft,
  Lightbulb,
  Timer,
  CheckCircle2,
  XCircle,
  Lock,
  Loader2,
  Download,
  Share2,
  Info,
  Camera,
  Trash2,
  Plus,
  Image as ImageIcon
} from 'lucide-react';
import { useGameState } from './hooks/useGameState';
import { useSound } from './hooks/useSound';
import { ISLANDS, AVATARS } from './constants';
import { PuzzleType, Puzzle, BrainStats } from './types';
import { generatePatternPuzzle, generateOddOneOutPuzzle, generateCountingPuzzle, generateStrategyPuzzle, generateMathPuzzle } from './utils/puzzleGenerator';

type Screen = 'MENU' | 'MAP' | 'AVATARS' | 'STATS' | 'PUZZLE' | 'SETTINGS' | 'ABOUT' | 'GALLERY';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends (Component as any) {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_: Error) {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-6 text-center space-y-4 bg-slate-50">
          <Brain className="w-16 h-16 text-rose-500" />
          <h2 className="text-2xl font-bold text-slate-800">Oops! Something went wrong.</h2>
          <p className="text-slate-500">The brain had a little hiccup. Please try restarting the app.</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-2xl shadow-lg hover:bg-indigo-700 transition-colors"
          >
            Restart App
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  const { state, loading: stateLoading, addPoints, useHint, setAvatar, resetGame, updateSettings, addPhoto, deletePhoto } = useGameState();
  const { playSFX } = useSound(state.settings.bgmEnabled, state.settings.sfxEnabled);
  const [currentScreen, setCurrentScreen] = useState<Screen>('MENU');
  const [currentIslandId, setCurrentIslandId] = useState<string | null>(null);
  const [currentPuzzle, setCurrentPuzzle] = useState<Puzzle | null>(null);
  const [puzzleFeedback, setPuzzleFeedback] = useState<'CORRECT' | 'WRONG' | null>(null);
  const [questionsCount, setQuestionsCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [hintUsed, setHintUsed] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const prevLevel = React.useRef(state.level);
  const timeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    if (state.level > prevLevel.current) {
      playSFX('LEVEL_UP');
      setShowLevelUp(true);
      setTimeout(() => setShowLevelUp(false), 3000);
    }
    prevLevel.current = state.level;
  }, [state.level]);

  useEffect(() => {
    if (state.settings.notificationsEnabled && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().catch(console.error);
      }
    }
  }, [state.settings.notificationsEnabled]);

  const currentAvatar = AVATARS.find(a => a.id === state.currentAvatarId) || AVATARS[0];

  // Timer logic for puzzles
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (currentScreen === 'PUZZLE' && timeLeft > 0 && !puzzleFeedback) {
      timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0 && currentScreen === 'PUZZLE') {
      handleAnswer(null); // Time's up
    }
    return () => clearInterval(timer);
  }, [currentScreen, timeLeft, puzzleFeedback]);

  const startPuzzle = (islandId: string) => {
    if (puzzleFeedback) return;
    
    const island = ISLANDS.find(i => i.id === islandId);
    if (!island) return;

    // Clear current puzzle to show loader and prevent "hanging" UI
    setCurrentPuzzle(null);
    setCurrentIslandId(islandId);
    setCurrentScreen('PUZZLE');

    // Small delay to ensure loader is visible and state settles
    setTimeout(() => {
      try {
        let puzzle: Puzzle;
        const difficulty = Math.min(Math.floor((state.level || 1) / 5) + 1, 5);
        
        // Special handling for Master Cortex/Quantum Core
        if (island.id === 'master_cortex' || island.id === 'quantum_core') {
          const types = [PuzzleType.PATTERN, PuzzleType.ODD_ONE_OUT, PuzzleType.COUNTING, PuzzleType.STRATEGY, PuzzleType.MATH];
          const randomType = types[Math.floor(Math.random() * types.length)];
          const masterDifficulty = Math.min(difficulty + 2, 7);
          switch (randomType) {
            case PuzzleType.PATTERN: puzzle = generatePatternPuzzle(masterDifficulty, state.solvedPuzzleIds); break;
            case PuzzleType.ODD_ONE_OUT: puzzle = generateOddOneOutPuzzle(masterDifficulty, state.solvedPuzzleIds); break;
            case PuzzleType.COUNTING: puzzle = generateCountingPuzzle(masterDifficulty, state.solvedPuzzleIds); break;
            case PuzzleType.STRATEGY: puzzle = generateStrategyPuzzle(masterDifficulty, state.solvedPuzzleIds); break;
            case PuzzleType.MATH: puzzle = generateMathPuzzle(masterDifficulty, state.solvedPuzzleIds); break;
            default: puzzle = generatePatternPuzzle(masterDifficulty, state.solvedPuzzleIds);
          }
        } else {
          switch (island.type) {
            case PuzzleType.PATTERN: puzzle = generatePatternPuzzle(difficulty, state.solvedPuzzleIds); break;
            case PuzzleType.ODD_ONE_OUT: puzzle = generateOddOneOutPuzzle(difficulty, state.solvedPuzzleIds); break;
            case PuzzleType.COUNTING: puzzle = generateCountingPuzzle(difficulty, state.solvedPuzzleIds); break;
            case PuzzleType.STRATEGY: puzzle = generateStrategyPuzzle(difficulty, state.solvedPuzzleIds); break;
            case PuzzleType.MATH: puzzle = generateMathPuzzle(difficulty, state.solvedPuzzleIds); break;
            default: puzzle = generatePatternPuzzle(difficulty, state.solvedPuzzleIds);
          }
        }
        
        if (!puzzle) throw new Error("Puzzle generation failed");

        setCurrentPuzzle(puzzle);
        setTimeLeft(45);
        setPuzzleFeedback(null);
        setHintUsed(false);
      } catch (error) {
        console.error("Failed to start puzzle:", error);
        setCurrentScreen('MAP');
        setToast("Failed to generate puzzle. Please try again.");
      }
    }, 300);
  };

  const handleAnswer = (answer: any) => {
    if (!currentPuzzle || puzzleFeedback || currentScreen !== 'PUZZLE') return;

    try {
      if (answer === currentPuzzle.answer) {
        setPuzzleFeedback('CORRECT');
        playSFX('CORRECT');
        if (navigator.vibrate) navigator.vibrate(50);
        const categoryMap: Record<PuzzleType, keyof BrainStats> = {
          [PuzzleType.PATTERN]: 'pattern',
          [PuzzleType.COUNTING]: 'speed',
          [PuzzleType.ODD_ONE_OUT]: 'logic',
          [PuzzleType.STRATEGY]: 'strategy',
          [PuzzleType.MATH]: 'logic',
          [PuzzleType.MASTER]: 'logic',
        };
        addPoints(currentPuzzle.points, categoryMap[currentPuzzle.type], currentPuzzle.id);
      } else {
        setPuzzleFeedback('WRONG');
        playSFX('WRONG');
        if (navigator.vibrate) navigator.vibrate([50, 50, 50]);
      }

      // Clear any existing timeout
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      timeoutRef.current = setTimeout(() => {
        if (currentScreen === 'PUZZLE') {
          setPuzzleFeedback(null);
          if (currentIslandId) {
            const nextCount = questionsCount + 1;
            if (nextCount >= 10) {
              setQuestionsCount(0);
              const currentIndex = ISLANDS.findIndex(i => i.id === currentIslandId);
              const nextIndex = (currentIndex + 1) % ISLANDS.length;
              const nextIsland = ISLANDS[nextIndex];
              startPuzzle(nextIsland.id);
            } else {
              setQuestionsCount(nextCount);
              startPuzzle(currentIslandId);
            }
          } else {
            setCurrentScreen('MAP');
          }
        }
      }, 1200); // Slightly faster transition
    } catch (error) {
      console.error("Error handling answer:", error);
      setPuzzleFeedback(null);
      setCurrentScreen('MAP');
    }
  };

  const handleHint = () => {
    if (state.hints > 0 && !hintUsed && currentPuzzle) {
      useHint();
      setHintUsed(true);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500000) { // 500KB limit for localStorage
        setToast("Photo is too large! Please choose a smaller one.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        addPhoto(reader.result as string);
        setToast("Photo added to gallery!");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    }
  };

  const handleShare = () => {
    // Use the current origin to ensure the link works for the current environment
    const url = window.location.origin;
    
    if (navigator.share) {
      navigator.share({
        title: 'LogicBrain - Puzzle Adventure',
        text: 'Train your brain with this strategic puzzle adventure! 🧠✨',
        url: url,
      }).catch(err => {
        console.error('Share failed:', err);
        // Fallback to clipboard if share is cancelled or fails
        copyToClipboard(url);
      });
    } else {
      copyToClipboard(url);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setToast('Game link copied to clipboard!');
    }).catch(err => {
      console.error('Clipboard failed:', err);
      setToast('Failed to copy link.');
    });
  };

  const renderMenu = () => (
    <div className="flex flex-col items-center justify-center h-full space-y-6 p-6 bg-slate-50 relative overflow-hidden">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="text-center"
      >
        <div className="bg-indigo-600 p-6 rounded-3xl shadow-xl inline-block mb-4">
          <Brain className="w-16 h-16 text-white" />
        </div>
        <h1 className="text-4xl font-black text-slate-900 tracking-tight">LogicBrain</h1>
        <p className="text-slate-500 font-medium">Strategic Puzzle Adventure</p>
      </motion.div>

      <div className="w-full max-w-xs space-y-4">
        <MenuButton 
          icon={<MapIcon />} 
          label="Play Adventure" 
          onClick={() => {
            playSFX('CLICK');
            setCurrentScreen('MAP');
          }} 
          primary 
        />
        <div className="grid grid-cols-2 gap-4">
          <MenuButton icon={<UserIcon />} label="Avatars" onClick={() => {
            playSFX('CLICK');
            setCurrentScreen('AVATARS');
          }} />
          <MenuButton icon={<BarChart3 />} label="Stats" onClick={() => {
            playSFX('CLICK');
            setCurrentScreen('STATS');
          }} />
        </div>
        <MenuButton 
          icon={<Trophy />} 
          label={`Daily Challenge ${state.streak > 0 ? `(${state.streak}🔥)` : ''}`} 
          onClick={() => {
            playSFX('CLICK');
            setQuestionsCount(0);
            startPuzzle('master_cortex');
          }} 
        />
        <div className="grid grid-cols-2 gap-4">
          <MenuButton icon={<ImageIcon />} label="Gallery" onClick={() => {
            playSFX('CLICK');
            setCurrentScreen('GALLERY');
          }} />
          <MenuButton icon={<SettingsIcon />} label="Settings" onClick={() => {
            playSFX('CLICK');
            setCurrentScreen('SETTINGS');
          }} />
        </div>
        <MenuButton icon={<Info />} label="About" onClick={() => {
          playSFX('CLICK');
          setCurrentScreen('ABOUT');
        }} />
      </div>

      <div className="mt-8 p-4 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4 w-full max-w-xs">
        <div className="text-4xl">{currentAvatar.emoji}</div>
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Level {state.level}</p>
          <p className="font-bold text-slate-800">{currentAvatar.name}</p>
          <div className="w-32 h-2 bg-slate-100 rounded-full mt-1 overflow-hidden">
            <div 
              className="h-full bg-indigo-500" 
              style={{ width: `${state.brainPoints % 100}%` }}
            />
          </div>
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-auto pt-6 pb-4"
      >
        <p className="text-[11px] font-black uppercase tracking-[0.25em] text-center bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent drop-shadow-sm">
          © 2026 Celine & Nica — LogicBrain
        </p>
      </motion.div>
    </div>
  );

  const renderMap = () => (
    <div className="h-full bg-slate-50 flex flex-col">
      <Header title="Logic Islands" onBack={() => {
        playSFX('CLICK');
        setCurrentScreen('MENU');
      }} />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {ISLANDS.map((island, idx) => {
          const isUnlocked = state.unlockedIslands.includes(island.id);
          return (
            <motion.div
              key={island.id}
              initial={{ x: idx % 2 === 0 ? -20 : 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: idx * 0.1 }}
              onClick={() => {
                if (isUnlocked) {
                  playSFX('CLICK');
                  setQuestionsCount(0);
                  startPuzzle(island.id);
                }
              }}
              className={`relative p-6 rounded-3xl shadow-md border-b-4 active:translate-y-1 transition-all cursor-pointer ${
                isUnlocked ? `${island.color} text-white border-black/10` : 'bg-slate-200 text-slate-400 border-slate-300'
              }`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-black">{island.name}</h3>
                  <p className="text-sm opacity-80 font-medium">{island.description}</p>
                </div>
                {!isUnlocked && <Lock className="w-6 h-6 opacity-50" />}
              </div>
              {!isUnlocked && (
                <div className="mt-4 text-xs font-bold uppercase tracking-widest bg-black/10 inline-block px-3 py-1 rounded-full">
                  Unlocks at {island.unlockBP} BP
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );

  const renderPuzzle = () => {
    if (!currentPuzzle) {
      return (
        <div className="h-full flex flex-col items-center justify-center space-y-4 bg-white">
          <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
          <p className="text-slate-400 font-bold animate-pulse">Generating Challenge...</p>
        </div>
      );
    }

    return (
      <motion.div 
        key={currentPuzzle.id}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="h-full bg-white flex flex-col relative"
      >
        <div className="p-6 flex justify-between items-center bg-slate-50 border-b border-slate-100">
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => {
                playSFX('CLICK');
                setCurrentScreen('MAP');
              }}
              className="p-2 hover:bg-slate-200 rounded-xl transition-colors active:scale-90"
            >
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            </button>
            <div className="flex items-center space-x-2">
              <Timer className={`w-5 h-5 ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-slate-400'}`} />
              <span className={`font-mono font-bold ${timeLeft < 10 ? 'text-red-500' : 'text-slate-600'}`}>
                00:{timeLeft.toString().padStart(2, '0')}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 bg-indigo-100 px-3 py-1 rounded-full">
              <Brain className="w-4 h-4 text-indigo-600" />
              <span className="text-indigo-600 font-bold text-sm">{questionsCount + 1}/10</span>
            </div>
            <div className="flex items-center space-x-1 bg-amber-100 px-3 py-1 rounded-full">
              <Trophy className="w-4 h-4 text-amber-600" />
              <span className="text-amber-600 font-bold text-sm">{currentPuzzle.points}</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 w-full bg-slate-100">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${(questionsCount / 10) * 100}%` }}
            className="h-full bg-indigo-500"
          />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-12">
          <motion.div
            key={currentPuzzle.id}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="space-y-4"
          >
            <p className="text-xs font-bold text-indigo-500 uppercase tracking-widest">
              {currentPuzzle.type.replace(/_/g, ' ')}
            </p>
            <h2 className="text-2xl font-bold text-slate-800 whitespace-pre-line leading-relaxed">
              {currentPuzzle.question}
            </h2>
          </motion.div>

          {timeLeft === 0 && !puzzleFeedback && (
            <motion.p 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-rose-500 font-black text-xl uppercase tracking-widest"
            >
              Time's Up!
            </motion.p>
          )}

          <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
            {currentPuzzle.options?.map((option, idx) => {
              const isHinted = hintUsed && option !== currentPuzzle.answer && idx % 2 === 0; // Simple hint logic: hide some wrong options
              return (
                <motion.button
                  key={idx}
                  whileHover={!isHinted ? { scale: 1.02 } : {}}
                  whileTap={!isHinted ? { scale: 0.98 } : {}}
                  disabled={isHinted}
                  onClick={() => !puzzleFeedback && handleAnswer(option)}
                  className={`p-6 border-2 rounded-2xl text-2xl font-bold transition-colors ${
                    isHinted 
                      ? 'bg-slate-100 border-slate-100 text-slate-300 opacity-50 cursor-not-allowed' 
                      : 'bg-slate-50 hover:bg-indigo-50 border-slate-100 hover:border-indigo-200 text-slate-700'
                  }`}
                >
                  {option}
                </motion.button>
              );
            })}
          </div>
        </div>

        <AnimatePresence>
          {puzzleFeedback && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              className={`fixed inset-0 flex items-center justify-center z-50 pointer-events-none`}
            >
              <div className={`p-12 rounded-full shadow-2xl ${puzzleFeedback === 'CORRECT' ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                {puzzleFeedback === 'CORRECT' ? (
                  <CheckCircle2 className="w-24 h-24 text-white" />
                ) : (
                  <XCircle className="w-24 h-24 text-white" />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="p-6 flex justify-center">
          <button 
            onClick={() => {
              playSFX('CLICK');
              handleHint();
            }}
            disabled={state.hints === 0 || hintUsed}
            className={`flex items-center space-x-2 font-bold text-sm transition-colors ${
              state.hints === 0 || hintUsed ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-indigo-500'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            <span>Use Hint ({state.hints} Left)</span>
          </button>
        </div>
      </motion.div>
    );
  };

  const renderAvatars = () => (
    <div className="h-full bg-slate-50 flex flex-col">
      <Header title="Avatar Collection" onBack={() => {
        playSFX('CLICK');
        setCurrentScreen('MENU');
      }} />
      <div className="flex-1 overflow-y-auto p-6 grid grid-cols-2 gap-4">
        {AVATARS.map((avatar) => {
          const isUnlocked = state.unlockedAvatars.includes(avatar.id);
          const isSelected = state.currentAvatarId === avatar.id;
          return (
            <div 
              key={avatar.id}
              onClick={() => {
                if (isUnlocked) {
                  playSFX('CLICK');
                  setAvatar(avatar.id);
                }
              }}
              className={`p-4 rounded-3xl border-2 transition-all cursor-pointer text-center space-y-2 ${
                isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 
                isUnlocked ? 'bg-white border-slate-200 text-slate-800' : 
                'bg-slate-200 border-slate-200 text-slate-400'
              }`}
            >
              <div className="text-5xl mb-2">{avatar.emoji}</div>
              <p className="font-bold text-sm">{avatar.name}</p>
              <p className={`text-[10px] uppercase font-black tracking-tighter ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                {avatar.bonus}
              </p>
              {!isUnlocked && (
                <div className="text-[10px] font-bold text-rose-500">
                  Lvl {avatar.unlockLevel} Required
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderStats = () => (
    <div className="h-full bg-slate-50 flex flex-col">
      <Header title="Brain Stats" onBack={() => {
        playSFX('CLICK');
        setCurrentScreen('MENU');
      }} />
      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 text-center">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">LogicBrain Score</p>
          <h2 className="text-5xl font-black text-indigo-600">
            {Math.floor((Object.values(state.stats) as number[]).reduce((a, b) => a + b, 0) / 5)}
          </h2>
          <p className="text-sm text-slate-500 mt-2 font-medium">Top 15% of players</p>
        </div>

        <div className="space-y-4">
          {Object.entries(state.stats).map(([key, value]) => (
            <div key={key} className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
                <span>{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                <span>{value}%</span>
              </div>
              <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${value}%` }}
                  className="h-full bg-indigo-500"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Puzzles Solved" value={state.completedPuzzles} />
          <StatCard label="Brain Points" value={state.brainPoints} />
          <StatCard label="Daily Streak" value={`${state.streak} Days`} />
          <StatCard label="Current Level" value={state.level} />
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="h-full bg-slate-50 flex flex-col">
      <Header title="Settings" onBack={() => {
        playSFX('CLICK');
        setCurrentScreen('MENU');
      }} />
      <div className="p-6 space-y-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-100 space-y-4">
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-700">Background Music</span>
            <button 
              onClick={() => {
                playSFX('CLICK');
                updateSettings({ bgmEnabled: !state.settings.bgmEnabled });
              }}
              className={`w-12 h-6 rounded-full relative transition-colors ${state.settings.bgmEnabled ? 'bg-indigo-600' : 'bg-slate-200'}`}
            >
              <motion.div 
                animate={{ x: state.settings.bgmEnabled ? 24 : 4 }}
                className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm" 
              />
            </button>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-700">Sound Effects</span>
            <button 
              onClick={() => {
                playSFX('CLICK');
                updateSettings({ sfxEnabled: !state.settings.sfxEnabled });
              }}
              className={`w-12 h-6 rounded-full relative transition-colors ${state.settings.sfxEnabled ? 'bg-indigo-600' : 'bg-slate-200'}`}
            >
              <motion.div 
                animate={{ x: state.settings.sfxEnabled ? 24 : 4 }}
                className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm" 
              />
            </button>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-700">Notifications</span>
            <button 
              onClick={() => {
                playSFX('CLICK');
                updateSettings({ notificationsEnabled: !state.settings.notificationsEnabled });
              }}
              className={`w-12 h-6 rounded-full relative transition-colors ${state.settings.notificationsEnabled ? 'bg-indigo-600' : 'bg-slate-200'}`}
            >
              <motion.div 
                animate={{ x: state.settings.notificationsEnabled ? 24 : 4 }}
                className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm" 
              />
            </button>
          </div>
        </div>

        <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-indigo-600">
              <Download className="w-5 h-5" />
              <h3 className="font-bold">Install App</h3>
            </div>
            {deferredPrompt && (
              <button 
                onClick={handleInstall}
                className="px-3 py-1 bg-indigo-600 text-white text-[10px] font-bold rounded-full shadow-sm"
              >
                INSTALL NOW
              </button>
            )}
          </div>
          <p className="text-xs text-indigo-700 leading-relaxed">
            Install LogicBrain on your Android device for a full-screen, native experience.
          </p>
          <div className="flex space-x-2">
            <button 
              onClick={handleShare}
              className="flex-1 py-2 bg-white text-indigo-600 text-[11px] font-bold rounded-xl border border-indigo-200 flex items-center justify-center space-x-1"
            >
              <Share2 className="w-3 h-3" />
              <span>Share Game Link</span>
            </button>
          </div>
          <div className="pt-2 border-t border-indigo-100">
            <p className="text-[10px] text-indigo-500 font-medium">Manual Install:</p>
            <ol className="text-[10px] text-indigo-400 list-decimal list-inside">
              <li>Open in Chrome</li>
              <li>Tap menu (⋮)</li>
              <li>Select "Install app"</li>
            </ol>
          </div>
        </div>

        {!showResetConfirm ? (
          <button 
            onClick={() => {
              playSFX('CLICK');
              setShowResetConfirm(true);
            }}
            className="w-full p-4 bg-rose-50 text-rose-600 font-bold rounded-2xl border border-rose-100 hover:bg-rose-100 transition-colors"
          >
            Reset All Progress
          </button>
        ) : (
          <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100 space-y-3">
            <p className="text-rose-600 font-bold text-center text-sm">Are you sure? This cannot be undone.</p>
            <div className="flex space-x-2">
              <button 
                onClick={() => {
                  playSFX('CLICK');
                  resetGame();
                  setShowResetConfirm(false);
                }}
                className="flex-1 p-3 bg-rose-600 text-white font-bold rounded-xl shadow-sm"
              >
                Yes, Reset
              </button>
              <button 
                onClick={() => {
                  playSFX('CLICK');
                  setShowResetConfirm(false);
                }}
                className="flex-1 p-3 bg-white text-slate-600 font-bold rounded-xl border border-rose-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderGallery = () => (
    <div className="h-full bg-slate-50 flex flex-col">
      <Header title="Brain Gallery" onBack={() => {
        playSFX('CLICK');
        setCurrentScreen('MENU');
      }} />
      <div className="p-6 flex-1 overflow-y-auto space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Your Memories ({state.photos?.length || 0}/50)</p>
          <label className="cursor-pointer bg-indigo-600 text-white p-2 rounded-xl shadow-md hover:bg-indigo-700 transition-colors">
            <Plus className="w-5 h-5" />
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handlePhotoUpload} 
            />
          </label>
        </div>

        {(!state.photos || state.photos.length === 0) ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
            <div className="bg-slate-100 p-6 rounded-full">
              <Camera className="w-12 h-12 text-slate-300" />
            </div>
            <p className="text-slate-400 font-medium">No photos yet. Capture your brain journey!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {state.photos.map((photo) => (
              <motion.div 
                key={photo.id}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="group relative aspect-square bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100"
              >
                <img 
                  src={photo.url} 
                  alt="Memory" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button 
                    onClick={() => {
                      playSFX('CLICK');
                      deletePhoto(photo.id);
                    }}
                    className="p-2 bg-rose-500 text-white rounded-full shadow-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderAbout = () => (
    <div className="h-full bg-slate-50 flex flex-col overflow-y-auto">
      <Header title="About Developers" onBack={() => {
        playSFX('CLICK');
        setCurrentScreen('MENU');
      }} />
      <div className="p-4 space-y-6">
        <div className="text-center space-y-1">
          <h3 className="text-xl font-black text-slate-800">Meet the Team</h3>
          <p className="text-xs text-slate-500 font-medium">The minds behind LogicBrain</p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <DeveloperCard 
            name="Celine Granza" 
            role="Logic & Puzzle Architect" 
            description="Expert in cognitive science and algorithmic puzzle generation."
            image="/assets/celine.png"
          />
          <DeveloperCard 
            name="Dannica Antonio" 
            role="Lead Designer & Developer" 
            description="Passionate about creating engaging educational experiences through gamification."
            image="/assets/dannica.jpeg"
          />
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm text-center space-y-3">
          <div className="bg-indigo-50 w-10 h-10 rounded-xl flex items-center justify-center mx-auto">
            <Brain className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            LogicBrain was built with the goal of making cognitive training accessible and fun for everyone. We believe that a sharp mind is the best tool for a bright future.
          </p>
          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Version 1.2.0 • Made with ❤️</p>
        </div>
      </div>
    </div>
  );

  if (stateLoading) {
    return (
      <div className="fixed inset-0 bg-slate-50 flex flex-col items-center justify-center space-y-4">
        <div className="bg-indigo-600 p-6 rounded-3xl shadow-xl animate-bounce">
          <Brain className="w-12 h-12 text-white" />
        </div>
        <p className="text-slate-400 font-bold animate-pulse">Syncing Brain Data...</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="fixed inset-0 bg-slate-200 flex items-center justify-center font-sans overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
        
        <div className="w-full max-w-md h-full max-h-[900px] bg-white shadow-2xl overflow-hidden relative sm:rounded-[3rem] sm:border-[8px] sm:border-slate-900 z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentScreen}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="h-full"
            >
              {currentScreen === 'MENU' && renderMenu()}
              {currentScreen === 'MAP' && renderMap()}
              {currentScreen === 'PUZZLE' && renderPuzzle()}
              {currentScreen === 'AVATARS' && renderAvatars()}
              {currentScreen === 'STATS' && renderStats()}
              {currentScreen === 'SETTINGS' && renderSettings()}
              {currentScreen === 'ABOUT' && renderAbout()}
              {currentScreen === 'GALLERY' && renderGallery()}
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {showLevelUp && <LevelUpToast level={state.level} />}
          </AnimatePresence>
        </div>
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] bg-slate-800 text-white px-6 py-3 rounded-2xl shadow-2xl text-sm font-bold flex items-center space-x-3"
            >
              <Info className="w-4 h-4 text-indigo-400" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showLevelUp && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.8, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-white rounded-[40px] p-8 text-center space-y-6 shadow-2xl max-w-sm w-full relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600" />
                <div className="bg-indigo-100 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto">
                  <Trophy className="w-10 h-10 text-indigo-600" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-black text-slate-900">Level Up!</h2>
                  <p className="text-slate-500 font-medium">You've reached Level {state.level}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">New Milestone</p>
                  <p className="text-slate-700 font-bold">Your brain is getting sharper! ✨</p>
                </div>
                <button 
                  onClick={() => setShowLevelUp(false)}
                  className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-200 active:scale-95 transition-transform"
                >
                  AWESOME!
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ErrorBoundary>
  );
}

function MenuButton({ icon, label, onClick, primary = false }: { icon: React.ReactNode, label: string, onClick: () => void, primary?: boolean }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className={`w-full p-4 rounded-2xl flex items-center justify-center space-x-3 font-bold transition-all shadow-sm border-b-4 ${
        primary 
          ? 'bg-indigo-600 text-white border-indigo-800 hover:bg-indigo-700' 
          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
      }`}
    >
      <span className={primary ? 'text-white' : 'text-indigo-600'}>{icon}</span>
      <span>{label}</span>
    </motion.button>
  );
}

function Header({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <div className="p-6 flex items-center space-x-4 bg-white border-b border-slate-100">
      <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
        <ChevronLeft className="w-6 h-6 text-slate-600" />
      </button>
      <h2 className="text-xl font-black text-slate-800 tracking-tight">{title}</h2>
    </div>
  );
}

function StatCard({ label, value }: { label: string, value: number | string }) {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
      <p className="text-xl font-black text-slate-800">{value}</p>
    </div>
  );
}

function DeveloperCard({ name, role, description, image }: { name: string, role: string, description: string, image: string }) {
  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex items-center space-x-4 transition-shadow hover:shadow-md"
    >
      <div className="w-20 h-20 shrink-0 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 to-purple-500 shadow-sm overflow-hidden">
        <div className="w-full h-full rounded-full overflow-hidden border-2 border-white">
          <img src={image} alt={name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        </div>
      </div>
      <div className="text-left flex-1">
        <h4 className="text-base font-black text-slate-800 leading-tight">{name}</h4>
        <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mb-1">{role}</p>
        <p className="text-[11px] text-slate-500 leading-tight line-clamp-2">
          {description}
        </p>
      </div>
    </motion.div>
  );
}

function LevelUpToast({ level }: { level: number }) {
  return (
    <motion.div
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 50, opacity: 0 }}
      className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-indigo-600 text-white px-6 py-3 rounded-full shadow-2xl flex items-center space-x-3 z-50 w-[80%]"
    >
      <Trophy className="w-6 h-6 text-yellow-400" />
      <div className="text-left">
        <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">New Achievement</p>
        <p className="text-sm font-black">Reached Level {level}!</p>
      </div>
    </motion.div>
  );
}
