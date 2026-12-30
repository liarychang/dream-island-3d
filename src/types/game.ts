export type ThemeMode = 'morning' | 'sunset' | 'night';

export type TaskCategory = 'chores' | 'study' | 'health' | 'kindness' | 'creative';

export type CharacterArchetype = 'hero' | 'mage' | 'dancer' | 'astro' | 'rockstar' | 'fairy';

export type PoseId =
  | 'idle'
  | 'wave'
  | 'signature'
  | 'groove'
  | 'backflip'
  | 'levitate'
  | 'grand_party';

export type BlockType =
  | 'cube'
  | 'roof'
  | 'tower'
  | 'arch'
  | 'lantern'
  | 'pine'
  | 'sakura'
  | 'flowers'
  | 'fountain'
  | 'cottage'
  | 'windmill'
  | 'balloon'
  | 'crystal'
  | 'spire';

export type MusicTrackId = 'quest' | 'sunny' | 'starlight';

export interface FamilyMember {
  id: string;
  nickname: string;
  avatarEmoji: string;
  avatarColor: string;
  archetype: CharacterArchetype;
  points: number;
  tasksDone: number;
}

export interface FamilyTask {
  id: string;
  title: string;
  category: TaskCategory;
  points: number;
  icon: string;
  assignedTo: string;
  completedCount: number;
  lastCompletedBy: string;
  lastCompletedAtMs: number;
  createdAtMs: number;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorNickname: string;
  actorEmoji: string;
  actionType: 'task_complete' | 'level_up' | 'member_add' | 'block_place' | 'sync';
  taskTitle: string;
  pointsDelta: number;
  newTotalPoints: number;
  newLevel: number;
  leveledUp: boolean;
  createdAtMs: number;
}

export interface SceneBlock {
  id: string;
  blockType: BlockType;
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  colorHex: string;
  label: string;
  createdAtMs: number;
}

export interface FamilyState {
  version: number;
  name: string;
  totalPoints: number;
  completedCount: number;
  unlockedLevel: number;
  themeMode: ThemeMode;
  activeMemberId: string;
  customRewards: Record<number, string>;
  members: FamilyMember[];
  tasks: FamilyTask[];
  logs: ActivityLog[];
  sceneBlocks: SceneBlock[];
  updatedAtMs: number;
}

export interface LevelMeta {
  level: number;
  title: string;
  subtitle: string;
  minPoints: number;
  nextPoints: number | null;
  image: string;
  landmarkName: string;
  unlockedPoseId: Exclude<PoseId, 'idle'>;
  unlockedPoseLabel: string;
  outcomeTitle: string;
  outcomeDescription: string;
  defaultReward: string;
  accentColor: string;
}

export interface BlockMeta {
  type: BlockType;
  label: string;
  emoji: string;
  minLevel: number;
  defaultColor: string;
  heightOffset: number;
}

export interface ArchetypeMeta {
  id: CharacterArchetype;
  name: string;
  emoji: string;
  badge: string;
  trait: string;
  signatureMove: string;
  catchphrase: string;
  accentHex: string;
  gearDesc: string;
}

export const ARCHETYPE_LIST: CharacterArchetype[] = [
  'hero',
  'mage',
  'dancer',
  'astro',
  'rockstar',
  'fairy',
];

