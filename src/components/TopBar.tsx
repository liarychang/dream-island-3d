import { useState } from 'react';
import { Volume2, VolumeX, Sun, Sunset, Moon, Share2, Music2 } from 'lucide-react';
import { LEVELS, MUSIC_TRACKS, type MusicTrackId, type ThemeMode } from '../types/game';

interface TopBarProps {
  familyName: string;
  totalPoints: number;
  unlockedLevel: number;
  themeMode: ThemeMode;
  bgmPlaying: boolean;
  trackId: MusicTrackId;
  onToggleBgm: () => void;
  onSelectTrack: (track: MusicTrackId) => void;
  onCycleTheme: () => void;
  onOpenShare: () => void;
}

export function TopBar({
  familyName,
  totalPoints,
  unlockedLevel,
  themeMode,
  bgmPlaying,
  trackId,
  onToggleBgm,
  onSelectTrack,
  onCycleTheme,
  onOpenShare,
}: TopBarProps) {
  const [showTracks, setShowTracks] = useState(false);

  const curMeta = LEVELS.find((l) => l.level === unlockedLevel) || LEVELS[0];
  const nextPts = curMeta.nextPoints;
  const pct = nextPts
    ? Math.min(100, Math.max(0, Math.round(((totalPoints - curMeta.minPoints) / (nextPts - curMeta.minPoints)) * 100)))
    : 100;

  return (
    <header className="relative z-30 flex items-center justify-between gap-2 border-b border-amber-200/70 bg-white/90 px-3 py-2 shadow-sm backdrop-blur-md">
      {/* Left: Family Brand + Points Progress */}
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 text-lg text-white shadow">
          🏝️
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate text-sm font-black text-slate-800 sm:text-base">{familyName}</h1>
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
              Lv.{unlockedLevel}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-2">
            <span className="text-xs font-extrabold text-teal-700">{totalPoints} 分</span>
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200 sm:w-24">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-teal-500 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="hidden text-[10px] font-semibold text-slate-500 sm:inline">
              {nextPts ? `距下一關還差 ${Math.max(0, nextPts - totalPoints)} 分` : '已達滿級城堡！'}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Music, Lighting & LINE Share */}
      <div className="flex shrink-0 items-center gap-1.5">
        <div className="relative">
          <button
            type="button"
            onClick={onToggleBgm}
            className={`flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-bold transition active:scale-95 ${
              bgmPlaying
                ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            title={bgmPlaying ? '暫停背景音樂' : '播放打任務音樂'}
          >
            {bgmPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span className="hidden sm:inline">{bgmPlaying ? '音樂中' : '音樂'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowTracks((s) => !s)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-50 text-violet-700 hover:bg-violet-100 active:scale-95"
          title="切換任務音樂"
        >
          <Music2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onCycleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-50 text-amber-600 hover:bg-amber-100 active:scale-95"
          title="切換晨曦／日落／星夜"
        >
          {themeMode === 'morning' ? (
            <Sun className="h-4 w-4" />
          ) : themeMode === 'sunset' ? (
            <Sunset className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-600" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenShare}
          className="flex h-9 items-center gap-1 rounded-full bg-[#06C755] px-3 text-xs font-extrabold text-white shadow-sm hover:brightness-105 active:scale-95"
          title="分享到 LINE 家庭群"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>LINE</span>
        </button>
      </div>

      {/* Music Track Popover */}
      {showTracks && (
        <div className="absolute right-3 top-14 z-40 w-60 rounded-2xl border border-violet-100 bg-white/98 p-2 shadow-2xl backdrop-blur">
          <div className="px-2 py-1 text-[11px] font-bold text-slate-500">選擇打任務背景音樂</div>
          {MUSIC_TRACKS.map((tr) => {
            const active = tr.id === trackId && bgmPlaying;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => {
                  onSelectTrack(tr.id);
                  setShowTracks(false);
                }}
                className={`mt-1 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition active:scale-[0.98] ${
                  active ? 'bg-violet-100 text-violet-900' : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span className="text-lg">{tr.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold">{tr.title}</div>
                  <div className="text-[10px] text-slate-500">{tr.subtitle}</div>
                </div>
                {active && <span className="text-[10px] font-bold text-violet-700">播放中</span>}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
