import { useState, useRef, useEffect, useCallback } from 'react';
import { GameState, GameTheme } from './types';
import { THEMES } from './utils/theme';
import { sound } from './utils/sound';
import { StackCanvas } from './components/StackCanvas';
import { GameOverlay } from './components/GameOverlay';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('START');
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    const saved = localStorage.getItem('stack_best');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [combo, setCombo] = useState<number>(0);
  const [showCombo, setShowCombo] = useState<boolean>(false);
  const [showGrowthNotice, setShowGrowthNotice] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => sound.isMuted);
  const [currentTheme, setCurrentTheme] = useState<GameTheme>(THEMES[0]);
  const [isNewBest, setIsNewBest] = useState<boolean>(false);

  const actionTriggerRef = useRef<(() => void) | null>(null);
  const resetTriggerRef = useRef<(() => void) | null>(null);
  const comboTimerRef = useRef<number | null>(null);
  const growthNoticeTimerRef = useRef<number | null>(null);

  // Score and combo update from game engine
  const handleScoreUpdate = useCallback((newScore: number, newCombo: number, isPerfect: boolean, isGrowthBonus?: boolean) => {
    setScore(newScore);
    setCombo(newCombo);

    if (isGrowthBonus) {
      setShowGrowthNotice(true);
      if (growthNoticeTimerRef.current) {
        window.clearTimeout(growthNoticeTimerRef.current);
      }
      growthNoticeTimerRef.current = window.setTimeout(() => {
        setShowGrowthNotice(false);
      }, 1800);
    }

    if (isPerfect && newCombo > 0) {
      setShowCombo(true);
      if (comboTimerRef.current) {
        window.clearTimeout(comboTimerRef.current);
      }
      comboTimerRef.current = window.setTimeout(() => {
        setShowCombo(false);
      }, 700);
    } else {
      setShowCombo(false);
    }
  }, []);

  // Game over event
  const handleGameOver = useCallback((finalScore: number) => {
    setGameState('GAMEOVER');
    setShowCombo(false);
    setShowGrowthNotice(false);

    setBestScore((prev) => {
      if (finalScore > prev) {
        localStorage.setItem('stack_best', String(finalScore));
        setIsNewBest(true);
        return finalScore;
      }
      setIsNewBest(false);
      return prev;
    });
  }, []);

  // Game start event
  const handleGameStart = useCallback(() => {
    setGameState('PLAYING');
    setScore(0);
    setCombo(0);
    setShowCombo(false);
    setShowGrowthNotice(false);
    setIsNewBest(false);
  }, []);

  // Toggle mute
  const handleToggleMute = useCallback(() => {
    const updated = sound.toggleMute();
    setIsMuted(updated);
  }, []);

  // Restart game
  const handleRestart = useCallback(() => {
    resetTriggerRef.current?.();
  }, []);

  // Pointer and keyboard event routing
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      // Only trigger on primary button (left click) or touch/pen
      if (e.pointerType === 'mouse' && e.button !== 0) {
        return;
      }

      // Check if target or ancestor is interactive button/modal
      const target = e.target as HTMLElement | null;
      if (
        target?.closest('button') ||
        target?.closest('#game-over-panel') ||
        target?.closest('#rules-modal') ||
        target?.closest('#theme-dropdown')
      ) {
        return;
      }

      actionTriggerRef.current?.();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (e.repeat) return; // Prevent key repeat from rapid triggering
        e.preventDefault();
        actionTriggerRef.current?.();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div
      id="stack-game-root"
      className="relative w-screen h-screen overflow-hidden select-none bg-slate-200"
    >
      {/* 3D WebGL Canvas Layer */}
      <StackCanvas
        gameState={gameState}
        score={score}
        bestScore={bestScore}
        theme={currentTheme}
        combo={combo}
        onScoreUpdate={handleScoreUpdate}
        onGameOver={handleGameOver}
        onGameStart={handleGameStart}
        actionTriggerRef={actionTriggerRef}
        resetTriggerRef={resetTriggerRef}
      />

      {/* Modern UI HUD Layer */}
      <GameOverlay
        gameState={gameState}
        score={score}
        bestScore={bestScore}
        combo={combo}
        showCombo={showCombo}
        showGrowthNotice={showGrowthNotice}
        isMuted={isMuted}
        currentTheme={currentTheme}
        isNewBest={isNewBest}
        onToggleMute={handleToggleMute}
        onSelectTheme={setCurrentTheme}
        onRestart={handleRestart}
      />
    </div>
  );
}
