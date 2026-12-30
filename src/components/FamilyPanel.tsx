import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, Share2, UserPlus, Sparkles, Download, RotateCcw } from 'lucide-react';
import {
  ARCHETYPE_LIST,
  ARCHETYPE_META,
  COLOR_PALETTE,
  MEMBER_EMOJIS,
  type CharacterArchetype,
  type FamilyMember,
  type FamilyState,
} from '../types/game';
import {
  buildLineShareMessage,
  buildLineShareUrl,
  decodeSyncPayload,
  encodeStateToSyncUrl,
} from '../lib/storage';

interface FamilyPanelProps {
  state: FamilyState;
  onUpdateFamilyName: (name: string) => void;
  onAddMember: (m: Omit<FamilyMember, 'id' | 'points' | 'tasksDone'>) => void;
  onUpdateMember: (id: string, patch: Partial<FamilyMember>) => void;
  onSelectActiveMember: (id: string) => void;
  onApplySyncState: (incoming: FamilyState, mode: 'merge' | 'replace') => void;
  onPreviewCharacterPose: (memberId: string) => void;
  onResetAll: () => void;
  onNotify: (msg: string) => void;
}

export function FamilyPanel({
  state,
  onUpdateFamilyName,
  onAddMember,
  onUpdateMember,
  onSelectActiveMember,
  onApplySyncState,
  onPreviewCharacterPose,
  onResetAll,
  onNotify,
}: FamilyPanelProps) {
  const [qrSvg, setQrSvg] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [showAddMember, setShowAddMember] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);

  const [newNick, setNewNick] = useState('');
  const [newEmoji, setNewEmoji] = useState('🚀');
  const [newColor, setNewColor] = useState('#3b82f6');
  const [newArchetype, setNewArchetype] = useState<CharacterArchetype>('astro');

  const syncUrl = encodeStateToSyncUrl(state);
  const lineUrl = buildLineShareUrl(state);

  useEffect(() => {
    let active = true;
    QRCode.toString(syncUrl, { type: 'svg', margin: 1, width: 168, color: { dark: '#0f172a', light: '#ffffff' } })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {
        if (active) setQrSvg('');
      });
    return () => {
      active = false;
    };
  }, [syncUrl]);

  const handleCopyGroupMsg = async () => {
    try {
      await navigator.clipboard.writeText(buildLineShareMessage(state));
      setCopiedUrl(true);
      onNotify('📋 已複製群組同步訊息，直接貼到 LINE 家庭群即可！');
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      onNotify('請長按連結手動複製');
    }
  };

  const handleNativeShare = async () => {
    const msg = buildLineShareMessage(state);
    if (navigator.share) {
      try {
        await navigator.share({ title: `${state.name} · 築夢島 3D`, text: msg });
      } catch {
        // User canceled share sheet
      }
    } else {
      await handleCopyGroupMsg();
    }
  };

  const handleImportPaste = () => {
    const decoded = decodeSyncPayload(pasteText);
    if (!decoded) {
      onNotify('⚠️ 找不到有效的群組同步連結或同步碼');
      return;
    }
    onApplySyncState(decoded, 'merge');
    setPasteText('');
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNick.trim()) return;
    onAddMember({
      nickname: newNick.trim().slice(0, 12),
      avatarEmoji: newEmoji,
      avatarColor: newColor,
      archetype: newArchetype,
    });
    setNewNick('');
    setShowAddMember(false);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* LINE Family Group Share Card */}
      <div className="space-y-3 rounded-2xl border border-emerald-200 bg-gradient-to-br from-[#e8fbef] via-white to-teal-50/70 p-4 shadow-sm">
        <div>
          <h2 className="text-base font-black text-emerald-900">💬 分享到 LINE 家庭群組</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            免註冊、完全免費！把最新積分、關卡與 3D 島嶼連結丟進群組，家人手機點開就能同步一起玩！
          </p>
        </div>

        <a
          href={lineUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#06C755] px-4 text-sm font-black text-white shadow-md transition hover:brightness-105 active:scale-[0.98]"
        >
          <span className="text-lg">💬</span>
          <span>一鍵開啟 LINE 傳送給家庭群</span>
        </a>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyGroupMsg}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 text-xs font-extrabold text-emerald-800 shadow-sm active:scale-95"
          >
            {copiedUrl ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            <span>{copiedUrl ? '已複製訊息' : '複製群組訊息'}</span>
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 text-xs font-extrabold text-teal-800 shadow-sm active:scale-95"
          >
            <Share2 className="h-4 w-4" />
            <span>手機其他分享</span>
          </button>
        </div>

        {/* QR Code */}
        {qrSvg && (
          <div className="flex flex-col items-center rounded-2xl border border-slate-100 bg-white p-3">
            <div className="h-36 w-36 overflow-hidden rounded-lg" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <div className="mt-1.5 text-[11px] font-bold text-slate-600">家人用手機相機掃描即可同步目前進度</div>
          </div>
        )}

        {/* Paste Sync Code */}
        <div className="space-y-1.5 border-t border-emerald-100 pt-2.5">
          <div className="text-[11px] font-bold text-slate-600">收到家人傳來的同步連結？貼在這裡合併：</div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="貼上家人分享的網址或同步碼…"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={handleImportPaste}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-teal-600 px-3 text-xs font-bold text-white active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              <span>同步</span>
            </button>
          </div>
        </div>
      </div>

      {/* Family Name */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
        <label className="block text-xs font-extrabold text-slate-700">家庭島嶼名稱</label>
        <input
          type="text"
          value={state.name}
          onChange={(e) => onUpdateFamilyName(e.target.value)}
          maxLength={24}
          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-black text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
        />
      </div>

      {/* Family Member & Character Archetypes Manager */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-800">👨‍👩‍👧‍👦 家庭角色與特色職業</h3>
            <p className="text-[11px] text-slate-500">每位角色都有專屬外觀裝備與帥氣招牌 Pose！</p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddMember((v) => !v)}
            className="flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm active:scale-95"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>新增成員</span>
          </button>
        </div>

        {/* Add Member Form */}
        {showAddMember && (
          <form onSubmit={handleAddMemberSubmit} className="animate-slide-up space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
            <input
              type="text"
              value={newNick}
              onChange={(e) => setNewNick(e.target.value)}
              placeholder="輸入暱稱，例如：哥哥、奶奶、小寶…"
              maxLength={12}
              className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-amber-500"
              required
            />
            <div className="grid grid-cols-2 gap-1.5">
              {ARCHETYPE_LIST.map((arch) => {
                const meta = ARCHETYPE_META[arch];
                return (
                  <button
                    key={arch}
                    type="button"
                    onClick={() => {
                      setNewArchetype(arch);
                      setNewEmoji(meta.emoji);
                      setNewColor(meta.accentHex);
                    }}
                    className={`rounded-xl border p-2 text-left text-[11px] transition active:scale-95 ${
                      newArchetype === arch ? 'border-amber-500 bg-white shadow' : 'border-transparent bg-white/60'
                    }`}
                  >
                    <div className="font-extrabold text-slate-800">
                      {meta.emoji} {meta.name}
                    </div>
                    <div className="text-[10px] text-slate-500">{meta.gearDesc}</div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setNewColor(c.hex)}
                  className={`h-6 w-6 rounded-full border-2 ${newColor === c.hex ? 'border-slate-900 scale-110' : 'border-white'}`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
            <button
              type="submit"
              className="min-h-[40px] w-full rounded-xl bg-amber-500 text-xs font-black text-white shadow active:scale-95"
            >
              加入島嶼！
            </button>
          </form>
        )}

        {/* Member Cards */}
        <div className="space-y-2.5">
          {state.members.map((m) => {
            const role = ARCHETYPE_META[m.archetype];
            const isEditing = editingMemberId === m.id;
            const isActive = state.activeMemberId === m.id;
            return (
              <div
                key={m.id}
                className={`rounded-2xl border p-3 transition ${
                  isActive ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectActiveMember(m.id)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-2xl text-white shadow-sm active:scale-95"
                    style={{ backgroundColor: m.avatarColor }}
                  >
                    {m.avatarEmoji}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-slate-800">{m.nickname}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 shadow-sm">
                        {role.name}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      招牌：{role.signatureMove} · {m.points} 分
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onPreviewCharacterPose(m.id)}
                      className="flex h-8 items-center gap-0.5 rounded-lg bg-violet-100 px-2 text-[10px] font-extrabold text-violet-700 active:scale-95"
                      title="看角色擺 Pose"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>Pose</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingMemberId(isEditing ? null : m.id)}
                      className="h-8 rounded-lg bg-white px-2 text-[10px] font-bold text-slate-700 shadow-sm active:scale-95"
                    >
                      {isEditing ? '完成' : '換裝'}
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-3 space-y-2 border-t border-slate-200/80 pt-2.5">
                    <input
                      type="text"
                      value={m.nickname}
                      onChange={(e) => onUpdateMember(m.id, { nickname: e.target.value.slice(0, 12) })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none focus:border-teal-500"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      {ARCHETYPE_LIST.map((arch) => {
                        const meta = ARCHETYPE_META[arch];
                        return (
                          <button
                            key={arch}
                            type="button"
                            onClick={() =>
                              onUpdateMember(m.id, { archetype: arch, avatarEmoji: meta.emoji, avatarColor: meta.accentHex })
                            }
                            className={`rounded-lg border px-2 py-1.5 text-left text-[10px] ${
                              m.archetype === arch
                                ? 'border-amber-500 bg-amber-50 font-black text-amber-900'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            {meta.emoji} {meta.name}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {MEMBER_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => onUpdateMember(m.id, { avatarEmoji: em })}
                          className={`flex h-7 w-7 items-center justify-center rounded-lg text-sm ${
                            m.avatarEmoji === em ? 'bg-teal-100 ring-2 ring-teal-500' : 'bg-white'
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Reset Local Data */}
      <button
        type="button"
        onClick={onResetAll}
        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-500 hover:text-rose-600 active:scale-[0.98]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>重置為初始預設島嶼</span>
      </button>
    </div>
  );
}
