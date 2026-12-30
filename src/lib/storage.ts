import LZString from 'lz-string';
import {
  ARCHETYPE_LIST,
  computeLevel,
  createDefaultFamilyState,
  LEVELS,
  type ActivityLog,
  type CharacterArchetype,
  type FamilyMember,
  type FamilyState,
  type FamilyTask,
  type SceneBlock,
} from '../types/game';

const STORAGE_KEY = 'dream_island_3d_v1';

function ensureArchetype(raw: unknown, idx: number): CharacterArchetype {
  if (typeof raw === 'string' && ARCHETYPE_LIST.includes(raw as CharacterArchetype)) {
    return raw as CharacterArchetype;
  }
  return ARCHETYPE_LIST[idx % ARCHETYPE_LIST.length];
}

export function loadFamilyState(): FamilyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultFamilyState();
    const parsed = JSON.parse(raw) as Partial<FamilyState>;
    return normalizeFamilyState(parsed);
  } catch {
    return createDefaultFamilyState();
  }
}

export function saveFamilyState(state: FamilyState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function normalizeFamilyState(raw: Partial<FamilyState>): FamilyState {
  const fallback = createDefaultFamilyState();
  const rawMembers =
    Array.isArray(raw.members) && raw.members.length > 0 ? raw.members : fallback.members;
  const members: FamilyMember[] = rawMembers.map((m, idx) => ({
    id: typeof m.id === 'string' && m.id ? m.id : `m_${idx}`,
    nickname: typeof m.nickname === 'string' && m.nickname.trim() ? m.nickname.trim().slice(0, 16) : `家人${idx + 1}`,
    avatarEmoji: typeof m.avatarEmoji === 'string' && m.avatarEmoji ? m.avatarEmoji : '🦸',
    avatarColor:
      typeof m.avatarColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(m.avatarColor)
        ? m.avatarColor
        : '#0ea5e9',
    archetype: ensureArchetype(m.archetype, idx),
    points: typeof m.points === 'number' && Number.isFinite(m.points) ? Math.max(0, Math.round(m.points)) : 0,
    tasksDone: typeof m.tasksDone === 'number' && Number.isFinite(m.tasksDone) ? Math.max(0, Math.round(m.tasksDone)) : 0,
  }));

  const tasks = Array.isArray(raw.tasks) ? raw.tasks : fallback.tasks;
  const logs = Array.isArray(raw.logs) ? raw.logs.slice(0, 40) : fallback.logs;
  const sceneBlocks = Array.isArray(raw.sceneBlocks) ? raw.sceneBlocks : fallback.sceneBlocks;
  const totalPoints =
    typeof raw.totalPoints === 'number' && Number.isFinite(raw.totalPoints)
      ? Math.max(0, Math.round(raw.totalPoints))
      : 0;
  const completedCount =
    typeof raw.completedCount === 'number' && Number.isFinite(raw.completedCount)
      ? Math.max(0, Math.round(raw.completedCount))
      : 0;
  const unlockedLevel = computeLevel(totalPoints);
  const activeMemberId = members.some((m) => m.id === raw.activeMemberId)
    ? (raw.activeMemberId as string)
    : members[0].id;
  const themeMode =
    raw.themeMode === 'sunset' || raw.themeMode === 'night' || raw.themeMode === 'morning'
      ? raw.themeMode
      : 'morning';

  return {
    version: 1,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 32) : fallback.name,
    totalPoints,
    completedCount,
    unlockedLevel,
    themeMode,
    activeMemberId,
    customRewards: { ...fallback.customRewards, ...(raw.customRewards || {}) },
    members,
    tasks,
    logs,
    sceneBlocks,
    updatedAtMs: typeof raw.updatedAtMs === 'number' ? raw.updatedAtMs : Date.now(),
  };
}

export function encodeStateToSyncCode(state: FamilyState): string {
  const compact: FamilyState = {
    ...state,
    logs: state.logs.slice(0, 16),
    sceneBlocks: state.sceneBlocks.slice(0, 80),
  };
  return LZString.compressToEncodedURIComponent(JSON.stringify(compact));
}

export function encodeStateToSyncUrl(state: FamilyState): string {
  const code = encodeStateToSyncCode(state);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#sync=${code}`;
}

