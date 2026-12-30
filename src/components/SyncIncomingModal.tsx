import { RefreshCw, Download, X } from 'lucide-react';
import type { FamilyState } from '../types/game';

interface SyncIncomingModalProps {
  incoming: FamilyState;
  onMerge: () => void;
  onReplace: () => void;
  onDismiss: () => void;
}

export function SyncIncomingModal({ incoming, onMerge, onReplace, onDismiss }: SyncIncomingModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="animate-slide-up relative w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
        <button
          type="button"
          onClick={onDismiss}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-3xl">
            💬
          </div>
          <h2 className="mt-3 text-lg font-black text-slate-800">收到家庭群組最新進度！</h2>
          <p className="mt-1 text-xs text-slate-600">
            來自「<strong className="text-slate-800">{incoming.name}</strong>」的同步分享
          </p>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3 text-center">
          <div>
            <div className="text-lg font-black text-teal-700">{incoming.totalPoints}</div>
            <div className="text-[10px] font-bold text-slate-500">總積分</div>
          </div>
          <div>
            <div className="text-lg font-black text-amber-600">Lv.{incoming.unlockedLevel}</div>
            <div className="text-[10px] font-bold text-slate-500">目前關卡</div>
          </div>
          <div>
            <div className="text-lg font-black text-violet-600">{incoming.sceneBlocks.length}</div>
            <div className="text-[10px] font-bold text-slate-500">3D 模型</div>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onMerge}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#06C755] text-sm font-black text-white shadow-md active:scale-[0.98]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>智慧合併雙方紀錄（推薦）</span>
          </button>
          <button
            type="button"
            onClick={onReplace}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-xs font-extrabold text-slate-700 active:scale-[0.98]"
          >
            <Download className="h-4 w-4" />
            <span>直接載入群組這份進度</span>
          </button>
        </div>
      </div>
    </div>
  );
}
