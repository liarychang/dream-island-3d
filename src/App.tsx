import { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Boxes,
  Trophy,
  Box,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  BLOCK_CATALOG,
  computeLevel,
  createDefaultFamilyState,
  getBestUnlockedPose,
  LEVELS,
  uid,
  type BlockType,
  type FamilyMember,
  type FamilyState,
  type FamilyTask,
  type MusicTrackId,
  type PoseId,
  type SceneBlock,
  type TaskCategory,
  type ThemeMode,
} from './types/game';
import {
  decodeSyncPayload,
  loadFamilyState,
  mergeFamilyStates,
  saveFamilyState,
} from './lib/storage';
import { soundEngine } from './audio/soundEngine';
import { WorldCanvas, type WorldCanvasHandle } from './three/WorldCanvas';
import { TopBar } from './components/TopBar';
import { TasksPanel } from './components/TasksPanel';
import { BuilderPanel } from './components/BuilderPanel';
import { LevelsPanel } from './components/LevelsPanel';
import { BlenderPanel } from './components/BlenderPanel';
import { FamilyPanel } from './components/FamilyPanel';
import { LevelUpModal } from './components/LevelUpModal';
import { SyncIncomingModal } from './components/SyncIncomingModal';

type TabId = 'tasks' | 'build' | 'levels' | 'blender' | 'family';

