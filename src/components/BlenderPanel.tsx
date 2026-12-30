import { useRef, useState } from 'react';
import { Download, Upload, FileCode2, Copy, Check, Puzzle, Trash2, FileJson } from 'lucide-react';
import type { FamilyState, SceneBlock } from '../types/game';
import {
  downloadTextFile,
  exportSceneJSON,
  generateBlenderAddonScript,
  generateBlenderPythonScript,
  parseSceneBlocksJSON,
} from '../three/blenderBridge';

interface BlenderPanelProps {
  state: FamilyState;
  onExportGLB: () => Promise<number>;
  onImportGLB: (file: File) => Promise<string>;
  onClearImportedGLB: () => void;
  onImportJSONBlocks: (blocks: SceneBlock[]) => void;
  onNotify: (msg: string) => void;
}

export function BlenderPanel({
  state,
  onExportGLB,
  onImportGLB,
  onClearImportedGLB,
  onImportJSONBlocks,
  onNotify,
}: BlenderPanelProps) {
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [copied, setCopied] = useState(false);

  const bpyScript = generateBlenderPythonScript(state);

  const handleGlbExport = async () => {
    setBusy(true);
    try {
      const bytes = await onExportGLB();
      onNotify(`✅ 已匯出 Blender 場景 .glb（${Math.max(1, Math.round(bytes / 1024))} KB），含島嶼與全員 3D 角色！`);
    } catch {
      onNotify('⚠️ 匯出失敗，請稍後再試');
    } finally {
      setBusy(false);
    }
  };

  const handleGlbImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      await onImportGLB(file);
      onNotify(`🎉 成功把「${file.name}」放到築夢島上！`);
    } catch {
      onNotify('⚠️ 讀取 .glb/.gltf 失敗，請確認檔案格式正確');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleJsonImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const blocks = parseSceneBlocksJSON(txt);
      if (!blocks) {
        onNotify('⚠️ JSON 格式不符，請使用本遊戲匯出的場景檔');
        return;
      }
      onImportJSONBlocks(blocks);
      onNotify(`✅ 已匯入 ${blocks.length} 個 3D 建築方塊！`);
    } catch {
      onNotify('⚠️ 無法讀取 JSON 檔案');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(bpyScript);
      setCopied(true);
      onNotify('📋 已複製 Blender Python 建模腳本！');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('請長按下方程式碼框手動複製');
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Studio Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl shadow-md">
        <img
          src="./assets/level_star_observatory.webp"
          alt="Blender 創意工坊"
          className="h-36 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-950/88 via-indigo-900/60 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center p-4 text-white">
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-orange-500/90 px-2.5 py-0.5 text-[10px] font-extrabold shadow">
            🧊 Blender 雙向創意橋接
          </span>
          <h2 className="mt-1.5 text-lg font-black">把家庭 3D 島嶼帶進 Blender</h2>
          <p className="mt-0.5 max-w-xs text-xs text-indigo-100">
            支援一鍵匯出 .glb（含 3D 角色）、原生 .py 腳本、側邊欄外掛與回傳模型！
          </p>
        </div>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={glbInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={handleGlbImportChange}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleJsonImportChange}
      />

      {/* Primary Action Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          disabled={busy}
          onClick={handleGlbExport}
          className="flex min-h-[76px] items-center gap-3 rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-500 to-amber-500 p-3.5 text-left text-white shadow-md transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <Download className="h-6 w-6" />
          </div>
          <div>
            <div className="text-sm font-black">匯出 .glb 給 Blender</div>
            <div className="text-[11px] text-orange-50">含浮空島、地標、積木與全員角色</div>
          </div>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => glbInputRef.current?.click()}
          className="flex min-h-[76px] items-center gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-600 to-violet-600 p-3.5 text-left text-white shadow-md transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <Upload className="h-6 w-6" />
          </div>
          <div>
            <div className="text-sm font-black">匯入 Blender .glb 模型</div>
            <div className="text-[11px] text-indigo-100">把自製角色或建築放到島上展示</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            downloadTextFile(
              bpyScript,
              `dream_island_L${state.unlockedLevel}_blender.py`,
              'text/x-python;charset=utf-8'
            );
            onNotify('🐍 已下載 Blender 原生 Python 建模腳本！');
          }}
          className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-teal-300 active:scale-[0.98]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <FileCode2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-black text-slate-800">下載 Blender .py 腳本</div>
            <div className="text-[10px] text-slate-500">自動轉為 Z-up 座標＋材質分層</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            downloadTextFile(
              generateBlenderAddonScript(),
              'dream_island_blender_addon.py',
              'text/x-python;charset=utf-8'
            );
            onNotify('🧩 已下載 Blender 側邊欄橋接外掛！');
          }}
          className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-violet-300 active:scale-[0.98]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <Puzzle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-black text-slate-800">下載 Blender 側邊欄外掛</div>
            <div className="text-[10px] text-slate-500">按 N 鍵即可一鍵匯入／匯出</div>
          </div>
        </button>
      </div>

      {/* Extra Utilities */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setShowScript((v) => !v)}
          className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95"
        >
          <FileCode2 className="h-3.5 w-3.5 text-teal-600" />
          <span>{showScript ? '隱藏腳本預覽' : '預覽 / 複製 .py 腳本'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            exportSceneJSON(state);
            onNotify('📦 已匯出 JSON 場景佈局檔！');
          }}
          className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95"
        >
          <FileJson className="h-3.5 w-3.5 text-amber-600" />
          <span>匯出 JSON</span>
        </button>
        <button
          type="button"
          onClick={() => jsonInputRef.current?.click()}
          className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95"
        >
          <Upload className="h-3.5 w-3.5 text-sky-600" />
          <span>匯入 JSON</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onClearImportedGLB();
            onNotify('已清除外部匯入的 Blender 模型');
          }}
          className="flex items-center gap-1 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 active:scale-95"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>清除匯入模型</span>
        </button>
      </div>

      {/* Live Script Preview */}
      {showScript && (
        <div className="animate-slide-up overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-700 px-3 py-2">
            <span className="text-[11px] font-bold text-amber-300">dream_island_blender.py</span>
            <button
              type="button"
              onClick={handleCopyScript}
              className="flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-600 active:scale-95"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? '已複製' : '複製腳本'}</span>
            </button>
          </div>
          <pre className="soft-scroll max-h-60 overflow-auto p-3 text-[11px] leading-relaxed text-emerald-200">
            <code>{bpyScript}</code>
          </pre>
        </div>
      )}

      {/* 3-Step Workflow Guide */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
        <h3 className="text-sm font-black text-slate-800">3 步驟快速連接 Blender</h3>
        <ol className="mt-2 space-y-2 text-xs text-slate-600">
          <li className="flex gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[11px] font-black text-orange-700">
              1
            </span>
            <span>
              點擊「<strong className="text-slate-800">匯出 .glb 給 Blender</strong>」（電腦版也可直接透過 LINE 傳到電腦打開）。
            </span>
          </li>
          <li className="flex gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[11px] font-black text-teal-700">
              2
            </span>
            <span>
              打開 Blender → <strong className="text-slate-800">File → Import → glTF 2.0 (.glb)</strong>，就能繼續雕琢材質、骨架動畫或 3D 列印！
            </span>
          </li>
          <li className="flex gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-black text-indigo-700">
              3
            </span>
            <span>
              在 Blender 完成新作品後匯出為 <strong className="text-slate-800">.glb</strong>，再按上方「匯入模型」就能放回全家浮空島！
            </span>
          </li>
        </ol>
      </div>
    </div>
  );
}