export const ARCHETYPE_META: Record<CharacterArchetype, ArchetypeMeta> = {
  hero: {
    id: 'hero',
    name: '英雄隊長',
    emoji: '🦸',
    badge: '團隊守護者',
    trait: '勇敢又靠得住，總是第一個挺身幫忙！',
    signatureMove: '英雄單膝落地＋光盾爆發',
    catchphrase: '任務交給我，今天也滿分守護家園！',
    accentHex: '#ef4444',
    gearDesc: '披風＋能量光盾',
  },
  mage: {
    id: 'mage',
    name: '星光法師',
    emoji: '🧙‍♀️',
    badge: '魔法指引者',
    trait: '溫柔又有智慧，用好習慣施展幸福魔法！',
    signatureMove: '懸浮旋轉施法＋星光雨',
    catchphrase: '閃亮星光降臨，把日常變成魔法！',
    accentHex: '#8b5cf6',
    gearDesc: '法師帽＋星光魔杖',
  },
  dancer: {
    id: 'dancer',
    name: '街舞小天才',
    emoji: '🎧',
    badge: '活力節奏王',
    trait: '元氣滿滿超有節奏感，最愛帶動全家歡呼！',
    signatureMove: '街舞波浪＋360° 跳躍比耶',
    catchphrase: 'Yoyo！音樂催下去，這波 +30 分超帥！',
    accentHex: '#06b6d4',
    gearDesc: '霓虹耳機＋鴨舌帽',
  },
  astro: {
    id: 'astro',
    name: '太空探險家',
    emoji: '🚀',
    badge: '夢想開拓者',
    trait: '好奇心爆棚，最愛探索新任務與星際夢想！',
    signatureMove: '噴射背包懸浮旋轉＋酷帥敬禮',
    catchphrase: '推進器點火！朝下一座天空之城出發！',
    accentHex: '#3b82f6',
    gearDesc: '太空頭盔＋噴射背包',
  },
  rockstar: {
    id: 'rockstar',
    name: '搖滾吉他手',
    emoji: '🎸',
    badge: '歡樂氣氛王',
    trait: '帥氣爆表的樂天派，打卡完立刻來段 Solo！',
    signatureMove: '帥氣搖滾獨奏＋甩頭熱舞',
    catchphrase: '耶！為今天的自己彈一首勝利之歌！',
    accentHex: '#f97316',
    gearDesc: '酷帥墨鏡＋電吉他',
  },
  fairy: {
    id: 'fairy',
    name: '精靈建築師',
    emoji: '🧚',
    badge: '3D 造夢師',
    trait: '想像力豐富，擅長打造最夢幻的 3D 浮空島！',
    signatureMove: '振翅空中迴旋舞＋花瓣光環',
    catchphrase: '揮揮翅膀，把我們的小夢想蓋進島上！',
    accentHex: '#ec4899',
    gearDesc: '蝴蝶光翼＋花朵頭冠',
  },
};

export interface PoseUnlockMeta {
  id: Exclude<PoseId, 'idle'>;
  minLevel: number;
  label: string;
  emoji: string;
  desc: string;
}

export const POSE_UNLOCKS: PoseUnlockMeta[] = [
  { id: 'wave', minLevel: 1, label: '帥氣打招呼', emoji: '👋', desc: '活力揮手＋彈跳亮相' },
  { id: 'signature', minLevel: 2, label: '專屬招牌動作', emoji: '⚡', desc: '每位角色擺出獨有超帥 Pose' },
  { id: 'groove', minLevel: 3, label: '歡樂波浪熱舞', emoji: '💃', desc: '雙手律動＋左右搖擺尬舞' },
  { id: 'backflip', minLevel: 4, label: '360° 炫酷空翻', emoji: '🤸', desc: '帥氣騰空翻轉一圈完美落地' },
  { id: 'levitate', minLevel: 5, label: '星光懸浮大秀', emoji: '✨', desc: '飄浮空中旋轉散發金色能量' },
  { id: 'grand_party', minLevel: 6, label: '傳說慶典合舞', emoji: '👑', desc: '跳躍＋旋轉＋全員超級熱舞' },
];

export const CATEGORY_META: Record<
  TaskCategory,
  { label: string; emoji: string; badgeClass: string; barColor: string }
> = {
  chores: {
    label: '家務整理',
    emoji: '🧹',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    barColor: '#10b981',
  },
  study: {
    label: '專注學習',
    emoji: '📚',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    barColor: '#0ea5e9',
  },
  health: {
    label: '健康運動',
    emoji: '🏃',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
    barColor: '#f97316',
  },
  kindness: {
    label: '溫暖互助',
    emoji: '💛',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    barColor: '#f43f5e',
  },
  creative: {
    label: '創意建模',
    emoji: '🎨',
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-200',
    barColor: '#8b5cf6',
  },
};

export const LEVEL_THRESHOLDS = [0, 100, 250, 450, 750, 1200];

export function computeLevel(totalPoints: number): number {
  let lvl = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (totalPoints >= LEVEL_THRESHOLDS[i]) {
      lvl = i + 1;
    }
  }
  return Math.min(6, Math.max(1, lvl));
}

export function getBestUnlockedPose(unlockedLevel: number): Exclude<PoseId, 'idle'> {
  if (unlockedLevel >= 6) return 'grand_party';
  if (unlockedLevel >= 5) return 'levitate';
  if (unlockedLevel >= 4) return 'backflip';
  if (unlockedLevel >= 3) return 'groove';
  if (unlockedLevel >= 2) return 'signature';
  return 'wave';
}