export function buildLineShareMessage(state: FamilyState): string {
  const levelMeta = LEVELS.find((l) => l.level === state.unlockedLevel) || LEVELS[0];
  const latestLog = state.logs[0];
  const syncUrl = encodeStateToSyncUrl(state);
  const latestLine =
    latestLog && latestLog.actionType === 'task_complete'
      ? `\n🎯 最新打卡：${latestLog.actorEmoji}${latestLog.actorNickname} 完成「${latestLog.taskTitle}」+${latestLog.pointsDelta}分！`
      : '';

  return (
    `🏝️ 【${state.name} · 築夢島 3D】最新進度！\n` +
    `⭐ 總積分：${state.totalPoints} 分｜第 ${state.unlockedLevel} 關「${levelMeta.title}」\n` +
    `💃 已解鎖動作：${levelMeta.unlockedPoseLabel}${latestLine}\n\n` +
    `👇 在手機點擊打開，一起打卡、看角色帥氣跳舞：\n${syncUrl}`
  );
}

export function buildLineShareUrl(state: FamilyState): string {
  return `https://line.me/R/share?text=${encodeURIComponent(buildLineShareMessage(state))}`;
}

export function decodeSyncPayload(input: string): FamilyState | null {
  try {
    let token = input.trim();
    if (!token) return null;
    if (token.includes('#sync=')) {
      token = token.split('#sync=')[1].split('&')[0];
    } else if (token.startsWith('sync=')) {
      token = token.slice(5);
    }
    const jsonStr = LZString.decompressFromEncodedURIComponent(token);
    if (!jsonStr) return null;
    const parsed = JSON.parse(jsonStr) as Partial<FamilyState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tasks)) return null;
    return normalizeFamilyState(parsed);
  } catch {
    return null;
  }
}

export function mergeFamilyStates(local: FamilyState, incoming: FamilyState): FamilyState {
  const memberMap = new Map<string, FamilyMember>();
  for (const m of local.members) memberMap.set(m.id, { ...m });
  for (const m of incoming.members) {
    const existing = memberMap.get(m.id);
    if (!existing) {
      memberMap.set(m.id, { ...m });
    } else {
      const preferIncoming = incoming.updatedAtMs >= local.updatedAtMs;
      memberMap.set(m.id, {
        ...existing,
        nickname: preferIncoming ? m.nickname : existing.nickname,
        avatarEmoji: preferIncoming ? m.avatarEmoji : existing.avatarEmoji,
        avatarColor: preferIncoming ? m.avatarColor : existing.avatarColor,
        archetype: preferIncoming ? m.archetype : existing.archetype,
        points: Math.max(existing.points, m.points),
        tasksDone: Math.max(existing.tasksDone, m.tasksDone),
      });
    }
  }
  const members = Array.from(memberMap.values());

  const taskMap = new Map<string, FamilyTask>();
  for (const t of local.tasks) taskMap.set(t.id, { ...t });
  for (const t of incoming.tasks) {
    const existing = taskMap.get(t.id);
    if (!existing) {
      taskMap.set(t.id, { ...t });
    } else {
      const useIncoming = t.lastCompletedAtMs >= existing.lastCompletedAtMs;
      taskMap.set(t.id, {
        ...existing,
        completedCount: Math.max(existing.completedCount, t.completedCount),
        lastCompletedBy: useIncoming ? t.lastCompletedBy : existing.lastCompletedBy,
        lastCompletedAtMs: Math.max(existing.lastCompletedAtMs, t.lastCompletedAtMs),
      });
    }
  }
  const tasks = Array.from(taskMap.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);

  const logMap = new Map<string, ActivityLog>();
  for (const l of [...local.logs, ...incoming.logs]) logMap.set(l.id, l);
  const logs = Array.from(logMap.values())
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 40);

  const blockMap = new Map<string, SceneBlock>();
  for (const b of local.sceneBlocks) blockMap.set(b.id, { ...b });
  for (const b of incoming.sceneBlocks) blockMap.set(b.id, { ...b });
  const sceneBlocks = Array.from(blockMap.values());

  const totalPoints = Math.max(
    local.totalPoints,
    incoming.totalPoints,
    members.reduce((sum, m) => sum + m.points, 0)
  );
  const completedCount = Math.max(
    local.completedCount,
    incoming.completedCount,
    members.reduce((sum, m) => sum + m.tasksDone, 0)
  );

  return {
    version: 1,
    name: incoming.updatedAtMs >= local.updatedAtMs ? incoming.name : local.name,
    totalPoints,
    completedCount,
    unlockedLevel: computeLevel(totalPoints),
    themeMode: incoming.updatedAtMs >= local.updatedAtMs ? incoming.themeMode : local.themeMode,
    activeMemberId: local.activeMemberId,
    customRewards: { ...local.customRewards, ...incoming.customRewards },
    members,
    tasks,
    logs,
    sceneBlocks,
    updatedAtMs: Date.now(),
  };
}
