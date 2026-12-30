import { Sparkles, Music, X } from 'lucide-react';
import { LEVELS } from '../types/game';

interface LevelUpModalProps {
  level: number;
  rewardText: string;
  onClose: () => void;
  onWatchDance: () => void;
}

export function LevelUpModal({ level, rewardText, onClose, onWatchDance }: LevelUpModalProps) {
  const meta = LEVELS.find((l) => l.level === level) || LEVELS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="animate-slide-up relative w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative h-44 w-full">
          <img src={meta.image} alt={meta.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-amber-950 shadow">
              <Sparkles className="h-3 w-3" />
              恭喜升級 Lv.{meta.level}
            </span>
            <h2 className="mt-1 text-2xl font-black drop-shadow">{meta.title}</h2>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="rounded-2xl bg-violet-50 p-3 text-center">
            <div className="text-[11px] font-bold text-violet-700">🎉 解鎖全新角色超帥動作</div>
            <div className="mt-0.5 text-base font-black text-violet-900">{meta.unlockedPoseLabel}</div>
            <div className="mt-1 text-[11px] font-semibold text-slate-600">新 3D 地標：{meta.landmarkName}</div>
          </div>

          <div className="rounded-2xl bg-emerald-50 p-3">
            <div className="text-xs font-extrabold text-emerald-800">🏆 達成成效：{meta.outcomeTitle}</div>
            <p className="mt-0.5 text-[11px] text-emerald-900/80">{meta.outcomeDescription}</p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-center">
            <div className="text-[10px] font-bold text-amber-700">本關家庭獎勵約定</div>
            <div className="mt-0.5 text-sm font-black text-amber-950">{rewardText}</div>
          </div>

          <button
            type="button"
            onClick={() => {
              onWatchDance();
              onClose();
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 via-violet-500 to-indigo-500 text-sm font-black text-white shadow-lg active:scale-[0.98]"
          >
            <Music className="h-4 w-4" />
            <span>看全員擺出新動作熱舞慶祝！</span>
          </button>
        </div>
      </div>
    </div>
  );
}
