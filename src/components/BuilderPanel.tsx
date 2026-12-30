import {
  RotateCw,
  Trash2,
  Copy,
  Undo2,
  Grid,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Lock,
  Hand,
  Hammer,
} from 'lucide-react';
import { BLOCK_CATALOG, COLOR_PALETTE, type BlockType, type SceneBlock } from '../types/game';

interface BuilderPanelProps {
  unlockedLevel: number;
  buildMode: boolean;
  selectedBlockType: BlockType;
  selectedColor: string;
  selectedBlock: SceneBlock | null;
  gridSnap: boolean;
  canUndo: boolean;
  onSetBuildMode: (val: boolean) => void;
  onSelectBlockType: (t: BlockType) => void;
  onSelectColor: (hex: string) => void;
  onToggleGridSnap: () => void;
  onUpdateSelectedBlock: (patch: Partial<SceneBlock>) => void;
  onDuplicateSelectedBlock: () => void;
  onDeleteSelectedBlock: () => void;
  onUndo: () => void;
}

export function BuilderPanel({
  unlockedLevel,
  buildMode,
  selectedBlockType,
  selectedColor,
  selectedBlock,
  gridSnap,
  canUndo,
  onSetBuildMode,
  onSelectBlockType,
  onSelectColor,
  onToggleGridSnap,
  onUpdateSelectedBlock,
  onDuplicateSelectedBlock,
  onDeleteSelectedBlock,
  onUndo,
}: BuilderPanelProps) {
  return (
    <div className="space-y-4 pb-6">
      {/* Mode Toggle + Quick Actions */}
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onSetBuildMode(false)}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition ${
              !buildMode ? 'bg-white text-slate-900 shadow' : 'text-slate-500'
            }`}
          >
            <Hand className="h-4 w-4" />
            <span>旋轉瀏覽</span>
          </button>
          <button
            type="button"
            onClick={() => onSetBuildMode(true)}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition ${
              buildMode ? 'bg-teal-600 text-white shadow' : 'text-slate-500'
            }`}
          >
            <Hammer className="h-4 w-4" />
            <span>點島放置</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleGridSnap}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition active:scale-95 ${
            gridSnap ? 'border-teal-400 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white text-slate-500'
          }`}
          title="網格對齊"
        >
          <Grid className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 disabled:opacity-40 active:scale-95"
          title="復原上一步"
        >
          <Undo2 className="h-4 w-4" />
        </button>
      </div>

      {/* Selected Block Inspector */}
      {selectedBlock && (
        <div className="animate-slide-up space-y-3 rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-3.5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="text-xs font-black text-amber-900">
              已選取：{selectedBlock.label}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onDuplicateSelectedBlock}
                className="flex h-8 items-center gap-1 rounded-lg bg-white px-2 text-xs font-bold text-slate-700 shadow-sm active:scale-95"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>複製</span>
              </button>
              <button
                type="button"
                onClick={onDeleteSelectedBlock}
                className="flex h-8 items-center gap-1 rounded-lg bg-rose-500 px-2 text-xs font-bold text-white shadow-sm active:scale-95"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>移除</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateSelectedBlock({ x: Number(Math.max(-6, selectedBlock.x - 0.5).toFixed(2)) })}
              className="flex h-10 items-center justify-center rounded-xl bg-white shadow-sm active:scale-95"
            >
              <ArrowLeft className="h-4 w-4 text-slate-700" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSelectedBlock({ z: Number(Math.max(-6, selectedBlock.z - 0.5).toFixed(2)) })}
              className="flex h-10 items-center justify-center rounded-xl bg-white shadow-sm active:scale-95"
            >
              <ArrowUp className="h-4 w-4 text-slate-700" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSelectedBlock({ z: Number(Math.min(6, selectedBlock.z + 0.5).toFixed(2)) })}
              className="flex h-10 items-center justify-center rounded-xl bg-white shadow-sm active:scale-95"
            >
              <ArrowDown className="h-4 w-4 text-slate-700" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSelectedBlock({ x: Number(Math.min(6, selectedBlock.x + 0.5).toFixed(2)) })}
              className="flex h-10 items-center justify-center rounded-xl bg-white shadow-sm active:scale-95"
            >
              <ArrowRight className="h-4 w-4 text-slate-700" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateSelectedBlock({ rotY: selectedBlock.rotY + Math.PI / 4 })}
              className="flex h-9 items-center gap-1 rounded-xl bg-white px-3 text-xs font-bold text-slate-700 shadow-sm active:scale-95"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>轉 45°</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSelectedBlock({ y: Number(Math.min(6, selectedBlock.y + 0.5).toFixed(2)) })}
              className="h-9 rounded-xl bg-white px-2.5 text-xs font-bold text-slate-700 shadow-sm active:scale-95"
            >
              升高
            </button>
            <button
              type="button"
              onClick={() => onUpdateSelectedBlock({ y: Number(Math.max(0, selectedBlock.y - 0.5).toFixed(2)) })}
              className="h-9 rounded-xl bg-white px-2.5 text-xs font-bold text-slate-700 shadow-sm active:scale-95"
            >
              降低
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-amber-900">縮放 {selectedBlock.scale.toFixed(1)}x</span>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={selectedBlock.scale}
              onChange={(e) => onUpdateSelectedBlock({ scale: Number(e.target.value) })}
              className="flex-1 accent-amber-500"
            />
          </div>
        </div>
      )}

      {/* Color Palette */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <div className="mb-2 text-xs font-extrabold text-slate-700">3D 材質配色</div>
        <div className="flex flex-wrap gap-2">
          {COLOR_PALETTE.map((c) => {
            const active = (selectedBlock ? selectedBlock.colorHex : selectedColor).toLowerCase() === c.hex.toLowerCase();
            return (
              <button
                key={c.hex}
                type="button"
                onClick={() => {
                  onSelectColor(c.hex);
                  if (selectedBlock) onUpdateSelectedBlock({ colorHex: c.hex });
                }}
                className={`h-8 w-8 rounded-full border-2 transition active:scale-90 ${
                  active ? 'scale-110 border-slate-900 ring-2 ring-amber-300' : 'border-white shadow'
                }`}
                style={{ backgroundColor: c.hex }}
                title={c.name}
              />
            );
          })}
        </div>
      </div>

      {/* 14-Piece Block Catalog */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-xs font-extrabold text-slate-700">島嶼 3D 建築零件庫</div>
          <span className="text-[10px] font-bold text-teal-700">目前已解鎖 Lv.{unlockedLevel}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
          {BLOCK_CATALOG.map((item) => {
            const locked = item.minLevel > unlockedLevel;
            const active = selectedBlockType === item.type && buildMode;
            return (
              <button
                key={item.type}
                type="button"
                disabled={locked}
                onClick={() => {
                  onSelectBlockType(item.type);
                  onSelectColor(item.defaultColor);
                  onSetBuildMode(true);
                }}
                className={`relative flex flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition active:scale-95 ${
                  locked
                    ? 'cursor-not-allowed border-slate-100 bg-slate-50 opacity-55'
                    : active
                      ? 'border-teal-500 bg-teal-50 shadow ring-2 ring-teal-200'
                      : 'border-slate-200 bg-white hover:border-teal-300'
                }`}
              >
                <span className="text-2xl">{item.emoji}</span>
                <span className="mt-1 text-[11px] font-extrabold text-slate-700">{item.label}</span>
                {locked && (
                  <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                    <Lock className="h-2.5 w-2.5" />
                    Lv.{item.minLevel}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