export const LEVELS: LevelMeta[] = [
  {
    level: 1,
    title: '啟程綠洲',
    subtitle: '溫暖的起點，種下第一顆好習慣種子',
    minPoints: 0,
    nextPoints: 100,
    image: './assets/hero_sky_island.webp',
    landmarkName: '暖光營地與松林',
    unlockedPoseId: 'wave',
    unlockedPoseLabel: '👋 帥氣打招呼',
    outcomeTitle: '建立家庭打卡儀式感',
    outcomeDescription: '開啟每日正向激勵第一步，讓生活裡的每個小努力都被看見與喝采！',
    defaultReward: '全家一起擁抱拍張大合照 📸',
    accentColor: '#10b981',
  },
  {
    level: 2,
    title: '陽光小屋',
    subtitle: '紅瓦溫馨小屋落成，家的溫度更濃了',
    minPoints: 100,
    nextPoints: 250,
    image: './assets/level_cottage_garden.webp',
    landmarkName: '紅瓦雙層小屋與小橋',
    unlockedPoseId: 'signature',
    unlockedPoseLabel: '⚡ 專屬招牌超帥 Pose',
    outcomeTitle: '生活習慣初見成效',
    outcomeDescription: '家庭分工更默契，整理環境與日常作息變得輕鬆有趣，溫馨家園初具雛形！',
    defaultReward: '全家電影之夜＋爆米花 🎬',
    accentColor: '#f97316',
  },
  {
    level: 3,
    title: '風車花園',
    subtitle: '旋轉風車與櫻花綻放，島嶼充滿活力',
    minPoints: 250,
    nextPoints: 450,
    image: './assets/level_cottage_garden.webp',
    landmarkName: '旋轉木風車與櫻花林',
    unlockedPoseId: 'groove',
    unlockedPoseLabel: '💃 歡樂波浪熱舞',
    outcomeTitle: '正向習慣穩定養成',
    outcomeDescription: '連續堅持打卡，家務與學習效率大幅提升，全家一起感受穩穩的成就感！',
    defaultReward: '週末野餐或甜點午茶日 🍰',
    accentColor: '#ec4899',
  },
  {
    level: 4,
    title: '星光工坊',
    subtitle: '創意熱氣球升空，解鎖更多 3D 魔法',
    minPoints: 450,
    nextPoints: 750,
    image: './assets/level_star_observatory.webp',
    landmarkName: '創意工坊與漂浮熱氣球',
    unlockedPoseId: 'backflip',
    unlockedPoseLabel: '🤸 炫酷 360° 空翻特技',
    outcomeTitle: '家庭協作力大躍升',
    outcomeDescription: '學會彼此鼓勵與配合，還能把全家一起搭建的創意作品匯出到 Blender 加工！',
    defaultReward: '一起實現一個小願望 🎁',
    accentColor: '#8b5cf6',
  },
  {
    level: 5,
    title: '雲端天文台',
    subtitle: '金色圓頂與星環轉動，夢想視野無限寬廣',
    minPoints: 750,
    nextPoints: 1200,
    image: './assets/level_star_observatory.webp',
    landmarkName: '金頂星光天文台與水晶陣',
    unlockedPoseId: 'levitate',
    unlockedPoseLabel: '✨ 星光懸浮大秀',
    outcomeTitle: '自律成為自然日常',
    outcomeDescription: '不需要催促也能主動完成目標，全家目標達成率邁上新台階，共享成長驕傲！',
    defaultReward: '週末主題樂園或森林郊遊 🎡',
    accentColor: '#0ea5e9',
  },
  {
    level: 6,
    title: '榮耀天空之城',
    subtitle: '煙火綻放、金環閃耀的傳說家庭浮空城',
    minPoints: 1200,
    nextPoints: null,
    image: './assets/level_sky_castle.webp',
    landmarkName: '浮空城堡尖塔與慶典煙火',
    unlockedPoseId: 'grand_party',
    unlockedPoseLabel: '👑 全員傳說慶典合舞',
    outcomeTitle: '家庭默契滿分大圓滿',
    outcomeDescription: '已養成卓越的生活習慣！可一鍵匯出完整天空之城至 Blender 永久珍藏或 3D 列印！',
    defaultReward: '全家慶功大餐或特別小旅行 ✈️',
    accentColor: '#eab308',
  },
];

