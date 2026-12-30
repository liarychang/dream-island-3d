import { CheckCircle2, Lock, Sparkles, Gift, Play } from 'lucide-react';
import {
  CATEGORY_META,
  LEVELS,
  type FamilyTask,
  type PoseId,
  type TaskCategory,
} from '../types/game';

interface LevelsPanelProps {
  totalPoints: number;
  completedCount: number;
  unlockedLevel: number;
  customRewards: Record<number, string>;
  tasks: FamilyTask[];
  onUpdateReward: (level: number, text: string) => void;
  onTryPose: (poseId: PoseId) => void;
}

export function LevelsPanel({
  totalPoints,
  completedCount,
  unlockedLevel,
  customRewards,
  tasks,
  onUpdateReward,
  onTryPose,
}: LevelsPanelProps) {
  // Compute category completion stats
  const catCounts: Record<TaskCategory, number> = {
    chores: 0,
    study: 0,
    health: 0,
    kindness: 0,
    creative: 0,
  };
  for (const t of tasks) {
    catCounts[t.category] += t.completedCount;
  }
  const maxCat = Math.max(1, ...Object.values(catCounts));

  return (
    <div className="space-y-4 pb-6">
      {/* Compact Stats Dashboard */}
      <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-amber-50 p-3.5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-teal-800">家庭累積成效總覽</div>
            <div className="mt-0.5 text-2xl font-black text-slate-900">
              {totalPoints} <span className="text-xs font-bold text-slate-500">積分</span>
            </div>
          </div>
          <div className="text-right">
            <div className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">
              第 {unlockedLevel} / 6 關
            </div>
            <div className="mt-1 text-[11px] font-semibold text-slate-500">累計完成 {completedCount} 次打卡</div>
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          {(Object.keys(CATEGORY_META) as TaskCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const val = catCounts[cat];
            const pct = Math.round((val / maxCat) * 100);
            return (
              <div key={cat} className="flex items-center gap-2 text-[11px]">
                <span className="w-16 shrink-0 font-bold text-slate-600">
                  {meta.emoji} {meta.label.slice(0, 2)}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${val > 0 ? Math.max(8, pct) : 0}%`, backgroundColor: meta.barColor }}
                  />
                </div>
                <span className="w-8 text-right font-bold text-slate-600">{val}次</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6 Level Progression Cards */}
      <div className="space-y-3">
        {LEVELS.map((lv) => {
          const unlocked = unlockedLevel >= lv.level;
          const isCurrent = unlockedLevel === lv.level;
          const progress = lv.nextPoints
            ? Math.min(100, Math.max(0, Math.round(((totalPoints - lv.minPoints) / (lv.nextPoints - lv.minPoints)) * 100)))
            : 100;

          return (
            <div
              key={lv.level}
              className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
                isCurrent
                  ? 'border-amber-400 ring-2 ring-amber-200'
                  : unlocked
                    ? 'border-emerald-200'
                    : 'border-slate-200 opacity-85'
              }`}
            >
              {/* Illustration Banner */}
              <div className="relative h-32 w-full overflow-hidden bg-slate-100">
                <img
                  src={lv.image}
                  alt={lv.title}
                  className={`h-full w-full object-cover transition duration-500 ${unlocked ? '' : 'grayscale-[55%] brightness-90'}`}
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
                <div className="absolute left-3 top-2.5 flex items-center gap-1.5">
                  <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-black text-slate-800 shadow">
                    Lv.{lv.level}
                  </span>
                  {unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                      <CheckCircle2 className="h-3 w-3" />
                      {isCurrent ? '目前關卡' : '已達成'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800/80 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      <Lock className="h-3 w-3" />
                      需 {lv.minPoints} 分
                    </span>
                  )}
                </div>
                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <h3 className="text-base font-black drop-shadow">{lv.title}</h3>
                  <p className="text-[11px] font-medium text-white/90 drop-shadow">{lv.subtitle}</p>
                </div>
              </div>

              <div className="space-y-2.5 p-3">
                {/* Progress bar */}
                {unlocked && lv.nextPoints && (
                  <div>
                    <div className="mb-1 flex justify-between text-[10px] font-bold text-slate-500">
                      <span>關卡進度</span>
                      <span>
                        {Math.min(totalPoints, lv.nextPoints)} / {lv.nextPoints} 分
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${progress}%`, backgroundColor: lv.accentColor }}
                      />
                    </div>
                  </div>
                )}

                {/* Unlocked Landmark & Cool Pose */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-violet-50/80 px-2.5 py-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[11px] font-extrabold text-violet-800">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>解鎖動作：{lv.unlockedPoseLabel}</span>
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600">新 3D 地標：{lv.landmarkName}</div>
                  </div>
                  {unlocked && (
                    <button
                      type="button"
                      onClick={() => onTryPose(lv.unlockedPoseId)}
                      className="flex shrink-0 items-center gap-1 rounded-full bg-violet-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm active:scale-95"
                    >
                      <Play className="h-3 w-3" />
                      <span>立即試跳</span>
                    </button>
                  )}
                </div>

                {/* Real-world Outcome */}
                <div className="rounded-xl bg-emerald-50/75 px-3 py-2">
                  <div className="text-xs font-extrabold text-emerald-800">🏆 達成成效：{lv.outcomeTitle}</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-900/80">{lv.outcomeDescription}</p>
                </div>

                {/* Editable Family Reward */}
                <div className="flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/60 px-2.5 py-1.5">
                  <Gift className="h-4 w-4 shrink-0 text-amber-600" />
                  <input
                    type="text"
                    value={customRewards[lv.level] ?? lv.defaultReward}
                    onChange={(e) => onUpdateReward(lv.level, e.target.value)}
                    maxLength={60}
                    className="w-full bg-transparent text-xs font-bold text-amber-950 outline-none placeholder:text-amber-400"
                    placeholder="填寫這關的家庭真實獎勵…"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
