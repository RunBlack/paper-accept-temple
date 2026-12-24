import { useEffect, useState } from 'react';
import { Github, LogOut, ShieldCheck, Sparkles, UserCheck, X } from 'lucide-react';
import {
  AVATAR_PRESETS,
  devLogin,
  ForumApiError,
  logout,
  startGithubLogin,
  updateMe,
} from '../lib/forumApi';
import { useLang } from '../lib/i18n';
import type { ForumAuthStatus, UserProfile } from '../types';

interface ProfileModalProps {
  open: boolean;
  authStatus: ForumAuthStatus;
  onClose: () => void;
  onAuthChanged: (nextUser: UserProfile | null) => void;
}

const STAGE_PRESETS_ZH = ['本科毕设', '硕士炼丹', '博三渡劫', '应届盲审', '博后出站', '青椒申基'];
const STAGE_PRESETS_EN = ['Undergrad Thesis', 'Master Student', 'PhD Candidate', 'Thesis Defense', 'Postdoc', 'Junior PI'];

export function ProfileModal({
  open,
  authStatus,
  onClose,
  onAuthChanged,
}: ProfileModalProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';
  const user = authStatus.user;

  const [nickname, setNickname] = useState('');
  const [avatarPreset, setAvatarPreset] = useState(AVATAR_PRESETS[0].id);
  const [researchArea, setResearchArea] = useState('');
  const [stageBadge, setStageBadge] = useState('');
  const [bio, setBio] = useState('');
  const [showGithubBadge, setShowGithubBadge] = useState(true);
  const [quickName, setQuickName] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (user) {
      setNickname(user.nickname);
      setAvatarPreset(user.avatarPreset || AVATAR_PRESETS[0].id);
      setResearchArea(user.researchArea || '');
      setStageBadge(user.stageBadge || '');
      setBio(user.bio || '');
      setShowGithubBadge(user.showGithubBadge);
    }
  }, [open, user]);

  if (!open) return null;

  const handleSaveProfile = async () => {
    if (busy || !user) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const updated = await updateMe({
        nickname: nickname.trim() || user.nickname,
        avatarPreset,
        researchArea: researchArea.trim(),
        stageBadge: stageBadge.trim(),
        bio: bio.trim(),
        showGithubBadge,
      });
      onAuthChanged(updated);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof ForumApiError ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGithubAuth = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await startGithubLogin(window.location.hash || '#/forum');
    } catch (err) {
      setErrorMsg(err instanceof ForumApiError ? err.message : String(err));
      setBusy(false);
    }
  };

  const handleQuickDevLogin = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const created = await devLogin(quickName.trim() || undefined);
      onAuthChanged(created);
    } catch (err) {
      setErrorMsg(err instanceof ForumApiError ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await logout();
      onAuthChanged(null);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof ForumApiError ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const stagePresets = isEn ? STAGE_PRESETS_EN : STAGE_PRESETS_ZH;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-sm"
    >
      <div className="glass-hud max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[#ffe28a]/22 pb-3">
          <div>
            <h3
              className={
                isEn
                  ? 'font-venue-display text-lg font-extrabold tracking-wider text-[#ffe8a3]'
                  : 'font-calligraphy text-2xl text-[#ffe8a3]'
              }
            >
              {user
                ? isEn
                  ? 'SCHOLAR PERSONA & GITHUB LINK'
                  : '自定义修士名片 · GitHub 关联'
                : isEn
                  ? 'SIGN IN TO TEMPLE FORUM'
                  : '步入论道广场 · 身份认证'}
            </h3>
            <p className="mt-0.5 text-[11px] text-[#cbb38a]">
              {authStatus.mode === 'server'
                ? isEn
                  ? 'Cloud Sync Active · Supports GitHub OAuth & Per-Post Double-Blind Anonymity'
                  : '云殿联机模式 · 支持 GitHub 账号关联、自定义道号与单帖双盲匿名'
                : isEn
                  ? 'Static Preview Mode · Custom persona saved locally in this browser'
                  : '当前为纯静态沙盒预览模式 · 自定义身份保存在本地浏览器，连接后端即享全网联机'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#cbb38a] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-[#e04f44]/50 bg-[#7a1912]/45 px-3.5 py-2 text-xs text-[#ffd7d3]">
            {errorMsg}
          </div>
        )}

        {!user ? (
          <div className="mt-4 space-y-4">
            {/* Option 1: GitHub OAuth Login */}
            <div className="rounded-2xl border border-[#ffe28a]/30 bg-black/30 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#fff5df]">
                    {isEn ? 'Connect with GitHub Account' : '关联 GitHub 账号登录（推荐）'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#cbb38a]">
                    {isEn
                      ? 'Requests read-only user ID (`read:user`). After login, you can freely customize your nickname, hide your GitHub badge, or post anonymously during double-blind review.'
                      : '仅申请最小只读标识（read:user），按不可变数字 ID 绑定。登录后可自由修改站内道号、随时隐藏 GitHub 徽章，发帖时仍可一键开启「单帖双盲匿名」。'}
                  </p>
                </div>
                <Github className="h-6 w-6 shrink-0 text-[#ffe8a3]" />
              </div>

              <button
                type="button"
                disabled={busy || (authStatus.mode === 'server' && !authStatus.githubConfigured)}
                onClick={() => void handleGithubAuth()}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#24292f] px-4 py-2.5 text-xs font-extrabold text-white shadow transition hover:bg-[#32383f] disabled:opacity-50 cursor-pointer"
              >
                <Github className="h-4 w-4" />
                <span>
                  {authStatus.mode === 'server' && !authStatus.githubConfigured
                    ? isEn
                      ? 'GitHub OAuth Not Configured on Server'
                      : '服务端尚未配置 GITHUB_CLIENT_ID'
                    : isEn
                      ? 'Continue with GitHub OAuth'
                      : '使用 GitHub 账号一键关联登录'}
                </span>
              </button>
            </div>

            {/* Option 2: Sandbox / Local Dev Custom Identity */}
            {authStatus.devLoginEnabled && (
              <div className="rounded-2xl border border-[#ffe28a]/22 bg-black/25 p-4">
                <p className="text-xs font-bold text-[#ffe8a3]">
                  {authStatus.mode === 'static'
                    ? isEn
                      ? 'Quick Local Persona (Static Sandbox Preview)'
                      : '快速创建自定义身份（纯静态本地体验）'
                    : isEn
                      ? 'Local Dev Quick Identity (Development Only)'
                      : '本地开发测试身份（免配 OAuth 密钥快速联调）'}
                </p>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder={isEn ? 'Enter custom scholar alias...' : '输入你的自定义道号（如 海淀炼丹师）'}
                    maxLength={24}
                    className="flex-1 rounded-xl border border-[#ffe28a]/25 bg-black/40 px-3 py-2 text-xs text-[#fff6e5] placeholder-[#8f7958] focus:border-[#ffe8a3] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleQuickDevLogin()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#c9382e] to-[#992017] px-4 py-2 text-xs font-extrabold text-[#fff8eb] shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {isEn ? 'Enter Forum' : '立号入席'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Unique Anti-Impersonation ShortCode Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ffe28a]/30 bg-black/30 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ffe28a]/45 bg-gradient-to-br from-[#9e271b] to-[#4f110b] text-lg">
                  {AVATAR_PRESETS.find((a) => a.id === avatarPreset)?.emoji ?? '🎓'}
                </span>
                <div>
                  <p className="font-venue text-sm font-extrabold text-[#fff6e4]">
                    {nickname || user.nickname}{' '}
                    <span className="rounded bg-[#ffe28a]/15 px-1.5 py-0.5 text-[11px] font-mono text-[#ffe699]">
                      #{user.shortCode}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#c7af88]">
                    {isEn
                      ? 'Unique #code prevents nickname impersonation'
                      : '允许道号重名，系统唯一短号防止他人冒充'}
                  </p>
                </div>
              </div>

              {user.githubLogin ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-950/50 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                  <Github className="h-3.5 w-3.5" />@{user.githubLogin}
                </span>
              ) : (
                authStatus.mode === 'server' &&
                authStatus.githubConfigured && (
                  <button
                    type="button"
                    onClick={() => void handleGithubAuth()}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#ffe28a]/35 bg-black/35 px-2.5 py-1 text-[11px] font-bold text-[#ffe8a3] hover:bg-[#ffe28a]/15 cursor-pointer"
                  >
                    <Github className="h-3.5 w-3.5" />
                    {isEn ? 'Bind GitHub' : '关联 GitHub'}
                  </button>
                )
              )}
            </div>

            {/* Avatar Presets */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#ffe8a3]">
                {isEn ? 'Choose Scholar Avatar' : '选择修士法相（预设安全头像）'}
              </label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {AVATAR_PRESETS.map((preset) => {
                  const active = avatarPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarPreset(preset.id)}
                      className={`flex flex-col items-center rounded-xl border p-2 transition cursor-pointer ${
                        active
                          ? 'border-[#ffe899] bg-[#ffe28a]/18 shadow'
                          : 'border-white/10 bg-black/25 hover:border-[#ffe28a]/40'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br ${preset.bgClass} text-lg shadow`}
                      >
                        {preset.emoji}
                      </span>
                      <span className="mt-1 truncate text-[10px] text-[#ebd7b5]">
                        {isEn ? preset.labelEn : preset.labelZh}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nickname & Research Area */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#cbb99b]">
                  {isEn ? 'Display Alias / Nickname' : '公开道号 / 昵称'}
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={24}
                  className="w-full rounded-xl border border-[#ffe28a]/25 bg-black/40 px-3 py-2 text-xs text-[#fff6e5] focus:border-[#ffe8a3] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#cbb99b]">
                  {isEn ? 'Research Direction' : '研究方向标签'}
                </label>
                <input
                  type="text"
                  value={researchArea}
                  onChange={(e) => setResearchArea(e.target.value)}
                  placeholder={isEn ? 'e.g. Computer Vision / LLM' : '如 三维视觉 / 大模型 / 脑电信号'}
                  maxLength={32}
                  className="w-full rounded-xl border border-[#ffe28a]/25 bg-black/40 px-3 py-2 text-xs text-[#fff6e5] focus:border-[#ffe8a3] focus:outline-none"
                />
              </div>
            </div>

            {/* Stage Badge */}
            <div>
              <label className="mb-1 block text-xs text-[#cbb99b]">
                {isEn ? 'Academic Stage Badge' : '当前修行阶段'}
              </label>
              <input
                type="text"
                value={stageBadge}
                onChange={(e) => setStageBadge(e.target.value)}
                maxLength={20}
                placeholder={isEn ? 'e.g. PhD Year 3' : '如 博三渡劫 / 申基青椒'}
                className="w-full rounded-xl border border-[#ffe28a]/25 bg-black/40 px-3 py-2 text-xs text-[#fff6e5] focus:border-[#ffe8a3] focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {stagePresets.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStageBadge(st)}
                    className="rounded-lg border border-[#ffe28a]/22 bg-[#ffe28a]/10 px-2 py-0.5 text-[10.5px] text-[#eed9b4] hover:border-[#ffe899] cursor-pointer"
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Bio */}
            <div>
              <label className="mb-1 block text-xs text-[#cbb99b]">
                {isEn ? 'Short Bio / Motto' : '学术箴言 / 简介'}
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={120}
                className="w-full resize-none rounded-xl border border-[#ffe28a]/25 bg-black/40 px-3 py-2 text-xs text-[#fff6e5] focus:border-[#ffe8a3] focus:outline-none"
              />
            </div>

            {/* GitHub Public Badge Visibility Toggle */}
            <label className="flex items-start gap-2.5 rounded-2xl border border-[#ffe28a]/22 bg-black/28 p-3 text-xs text-[#ebd7b5] cursor-pointer">
              <input
                type="checkbox"
                checked={showGithubBadge}
                onChange={(e) => setShowGithubBadge(e.target.checked)}
                className="mt-0.5 accent-[#d4af37]"
              />
              <div>
                <p className="font-bold text-[#fff4dc]">
                  {isEn
                    ? 'Display Verified GitHub Handle on Public Posts'
                    : '在非匿名帖子上公开展示「已关联 GitHub」标识'}
                </p>
                <p className="mt-0.5 text-[11px] text-[#bfa780]">
                  {isEn
                    ? 'Note: Badge indicates control of the linked GitHub account only. Posts marked [Anonymous] always hide your profile & GitHub handle.'
                    : '提示：该标识仅代表控制对应 GitHub 账号；发帖勾选【本帖匿名】时将始终彻底隐藏道号与 GitHub 链接。'}
                </p>
              </div>
            </label>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-xs font-semibold text-[#d9c39e] hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {isEn ? 'Sign Out' : '退出当前身份'}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveProfile()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f5d77f] px-5 py-2 text-xs font-extrabold text-[#1c1208] shadow-lg hover:brightness-105 disabled:opacity-50 cursor-pointer"
              >
                <UserCheck className="h-4 w-4" />
                {busy
                  ? isEn
                    ? 'Saving...'
                    : '保存中...'
                  : isEn
                    ? 'Save Scholar Card'
                    : '保存修士名片'}
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center gap-1.5 border-t border-white/10 pt-3 text-[10.5px] text-[#a8926e]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" />
          <span>
            {isEn
              ? 'Double-Blind Guard: Never post confidential manuscripts under review or verbatim peer-review texts.'
              : '学术伦理护法：请勿发布处于双盲评审期的未公开稿件标题/链接、非公开审稿原文或他人隐私信息。'}
          </span>
        </div>
      </div>
    </div>
  );
}