export const BLOCK_CATALOG: BlockMeta[] = [
  { type: 'cube', label: '積木方塊', emoji: '🧱', minLevel: 1, defaultColor: '#f5e6ca', heightOffset: 0.5 },
  { type: 'roof', label: '斜屋頂', emoji: '🏠', minLevel: 1, defaultColor: '#e06d53', heightOffset: 0.45 },
  { type: 'pine', label: '小松樹', emoji: '🌲', minLevel: 1, defaultColor: '#2d8a68', heightOffset: 0 },
  { type: 'flowers', label: '繽紛花叢', emoji: '🌸', minLevel: 1, defaultColor: '#f472b6', heightOffset: 0 },
  { type: 'lantern', label: '暖光燈柱', emoji: '🏮', minLevel: 1, defaultColor: '#f59e0b', heightOffset: 0 },
  { type: 'arch', label: '花園拱門', emoji: '⛩️', minLevel: 2, defaultColor: '#f5e6ca', heightOffset: 0 },
  { type: 'sakura', label: '櫻花樹', emoji: '🌺', minLevel: 2, defaultColor: '#f9a8d4', heightOffset: 0 },
  { type: 'cottage', label: '迷你小屋', emoji: '🏡', minLevel: 2, defaultColor: '#e06d53', heightOffset: 0 },
  { type: 'fountain', label: '噴泉水池', emoji: '⛲', minLevel: 3, defaultColor: '#38bdf8', heightOffset: 0 },
  { type: 'windmill', label: '旋轉風車', emoji: '🌀', minLevel: 3, defaultColor: '#d97706', heightOffset: 0 },
  { type: 'tower', label: '圓頂高塔', emoji: '🗼', minLevel: 4, defaultColor: '#6366f1', heightOffset: 0 },
  { type: 'balloon', label: '熱氣球', emoji: '🎈', minLevel: 4, defaultColor: '#fb7185', heightOffset: 2.2 },
  { type: 'crystal', label: '發光水晶', emoji: '💎', minLevel: 5, defaultColor: '#22d3ee', heightOffset: 0 },
  { type: 'spire', label: '城堡尖塔', emoji: '🏰', minLevel: 6, defaultColor: '#2563eb', heightOffset: 0 },
];

export const COLOR_PALETTE = [
  { hex: '#f5e6ca', name: '奶油白' },
  { hex: '#e06d53', name: '陶土紅' },
  { hex: '#f59e0b', name: '暖琥珀' },
  { hex: '#2d8a68', name: '森林綠' },
  { hex: '#38bdf8', name: '晴空藍' },
  { hex: '#2563eb', name: '寶石藍' },
  { hex: '#6366f1', name: '暮光紫' },
  { hex: '#f472b6', name: '櫻花粉' },
  { hex: '#fb7185', name: '珊瑚粉' },
  { hex: '#22d3ee', name: '水晶青' },
];

export const MEMBER_EMOJIS = ['🦸', '🧙‍♀️', '🎧', '🚀', '🎸', '🧚', '👨', '👩', '🧒', '👧', '👦', '🐱'];
export const TASK_EMOJIS = ['🧹', '📚', '🏃', '💛', '🎨', '🍽️', '🛏️', '🌱', '🎵', '💧', '🦷', '⭐', '🧩', '🍳'];