export default function App() {
  const [state, setState] = useState<FamilyState>(() => loadFamilyState());
  const [tab, setTab] = useState<TabId>('tasks');
  const [buildMode, setBuildMode] = useState(false);
  const [selectedBlockType, setSelectedBlockType] = useState<BlockType>('cube');
  const [selectedColor, setSelectedColor] = useState('#f5e6ca');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [gridSnap, setGridSnap] = useState(true);
  const [historyBlocks, setHistoryBlocks] = useState<SceneBlock[][]>([]);
  const [canvasExpanded, setCanvasExpanded] = useState(false);

  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [trackId, setTrackId] = useState<MusicTrackId>('quest');
  const [showWelcome, setShowWelcome] = useState(true);
  const [levelUpLv, setLevelUpLv] = useState<number | null>(null);
  const [incomingSync, setIncomingSync] = useState<FamilyState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const canvasRef = useRef<WorldCanvasHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  // Persist locally on every update
  useEffect(() => {
    saveFamilyState(state);
  }, [state]);

  // Check URL #sync= payload on load (from LINE family group links!)
  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash && window.location.hash.includes('sync=')) {
        const parsed = decodeSyncPayload(window.location.hash);
        if (parsed) {
          setIncomingSync(parsed);
        }
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  // Unlock Web Audio on first tap (needed for iOS/Android LINE in-app browsers)
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, []);

  const handleToggleBgm = () => {
    const playing = soundEngine.toggleBgm();
    setBgmPlaying(playing);
    soundEngine.playUiClick();
  };

  const handleSelectTrack = (next: MusicTrackId) => {
    setTrackId(next);
    soundEngine.switchTrack(next);
    setBgmPlaying(true);
  };

  const handleCycleTheme = () => {
    soundEngine.playUiClick();
    setState((prev) => {
      const order: ThemeMode[] = ['morning', 'sunset', 'night'];
      const next = order[(order.indexOf(prev.themeMode) + 1) % order.length];
      return { ...prev, themeMode: next, updatedAtMs: Date.now() };
    });
  };

  const handleCompleteTask = (task: FamilyTask) => {
    soundEngine.unlock();
    const actor = state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
    const newTotal = state.totalPoints + task.points;
    const prevLevel = state.unlockedLevel;
    const newLevel = computeLevel(newTotal);
    const leveledUp = newLevel > prevLevel;
    const now = Date.now();

    setState((prev) => ({
      ...prev,
      totalPoints: newTotal,
      completedCount: prev.completedCount + 1,
      unlockedLevel: newLevel,
      members: prev.members.map((m) =>
        m.id === actor.id
          ? { ...m, points: m.points + task.points, tasksDone: m.tasksDone + 1 }
          : m
      ),
      tasks: prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              completedCount: t.completedCount + 1,
              lastCompletedBy: actor.nickname,
              lastCompletedAtMs: now,
            }
          : t
      ),
      logs: [
        {
          id: uid('log'),
          actorId: actor.id,
          actorNickname: actor.nickname,
          actorEmoji: actor.avatarEmoji,
          actionType: (leveledUp ? 'level_up' : 'task_complete') as 'level_up' | 'task_complete',
          taskTitle: leveledUp
            ? `完成「${task.title}」並升級第 ${newLevel} 關！`
            : `完成「${task.title}」`,
          pointsDelta: task.points,
          newTotalPoints: newTotal,
          newLevel,
          leveledUp,
          createdAtMs: now,
        },
        ...prev.logs,
      ].slice(0, 40),
      updatedAtMs: now,
    }));

    // 3D Celebrations & Cool Character Pose!
    canvasRef.current?.triggerCelebration(`+${task.points} 分！`);
    if (leveledUp) {
      soundEngine.playLevelUpFanfare();
      const lvMeta = LEVELS.find((l) => l.level === newLevel);
      canvasRef.current?.triggerCharacterPose('all', lvMeta?.unlockedPoseId ?? 'grand_party', 4.2);
      setLevelUpLv(newLevel);
    } else {
      soundEngine.playTaskComplete();
      const pose: PoseId = newLevel >= 2 ? 'signature' : 'wave';
      canvasRef.current?.triggerCharacterPose(actor.id, pose, 2.8);
      notify(`🎉 ${actor.avatarEmoji} ${actor.nickname} +${task.points} 分！太帥啦！`);
    }
  };

  const handleAddTask = (payload: {
    title: string;
    points: number;
    category: TaskCategory;
    icon: string;
    assignedTo: string;
  }) => {
    soundEngine.playBlockPlace();
    const task: FamilyTask = {
      id: uid('t'),
      ...payload,
      completedCount: 0,
      lastCompletedBy: '',
      lastCompletedAtMs: 0,
      createdAtMs: Date.now(),
    };
    setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks], updatedAtMs: Date.now() }));
    notify(`✨ 已新增任務「${task.title}」(+${task.points}分)`);
  };

  const handleDeleteTask = (taskId: string) => {
    soundEngine.playUiClick();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      updatedAtMs: Date.now(),
    }));
  };

  const pushHistory = (blocks: SceneBlock[]) => {
    setHistoryBlocks((prev) => [...prev.slice(-14), blocks]);
  };

  const handlePlaceBlock = (pos: { x: number; y: number; z: number }) => {
    const meta = BLOCK_CATALOG.find((b) => b.type === selectedBlockType);
    if (!meta) return;
    if (meta.minLevel > state.unlockedLevel) {
      notify(`🔒 需要先達到第 ${meta.minLevel} 關才能使用「${meta.label}」`);
      return;
    }
    const newBlock: SceneBlock = {
      id: uid('blk'),
      blockType: selectedBlockType,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      rotY: 0,
      scale: 1,
      colorHex: selectedColor,
      label: meta.label,
      createdAtMs: Date.now(),
    };
    soundEngine.playBlockPlace();
    setState((prev) => {
      pushHistory(prev.sceneBlocks);
      return {
        ...prev,
        sceneBlocks: [...prev.sceneBlocks, newBlock],
        updatedAtMs: Date.now(),
      };
    });
    setSelectedBlockId(newBlock.id);
  };

  const handleUpdateSelectedBlock = (patch: Partial<SceneBlock>) => {
    if (!selectedBlockId) return;
    setState((prev) => ({
      ...prev,
      sceneBlocks: prev.sceneBlocks.map((b) => (b.id === selectedBlockId ? { ...b, ...patch } : b)),
      updatedAtMs: Date.now(),
    }));
  };

  const handleDuplicateSelectedBlock = () => {
    const src = state.sceneBlocks.find((b) => b.id === selectedBlockId);
    if (!src) return;
    soundEngine.playBlockPlace();
    const copy: SceneBlock = {
      ...src,
      id: uid('blk'),
      x: Number(Math.min(6, src.x + 1).toFixed(2)),
      z: Number(Math.min(6, src.z + 0.5).toFixed(2)),
      createdAtMs: Date.now(),
    };
    setState((prev) => {
      pushHistory(prev.sceneBlocks);
      return { ...prev, sceneBlocks: [...prev.sceneBlocks, copy], updatedAtMs: Date.now() };
    });
    setSelectedBlockId(copy.id);
  };

  const handleDeleteSelectedBlock = () => {
    if (!selectedBlockId) return;
    soundEngine.playUiClick();
    setState((prev) => {
      pushHistory(prev.sceneBlocks);
      return {
        ...prev,
        sceneBlocks: prev.sceneBlocks.filter((b) => b.id !== selectedBlockId),
        updatedAtMs: Date.now(),
      };
    });
    setSelectedBlockId(null);
  };

  const handleUndoBlocks = () => {
    if (historyBlocks.length === 0) return;
    soundEngine.playUiClick();
    const prevBlocks = historyBlocks[historyBlocks.length - 1];
    setHistoryBlocks((h) => h.slice(0, -1));
    setState((prev) => ({ ...prev, sceneBlocks: prevBlocks, updatedAtMs: Date.now() }));
  };

  const handleApplySync = (incoming: FamilyState, mode: 'merge' | 'replace') => {
    soundEngine.playLevelUpFanfare();
    setState((prev) => (mode === 'merge' ? mergeFamilyStates(prev, incoming) : { ...incoming, updatedAtMs: Date.now() }));
    setIncomingSync(null);
    if (window.location.hash.includes('sync=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    canvasRef.current?.triggerCharacterPose('all', 'groove', 3.2);
    notify(mode === 'merge' ? '🎉 已智慧合併家庭群組進度！' : '🎉 已載入家庭群組最新進度！');
  };

  const handleTapCharacter = (member: FamilyMember) => {
    soundEngine.playUiClick();
    setState((prev) => ({ ...prev, activeMemberId: member.id }));
  };

  const handlePreviewPose = (memberId: string) => {
    soundEngine.playTaskComplete();
    const best = getBestUnlockedPose(state.unlockedLevel);
    canvasRef.current?.triggerCharacterPose(memberId, best === 'grand_party' ? 'signature' : best, 3.0);
  };

  const handleTryLevelPose = (poseId: PoseId) => {
    soundEngine.playTaskComplete();
    canvasRef.current?.triggerCharacterPose(poseId === 'grand_party' || poseId === 'groove' ? 'all' : state.activeMemberId, poseId, 3.4);
  };

  const selectedBlock = state.sceneBlocks.find((b) => b.id === selectedBlockId) || null;

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'tasks', label: '任務積分', icon: <CheckSquare className="h-5 w-5" /> },
    { id: 'build', label: '3D 建模', icon: <Boxes className="h-5 w-5" /> },
    { id: 'levels', label: '關卡成效', icon: <Trophy className="h-5 w-5" /> },
    { id: 'blender', label: 'Blender', icon: <Box className="h-5 w-5" /> },
    { id: 'family', label: '家庭群', icon: <Users className="h-5 w-5" /> },
  ];

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#fdfaf3]">
      <TopBar
        familyName={state.name}
        totalPoints={state.totalPoints}
        unlockedLevel={state.unlockedLevel}
        themeMode={state.themeMode}
        bgmPlaying={bgmPlaying}
        trackId={trackId}
        onToggleBgm={handleToggleBgm}
        onSelectTrack={handleSelectTrack}
        onCycleTheme={handleCycleTheme}
        onOpenShare={() => {
          soundEngine.playUiClick();
          setTab('family');
        }}
      />

      {/* Main Split Workspace */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* 3D Viewport (Top 42vh on mobile, Left 58% on desktop) */}
        <section
          className={`relative shrink-0 transition-all duration-300 lg:h-full lg:w-[58%] ${
            canvasExpanded ? 'h-[78vh]' : 'h-[40vh] sm:h-[44vh]'
          }`}
        >
          <WorldCanvas
            ref={canvasRef}
            unlockedLevel={state.unlockedLevel}
            themeMode={state.themeMode}
            members={state.members}
            activeMemberId={state.activeMemberId}
            blocks={state.sceneBlocks}
            buildMode={buildMode}
            selectedBlockType={selectedBlockType}
            selectedColor={selectedColor}
            selectedBlockId={selectedBlockId}
            gridSnap={gridSnap}
            isExpanded={canvasExpanded}
            onToggleExpand={() => setCanvasExpanded((v) => !v)}
            onPlaceBlock={handlePlaceBlock}
            onSelectBlock={(id) => {
              setSelectedBlockId(id);
              if (id) setTab('build');
            }}
            onTapCharacter={handleTapCharacter}
          />
        </section>

        {/* Right / Bottom Interactive Panel */}
        <section className="flex min-h-0 flex-1 flex-col border-t border-amber-200/70 bg-[#fdfaf3] lg:border-l lg:border-t-0">
          {/* Desktop Top Tab Bar */}
          <nav className="hidden shrink-0 items-center gap-1 border-b border-amber-200/70 bg-white/80 px-3 py-2 lg:flex">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setTab(item.id);
                    if (item.id !== 'build') setBuildMode(false);
                  }}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-extrabold transition ${
                    active ? 'bg-teal-600 text-white shadow' : 'text-slate-600 hover:bg-amber-50'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Scrollable Panel Content */}
          <div className="soft-scroll flex-1 overflow-y-auto px-3 pt-3 sm:px-4">
            {/* Welcome Artwork Ribbon (Dismissible) */}
            {showWelcome && tab === 'tasks' && (
              <div className="relative mb-3 overflow-hidden rounded-2xl shadow-md">
                <img
                  src="./assets/hero_sky_island.webp"
                  alt="築夢島浮空島"
                  className="h-28 w-full object-cover sm:h-32"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-teal-950/82 via-teal-900/50 to-transparent" />
                <button
                  type="button"
                  onClick={() => setShowWelcome(false)}
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur"
                  title="收合歡迎卡片"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <div className="absolute inset-0 flex flex-col justify-center p-3.5 text-white">
                  <div className="text-[11px] font-bold text-amber-300">✨ 築夢島 · 家庭 3D 積分建模</div>
                  <div className="mt-0.5 text-sm font-black sm:text-base">生活打卡 +30 分，角色還會帥氣跳舞！</div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.startBgm(trackId);
                        setBgmPlaying(true);
                        canvasRef.current?.triggerCharacterPose('all', 'wave', 2.8);
                      }}
                      className="flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-black text-amber-950 shadow active:scale-95"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>開啟音樂＆打招呼</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {tab === 'tasks' && (
              <TasksPanel
                members={state.members}
                activeMemberId={state.activeMemberId}
                tasks={state.tasks}
                logs={state.logs}
                onSelectActiveMember={(id) => {
                  soundEngine.playUiClick();
                  setState((prev) => ({ ...prev, activeMemberId: id }));
                }}
                onCompleteTask={handleCompleteTask}
                onAddTask={handleAddTask}
                onDeleteTask={handleDeleteTask}
                onTriggerPose={handlePreviewPose}
              />
            )}

            {tab === 'build' && (
              <BuilderPanel
                unlockedLevel={state.unlockedLevel}
                buildMode={buildMode}
                selectedBlockType={selectedBlockType}
                selectedColor={selectedColor}
                selectedBlock={selectedBlock}
                gridSnap={gridSnap}
                canUndo={historyBlocks.length > 0}
                onSetBuildMode={setBuildMode}
                onSelectBlockType={setSelectedBlockType}
                onSelectColor={setSelectedColor}
                onToggleGridSnap={() => setGridSnap((v) => !v)}
                onUpdateSelectedBlock={handleUpdateSelectedBlock}
                onDuplicateSelectedBlock={handleDuplicateSelectedBlock}
                onDeleteSelectedBlock={handleDeleteSelectedBlock}
                onUndo={handleUndoBlocks}
              />
            )}

            {tab === 'levels' && (
              <LevelsPanel
                totalPoints={state.totalPoints}
                completedCount={state.completedCount}
                unlockedLevel={state.unlockedLevel}
                customRewards={state.customRewards}
                tasks={state.tasks}
                onUpdateReward={(level, text) =>
                  setState((prev) => ({
                    ...prev,
                    customRewards: { ...prev.customRewards, [level]: text },
                    updatedAtMs: Date.now(),
                  }))
                }
                onTryPose={handleTryLevelPose}
              />
            )}

            {tab === 'blender' && (
              <BlenderPanel
                state={state}
                onExportGLB={() =>
                  canvasRef.current
                    ? canvasRef.current.exportGLB(`dream_island_L${state.unlockedLevel}.glb`)
                    : Promise.reject(new Error('not ready'))
                }
                onImportGLB={(file) =>
                  canvasRef.current
                    ? canvasRef.current.importGLBFile(file)
                    : Promise.reject(new Error('not ready'))
                }
                onClearImportedGLB={() => canvasRef.current?.clearImportedModels()}
                onImportJSONBlocks={(blocks) => {
                  setState((prev) => {
                    pushHistory(prev.sceneBlocks);
                    return { ...prev, sceneBlocks: blocks, updatedAtMs: Date.now() };
                  });
                }}
                onNotify={notify}
              />
            )}

            {tab === 'family' && (
              <FamilyPanel
                state={state}
                onUpdateFamilyName={(name) =>
                  setState((prev) => ({ ...prev, name, updatedAtMs: Date.now() }))
                }
                onAddMember={(m) => {
                  soundEngine.playBlockPlace();
                  const newM: FamilyMember = { ...m, id: uid('m'), points: 0, tasksDone: 0 };
                  setState((prev) => ({
                    ...prev,
                    members: [...prev.members, newM],
                    activeMemberId: newM.id,
                    updatedAtMs: Date.now(),
                  }));
                  notify(`🎉 歡迎新角色「${newM.avatarEmoji}${newM.nickname}」登上築夢島！`);
                }}
                onUpdateMember={(id, patch) => {
                  setState((prev) => ({
                    ...prev,
                    members: prev.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
                    updatedAtMs: Date.now(),
                  }));
                }}
                onSelectActiveMember={(id) => {
                  soundEngine.playUiClick();
                  setState((prev) => ({ ...prev, activeMemberId: id }));
                }}
                onApplySyncState={handleApplySync}
                onPreviewCharacterPose={handlePreviewPose}
                onResetAll={() => {
                  if (window.confirm('確定要將築夢島重置回初始狀態嗎？')) {
                    setState(createDefaultFamilyState());
                    setSelectedBlockId(null);
                    setHistoryBlocks([]);
                    notify('已重置為初始島嶼狀態');
                  }
                }}
                onNotify={notify}
              />
            )}
          </div>

          {/* Mobile Sticky Bottom Tab Bar */}
          <nav className="pb-safe grid shrink-0 grid-cols-5 border-t border-amber-200/80 bg-white/95 pt-1 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur-md lg:hidden">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setTab(item.id);
                    if (item.id !== 'build') setBuildMode(false);
                    setCanvasExpanded(false);
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-extrabold transition active:scale-95 ${
                    active ? 'text-teal-700' : 'text-slate-400'
                  }`}
                >
                  <span className={active ? 'scale-110 transition-transform' : ''}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </section>
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-50 w-[90%] max-w-sm -translate-x-1/2 animate-slide-up rounded-2xl bg-slate-900/92 px-4 py-2.5 text-center text-xs font-bold text-white shadow-xl backdrop-blur">
          {toast}
        </div>
      )}

      {/* Level Up Celebration Modal */}
      {levelUpLv !== null && (
        <LevelUpModal
          level={levelUpLv}
          rewardText={state.customRewards[levelUpLv] ?? LEVELS[levelUpLv - 1]?.defaultReward ?? ''}
          onClose={() => setLevelUpLv(null)}
          onWatchDance={() => {
            const meta = LEVELS.find((l) => l.level === levelUpLv);
            canvasRef.current?.triggerCharacterPose('all', meta?.unlockedPoseId ?? 'grand_party', 4.2);
          }}
        />
      )}

      {/* Incoming LINE Group Sync Modal */}
      {incomingSync && (
        <SyncIncomingModal
          incoming={incomingSync}
          onMerge={() => handleApplySync(incomingSync, 'merge')}
          onReplace={() => handleApplySync(incomingSync, 'replace')}
          onDismiss={() => {
            setIncomingSync(null);
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }}
        />
      )}
    </div>
  );
}
