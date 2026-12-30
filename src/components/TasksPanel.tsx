import { useState } from 'react';
import { Plus, CheckCircle2, Trash2, Sparkles, Trophy, Clock } from 'lucide-react';
import {
  ARCHETYPE_META,
  CATEGORY_META,
  TASK_EMOJIS,
  type ActivityLog,
  type FamilyMember,
  type FamilyTask,
  type TaskCategory,
} from '../types/game';

interface TasksPanelProps {
  members: FamilyMember[];
  activeMemberId: string;
  tasks: FamilyTask[];
  logs: ActivityLog[];
  onSelectActiveMember: (id: string) => void;
  onCompleteTask: (task: FamilyTask) => void;
  onAddTask: (payload: {
    title: string;
    points: number;
    category: TaskCategory;
    icon: string;
    assignedTo: string;
  }) => void;
  onDeleteTask: (taskId: string) => void;
  onTriggerPose: (memberId: string) => void;
}

const QUICK_POINTS = [10, 20, 30, 50, 100];

export function TasksPanel({
  members,
  activeMemberId,
  tasks,
  logs,
  onSelectActiveMember,
  onCompleteTask,
  onAddTask,
  onDeleteTask,
  onTriggerPose,
}: TasksPanelProps) {
  const [filter, setFilter] = useState<TaskCategory | 'all'>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [points, setPoints] = useState(30);
  const [category, setCategory] = useState<TaskCategory>('chores');
  const [icon, setIcon] = useState('⭐');
  const [assignedTo, setAssignedTo] = useState('全員');

  const activeMember = members.find((m) => m.id === activeMemberId) || members[0];
  const activeRole = ARCHETYPE_META[activeMember.archetype];

  const filteredTasks = filter === 'all' ? tasks : tasks.filter((t) => t.category === filter);
  const sortedLeaderboard = [...members].sort((a, b) => b.points - a.points);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    onAddTask({
      title: clean.slice(0, 40),
      points: Math.max(5, Math.min(500, Math.round(points) || 30)),
      category,
      icon,
      assignedTo,
    });
    setTitle('');
    setPoints(30);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Active Character Switcher + One-Tap Cool Pose */}
      <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-white p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-slate-700">目前打卡角色</div>
          <button
            type="button"
            onClick={() => onTriggerPose(activeMember.id)}
            className="flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm active:scale-95"
          >
            <Sparkles className="h-3 w-3" />
            <span>擺出招牌 Pose</span>
          </button>
        </div>

        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {members.map((m) => {
            const role = ARCHETYPE_META[m.archetype];
            const isActive = m.id === activeMemberId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectActiveMember(m.id)}
                className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 transition active:scale-95 ${
                  isActive
                    ? 'border-amber-400 bg-white shadow-md ring-2 ring-amber-200'
                    : 'border-slate-200/80 bg-white/70 hover:bg-white'
                }`}
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-white shadow-sm"
                  style={{ backgroundColor: m.avatarColor }}
                >
                  {m.avatarEmoji}
                </span>
                <div className="text-left">
                  <div className="flex items-center gap-1 text-xs font-extrabold text-slate-800">
                    <span>{m.nickname}</span>
                    <span className="text-[10px] font-bold text-teal-700">{m.points}分</span>
                  </div>
                  <div className="text-[10px] font-semibold text-slate-500">{role.name}</div>
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 text-[11px] font-medium text-amber-800/90">
          {activeMember.avatarEmoji} <span className="font-bold">{activeRole.badge}</span>：{activeRole.trait}
        </div>
      </div>

      {/* Add Family Task Button / Expandable Form */}
      {!showAddForm ? (
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/70 px-4 text-sm font-extrabold text-teal-800 transition hover:bg-teal-50 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          <span>新增家庭生活任務與自訂積分</span>
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="animate-slide-up space-y-3 rounded-2xl border border-teal-200 bg-white p-3.5 shadow-md"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-teal-800">＋ 新增家庭任務</h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
            >
              取消
            </button>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：睡前把玩具收整齊、主動倒垃圾…"
            maxLength={40}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100"
            required
          />

          {/* Quick points chips + custom input */}
          <div>
            <div className="mb-1 text-[11px] font-bold text-slate-600">完成可得積分</div>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_POINTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPoints(p)}
                  className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition active:scale-95 ${
                    points === p ? 'bg-amber-500 text-white shadow' : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  +{p} 分
                </button>
              ))}
              <input
                type="number"
                min={5}
                max={500}
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                className="w-20 rounded-full border border-slate-200 px-2.5 py-1 text-center text-xs font-bold outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Category + Assignee */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">分類</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold outline-none focus:border-teal-500"
              >
                {Object.entries(CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.emoji} {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">負責對象</label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold outline-none focus:border-teal-500"
              >
                <option value="全員">👨‍👩‍👧‍👦 全員皆可</option>
                {members.map((m) => (
                  <option key={m.id} value={m.nickname}>
                    {m.avatarEmoji} {m.nickname}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Emoji Picker */}
          <div className="flex flex-wrap gap-1.5">
            {TASK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setIcon(em)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-base transition active:scale-95 ${
                  icon === em ? 'bg-teal-100 ring-2 ring-teal-500' : 'bg-slate-50 hover:bg-slate-100'
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-gradient-to-r from-teal-600 to-emerald-500 text-sm font-extrabold text-white shadow-md active:scale-[0.98]"
          >
            確認加入任務清單
          </button>
        </form>
      )}

      {/* Category Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
            filter === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          全部 ({tasks.length})
        </button>
        {(Object.keys(CATEGORY_META) as TaskCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              filter === cat ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {CATEGORY_META[cat].emoji} {CATEGORY_META[cat].label}
          </button>
        ))}
      </div>

      {/* Task Cards */}
      <div className="space-y-2.5">
        {filteredTasks.map((task) => {
          const cat = CATEGORY_META[task.category];
          return (
            <div
              key={task.id}
              className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm transition hover:border-amber-200 hover:shadow"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-2xl">
                {task.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-extrabold text-slate-800">{task.title}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${cat.badgeClass}`}>
                    {cat.label}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">對象：{task.assignedTo}</span>
                  {task.completedCount > 0 && (
                    <span className="text-[10px] font-bold text-emerald-600">已完成 {task.completedCount} 次</span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <button
                  type="button"
                  onClick={() => onCompleteTask(task)}
                  className="flex min-h-[44px] items-center gap-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 text-xs font-black text-white shadow-md transition hover:brightness-105 active:scale-95"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>+{task.points}分</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  className="flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-400 hover:bg-rose-50 hover:text-rose-500"
                  title="刪除任務"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>刪除</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Leaderboard */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
        <div className="mb-2.5 flex items-center gap-1.5 text-sm font-black text-slate-800">
          <Trophy className="h-4 w-4 text-amber-500" />
          <span>家庭英雄排行榜</span>
        </div>
        <div className="space-y-2">
          {sortedLeaderboard.map((m, idx) => {
            const role = ARCHETYPE_META[m.archetype];
            return (
              <div key={m.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 text-center text-sm font-black text-amber-600">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`}
                  </span>
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-base text-white"
                    style={{ backgroundColor: m.avatarColor }}
                  >
                    {m.avatarEmoji}
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-slate-800">{m.nickname}</div>
                    <div className="text-[10px] font-semibold text-slate-500">
                      {role.name} · 完成 {m.tasksDone} 項
                    </div>
                  </div>
                </div>
                <span className="text-sm font-black text-teal-700">{m.points} 分</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Logs */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
        <div className="mb-2 flex items-center gap-1.5 text-sm font-black text-slate-800">
          <Clock className="h-4 w-4 text-teal-600" />
          <span>最新打卡動態</span>
        </div>
        <div className="space-y-2">
          {logs.slice(0, 8).map((l) => (
            <div key={l.id} className="flex items-start gap-2 rounded-xl bg-slate-50/80 px-2.5 py-2 text-xs">
              <span className="text-base">{l.actorEmoji}</span>
              <div className="min-w-0 flex-1">
                <span className="font-extrabold text-slate-800">{l.actorNickname}</span>{' '}
                <span className="text-slate-600">{l.taskTitle}</span>
              </div>
              {l.pointsDelta > 0 && (
                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                  +{l.pointsDelta}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