export const MUSIC_TRACKS: { id: MusicTrackId; title: string; subtitle: string; emoji: string }[] = [
  { id: 'quest', title: '冒險啟程', subtitle: '輕快打任務進行曲', emoji: '⚔️' },
  { id: 'sunny', title: '陽光家園', subtitle: '溫馨八音盒日常', emoji: '☀️' },
  { id: 'starlight', title: '星空工坊', subtitle: '夢幻建模豎琴曲', emoji: '✨' },
];

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultFamilyState(): FamilyState {
  const now = Date.now();
  const defaultRewards: Record<number, string> = {};
  for (const lv of LEVELS) {
    defaultRewards[lv.level] = lv.defaultReward;
  }

  return {
    version: 1,
    name: '快樂築夢家',
    totalPoints: 0,
    completedCount: 0,
    unlockedLevel: 1,
    themeMode: 'morning',
    activeMemberId: 'm_kid',
    customRewards: defaultRewards,
    members: [
      {
        id: 'm_dad',
        nickname: '爸爸',
        avatarEmoji: '🦸',
        avatarColor: '#ef4444',
        archetype: 'hero',
        points: 0,
        tasksDone: 0,
      },
      {
        id: 'm_mom',
        nickname: '媽媽',
        avatarEmoji: '🧙‍♀️',
        avatarColor: '#8b5cf6',
        archetype: 'mage',
        points: 0,
        tasksDone: 0,
      },
      {
        id: 'm_kid',
        nickname: '寶貝',
        avatarEmoji: '🎧',
        avatarColor: '#06b6d4',
        archetype: 'dancer',
        points: 0,
        tasksDone: 0,
      },
    ],
    tasks: [
      {
        id: 't_tidy',
        title: '整理房間與書桌',
        category: 'chores',
        points: 30,
        icon: '🧹',
        assignedTo: '全員',
        completedCount: 0,
        lastCompletedBy: '',
        lastCompletedAtMs: 0,
        createdAtMs: now - 8000,
      },
      {
        id: 't_read',
        title: '專注閱讀或完成作業 30 分鐘',
        category: 'study',
        points: 30,
        icon: '📚',
        assignedTo: '寶貝',
        completedCount: 0,
        lastCompletedBy: '',
        lastCompletedAtMs: 0,
        createdAtMs: now - 7000,
      },
      {
        id: 't_sport',
        title: '戶外運動或散步 20 分鐘',
        category: 'health',
        points: 30,
        icon: '🏃',
        assignedTo: '全員',
        completedCount: 0,
        lastCompletedBy: '',
        lastCompletedAtMs: 0,
        createdAtMs: now - 6000,
      },
      {
        id: 't_kind',
        title: '誇獎或主動幫家人一個小忙',
        category: 'kindness',
        points: 30,
        icon: '💛',
        assignedTo: '全員',
        completedCount: 0,
        lastCompletedBy: '',
        lastCompletedAtMs: 0,
        createdAtMs: now - 5000,
      },
      {
        id: 't_dishes',
        title: '飯後洗碗與收拾餐桌',
        category: 'chores',
        points: 20,
        icon: '🍽️',
        assignedTo: '全員',
        completedCount: 0,
        lastCompletedBy: '',
        lastCompletedAtMs: 0,
        createdAtMs: now - 4000,
      },
      {
        id: 't_sleep',
        title: '按時早睡不熬夜',
        category: 'health',
        points: 25,
        icon: '🛏️',
        assignedTo: '全員',
        completedCount: 0,
        lastCompletedBy: '',
        lastCompletedAtMs: 0,
        createdAtMs: now - 3000,
      },
      {
        id: 't_create',
        title: '一起玩 3D 創意搭建或畫畫',
        category: 'creative',
        points: 40,
        icon: '🎨',
        assignedTo: '全員',
        completedCount: 0,
        lastCompletedBy: '',
        lastCompletedAtMs: 0,
        createdAtMs: now - 2000,
      },
      {
        id: 't_plant',
        title: '澆花、照顧寵物或資源回收',
        category: 'chores',
        points: 15,
        icon: '🌱',
        assignedTo: '全員',
        completedCount: 0,
        lastCompletedBy: '',
        lastCompletedAtMs: 0,
        createdAtMs: now - 1000,
      },
    ],
    logs: [
      {
        id: 'log_init',
        actorId: 'system',
        actorNickname: '築夢島',
        actorEmoji: '🏝️',
        actionType: 'sync',
        taskTitle: '點擊島上的角色或任務打卡，解鎖超帥 Pose 與全家熱舞！',
        pointsDelta: 0,
        newTotalPoints: 0,
        newLevel: 1,
        leveledUp: false,
        createdAtMs: now,
      },
    ],
    sceneBlocks: [
      {
        id: 'b_init_1',
        blockType: 'pine',
        x: -4.2,
        y: 0,
        z: 3.1,
        rotY: 0.4,
        scale: 1.05,
        colorHex: '#2d8a68',
        label: '啟程小松樹',
        createdAtMs: now,
      },
      {
        id: 'b_init_2',
        blockType: 'flowers',
        x: 3.9,
        y: 0,
        z: -0.2,
        rotY: 0.8,
        scale: 1.15,
        colorHex: '#f472b6',
        label: '暖心花叢',
        createdAtMs: now,
      },
      {
        id: 'b_init_3',
        blockType: 'lantern',
        x: -1.6,
        y: 0,
        z: 4.4,
        rotY: 0,
        scale: 1.0,
        colorHex: '#f59e0b',
        label: '迎賓燈柱',
        createdAtMs: now,
      },
      {
        id: 'b_init_4',
        blockType: 'cube',
        x: -3.2,
        y: 0.5,
        z: 4.1,
        rotY: 0.1,
        scale: 1.0,
        colorHex: '#f5e6ca',
        label: '紀念積木',
        createdAtMs: now,
      },
    ],
    updatedAtMs: now,
  };
}
