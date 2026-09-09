import React, { useState } from 'react';
import { Volume2, VolumeX, Trophy, RotateCcw, Sparkles, Palette, Info, X } from 'lucide-react';
import { GameState, GameTheme } from '../types';
import { THEMES } from '../utils/theme';

interface GameOverlayProps {
  gameState: GameState;
  score: number;
  bestScore: number;
  combo: number;
  showCombo: boolean;
  showGrowthNotice?: boolean;
  isMuted: boolean;
  currentTheme: GameTheme;
  isNewBest: boolean;
  onToggleMute: () => void;
  onSelectTheme: (theme: GameTheme) => void;
  onRestart: () => void;
}

export const GameOverlay: React.FC<GameOverlayProps> = ({
  gameState,
  score,
  bestScore,
  combo,
  showCombo,
  showGrowthNotice,
  isMuted,
  currentTheme,
  isNewBest,
  onToggleMute,
  onSelectTheme,
  onRestart,
}) => {
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  return (
    <div id="game-ui-overlay" className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between p-4 md:p-6 select-none z-10">
      {/* Top Bar Controls (pointer-events-auto for interactive buttons) */}
      <div className="w-full flex items-center justify-between max-w-4xl">
        {/* Left Side: Best Score */}
        <div
          id="best-score-badge"
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/75 dark:bg-black/40 backdrop-blur-md shadow-xs border border-white/40 text-slate-800 dark:text-slate-100 font-medium text-sm transition-all"
        >
          <Trophy className="w-4 h-4 text-amber-500 fill-amber-500" />
          <span>最佳:</span>
          <span className="font-bold text-amber-600 dark:text-amber-400">{bestScore}</span>
        </div>

        {/* Right Side: Theme & Sound & Info */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Theme Selector Button */}
          <div className="relative">
            <button
              id="theme-toggle-btn"
              onClick={() => setShowThemePicker((prev) => !prev)}
              aria-label="選擇配色主題"
              className="p-2.5 rounded-full bg-white/80 dark:bg-black/40 backdrop-blur-md shadow-xs border border-white/40 text-slate-700 dark:text-slate-200 hover:bg-white transition-transform active:scale-95 cursor-pointer"
            >
              <Palette className="w-4 h-4" />
            </button>

            {/* Theme Dropdown Menu */}
            {showThemePicker && (
              <div
                id="theme-dropdown"
                className="absolute right-0 mt-2 w-44 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/60 dark:border-slate-800 p-2 z-30"
              >
                <div className="text-xs font-semibold px-2 py-1 text-slate-400 dark:text-slate-500">
                  配色主題
                </div>
                {THEMES.map((th) => (
                  <button
                    key={th.id}
                    id={`theme-btn-${th.id}`}
                    onClick={() => {
                      onSelectTheme(th);
                      setShowThemePicker(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      currentTheme.id === th.id
                        ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 font-bold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{th.name}</span>
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/10 shadow-xs"
                      style={{ backgroundColor: th.getCubeColor(3) }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sound Mute Toggle */}
          <button
            id="sound-toggle-btn"
            onClick={onToggleMute}
            aria-label={isMuted ? '取消靜音' : '靜音'}
            className="p-2.5 rounded-full bg-white/80 dark:bg-black/40 backdrop-blur-md shadow-xs border border-white/40 text-slate-700 dark:text-slate-200 hover:bg-white transition-transform active:scale-95 cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-teal-600" />}
          </button>

          {/* Rules / Info Modal Trigger */}
          <button
            id="rules-info-btn"
            onClick={() => setShowInfo(true)}
            aria-label="遊戲玩法說明"
            className="p-2.5 rounded-full bg-white/80 dark:bg-black/40 backdrop-blur-md shadow-xs border border-white/40 text-slate-700 dark:text-slate-200 hover:bg-white transition-transform active:scale-95 cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Score & Combo Center Banner */}
      <div className="flex flex-col items-center justify-center mt-6">
        <div
          id="score-display"
          className="text-7xl md:text-8xl font-black text-white tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.22)] transition-transform duration-100 ease-out"
        >
          {score}
        </div>

        {/* Combo Feedback */}
        <div
          id="combo-text"
          className={`mt-2 px-4 py-1 rounded-full text-base md:text-lg font-extrabold tracking-wider transition-all duration-200 flex items-center gap-1.5 shadow-md ${
            showCombo && !showGrowthNotice
              ? 'opacity-100 translate-y-0 scale-105 bg-amber-400 text-amber-950 border border-amber-300'
              : 'opacity-0 translate-y-2 scale-95 pointer-events-none'
          }`}
        >
          <Sparkles className="w-4 h-4 fill-current" />
          <span>PERFECT! {combo > 1 ? `x${combo}` : ''}</span>
        </div>

        {/* 5-Combo Growth Reward Glowing Visual Feedback */}
        <div
          id="growth-reward-badge"
          className={`mt-2 px-5 py-2 rounded-full font-black text-sm md:text-base tracking-wider flex items-center gap-2 shadow-[0_0_35px_rgba(251,191,36,0.9)] border-2 border-yellow-200 bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-400 text-amber-950 transition-all duration-300 transform ${
            showGrowthNotice
              ? 'opacity-100 scale-110 translate-y-0 animate-bounce'
              : 'opacity-0 scale-90 translate-y-2 pointer-events-none hidden'
          }`}
        >
          <Sparkles className="w-5 h-5 fill-amber-700 text-amber-900 animate-spin" />
          <span>✨ 連續 5 次完美！方塊變寬 +10%！✨</span>
        </div>
      </div>

      {/* Bottom Start / Action Hints */}
      <div className="mb-14 md:mb-10 flex flex-col items-center pointer-events-none">
        {gameState === 'START' && (
          <div
            id="start-msg"
            className="px-6 py-3 rounded-full bg-black/25 backdrop-blur-md border border-white/20 text-white font-medium text-sm md:text-base tracking-widest animate-pulse shadow-lg"
          >
            點擊螢幕 或 按空白鍵 放置
          </div>
        )}

        {gameState === 'PLAYING' && (
          <div className="text-white/60 text-xs tracking-wider">
            連擊完美對齊可升階音效與擴增木塊
          </div>
        )}
      </div>

      {/* Game Over Modal */}
      {gameState === 'GAMEOVER' && (
        <div
          id="game-over-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-auto p-4 animate-in fade-in duration-200"
        >
          <div
            id="game-over-panel"
            className="w-full max-w-sm bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl p-6 md:p-8 text-center shadow-2xl border border-white/50 dark:border-slate-800 transform transition-all animate-in zoom-in-95 duration-200"
          >
            {isNewBest ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mb-3">
                <Trophy className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                創下歷史新高！
              </div>
            ) : (
              <div className="text-xs font-bold tracking-widest text-slate-400 uppercase mb-2">
                STACK OVER
              </div>
            )}

            <h2 className="text-2xl md:text-3xl font-black text-slate-800 dark:text-slate-100 mb-4">
              遊戲結束
            </h2>

            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 mb-6 space-y-2 border border-slate-100 dark:border-slate-800">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 text-sm">
                <span>本次得分</span>
                <span id="final-score" className="text-2xl font-black text-slate-900 dark:text-white">
                  {score}
                </span>
              </div>
              <div className="h-px bg-slate-200 dark:bg-slate-700/60" />
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 text-sm">
                <span>最佳紀錄</span>
                <span id="best-score" className="text-xl font-bold text-amber-600 dark:text-amber-400">
                  {bestScore}
                </span>
              </div>
            </div>

            <button
              id="restart-btn"
              onClick={onRestart}
              className="w-full py-3.5 px-6 rounded-2xl bg-teal-600 hover:bg-teal-500 active:scale-98 text-white font-bold text-base shadow-lg shadow-teal-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>再玩一次</span>
            </button>

            <div className="mt-3 text-xs text-slate-400 dark:text-slate-500">
              按空白鍵 (Space) 亦可快速重開
            </div>
          </div>
        </div>
      )}

      {/* Game Rules / Instructions Modal */}
      {showInfo && (
        <div
          id="rules-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-auto p-4 animate-in fade-in duration-150"
        >
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative">
            <button
              id="close-rules-btn"
              onClick={() => setShowInfo(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-600" />
              <span>玩法與特色</span>
            </h3>

            <div className="text-sm text-slate-600 dark:text-slate-300 space-y-3 leading-relaxed">
              <p>
                <strong>🎮 操作方式：</strong>
                電腦點擊滑鼠左鍵或按 <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded font-mono text-xs">空白鍵</kbd>，手機與平板點擊螢幕任意位置。
              </p>
              <p>
                <strong>📐 重力裁切物理：</strong>
                超出底座的部分會被切除並化為獨立矩形方塊，在真實向下重力加速度（GRAVITY）與旋轉動量作用下墜出畫面！
              </p>
              <p>
                <strong>🌟 連續 5 次 PERFECT 獎勵：</strong>
                完美切齊將觸發升半音階清脆音效；連續達成 5 次 Perfect，方塊尺寸將自動「長大變寬 10%」（不超過初始尺寸），並伴隨耀眼發光提示音與光環！
              </p>
              <p>
                <strong>🎨 色彩漸變：</strong>
                隨著樓層攀升，方塊與背景將無縫流暢過渡至不同色相。
              </p>
            </div>

            <button
              id="got-it-btn"
              onClick={() => setShowInfo(false)}
              className="w-full mt-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold text-sm hover:opacity-90 cursor-pointer"
            >
              了解，開始挑戰！
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
