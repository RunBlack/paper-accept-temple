import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CornerDownRight,
  EyeOff,
  Flag,
  Github,
  GraduationCap,
  Landmark,
  MessageCircle,
  MessageSquarePlus,
  RefreshCw,
  ScrollText,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import { SHRINES } from '../data/shrines';
import {
  AVATAR_PRESETS,
  createPost,
  createReply,
  ForumApiError,
  getAuthStatus,
  listPosts,
  listReplies,
  report,
} from '../lib/forumApi';
import { localizeShortVenueName, localizeVenueName, useLang } from '../lib/i18n';
import { soundEngine } from '../lib/sound';
import { ProfileModal } from './ProfileModal';
import type {
  ForumAttachmentCard,
  ForumAuthStatus,
  ForumAuthorView,
  ForumPost,
  ForumReply,
  Shrine,
  UserProfile,
} from '../types';

interface ForumHallProps {
  selectedShrine: Shrine;
  initialFilterShrineId?: string;
  draftAttachment?: ForumAttachmentCard | null;
  onClearDraftAttachment?: () => void;
  onSelectShrine?: (shrine: Shrine) => void;
}

const HOT_TAGS = [
  { tag: 'Rebuttal', zh: '#Rebuttal翻盘', en: '#Rebuttal' },
  { tag: '盲审全优', zh: '#盲审全优', en: '#ThesisDefense' },
  { tag: '国自然青基', zh: '#国自然青基', en: '#NSFCGrant' },
  { tag: '经验分享', zh: '#经验分享', en: '#Tips' },
  { tag: '大修返修', zh: '#大修返修', en: '#MajorRevision' },
];

function formatRelativeTime(iso: string, isEn: boolean): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return isEn ? 'Just now' : '刚刚';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return isEn ? `${mins}m ago` : `${mins} 分钟前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return isEn ? `${hrs}h ago` : `${hrs} 小时前`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return isEn ? `${days}d ago` : `${days} 天前`;
  return new Date(iso).toLocaleDateString(isEn ? 'en-US' : 'zh-CN');
}

function AuthorAvatar({ author }: { author: ForumAuthorView }) {
  if (author.isAnonymous) {
    return (
      <span
        title="本帖匿名马甲（同帖固定代号，对外隐藏真实名片）"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ffe28a]/30 bg-gradient-to-br from-[#3b2d26] to-[#1c1410] text-base shadow"
      >
        🎭
      </span>
    );
  }
  const preset = AVATAR_PRESETS.find((a) => a.id === author.avatarPreset) ?? AVATAR_PRESETS[0];
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ffe28a]/40 bg-gradient-to-br ${preset.bgClass} text-base shadow`}
    >
      {preset.emoji}
    </span>
  );
}

function AuthorHeaderLine({ author, isEn }: { author: ForumAuthorView; isEn: boolean }) {
  if (author.isAnonymous) {
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-bold text-[#e6d5b8]">{author.displayName}</span>
        <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-400/30 bg-amber-950/40 px-2 py-0.2 text-[10px] font-semibold text-amber-200/90">
          <EyeOff className="h-2.5 w-2.5" />
          {isEn ? 'Double-Blind Anon' : '双盲匿名'}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="font-bold text-[#fff4dc]">{author.displayName}</span>
      <span className="font-mono text-[10.5px] text-[#cbb286]">#{author.shortCode}</span>
      {author.githubLogin && (
        <a
          href={`https://github.com/${encodeURIComponent(author.githubLogin)}`}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          title={
            isEn
              ? 'Linked GitHub account (represents account control only)'
              : '已关联 GitHub 账号（仅代表持有该 GitHub 账号）'
          }
          className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-950/50 px-2 py-0.2 text-[10px] font-bold text-emerald-300 hover:brightness-115"
        >
          <Github className="h-2.5 w-2.5" />@{author.githubLogin}
        </a>
      )}
      {author.stageBadge && (
        <span className="rounded bg-[#ffe28a]/12 px-1.5 py-0.2 text-[10px] text-[#ffe699]">
          {author.stageBadge}
        </span>
      )}
      {author.researchArea && (
        <span className="truncate max-w-[160px] text-[10.5px] text-[#bfa782]">
          · {author.researchArea}
        </span>
      )}
    </div>
  );
}

function StructuredAttachmentView({
  card,
  isEn,
}: {
  card: ForumAttachmentCard;
  isEn: boolean;
}) {
  const isFortune = card.type === 'fortune';
  return (
    <div
      className={`mt-2.5 rounded-2xl border p-3 text-xs ${
        isFortune
          ? 'border-[#e8bc58]/45 bg-gradient-to-r from-[#5c180e]/55 via-[#3d170b]/55 to-[#2b1208]/55'
          : 'border-[#d4af37]/45 bg-gradient-to-r from-[#4d360c]/55 via-[#332208]/55 to-[#241605]/55'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#ffe28a]/18 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#ffea9e]">
          {isFortune ? <ScrollText className="h-3 w-3" /> : <Award className="h-3 w-3" />}
          {card.badge} · {localizeShortVenueName(card.shrineName, isEn ? 'en' : 'zh')}
        </span>
        <span className="text-[11px] font-semibold text-[#e6c995]">{card.subtitle}</span>
      </div>
      <p className="mt-1.5 font-bold text-[#fff6e3]">{card.title}</p>
      <p className="mt-0.5 leading-relaxed text-[#dfd0b4]">{card.body}</p>
    </div>
  );
}

export function ForumHall({
  selectedShrine,
  initialFilterShrineId,
  draftAttachment,
  onClearDraftAttachment,
  onSelectShrine,
}: ForumHallProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';

  const [authStatus, setAuthStatus] = useState<ForumAuthStatus>({
    mode: 'static',
    githubConfigured: false,
    devLoginEnabled: true,
    user: null,
  });
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Feed filters & pagination
  const [filterShrineId, setFilterShrineId] = useState<string>(initialFilterShrineId ?? '');
  const [filterTag, setFilterTag] = useState<string>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [appliedSearch, setAppliedSearch] = useState<string>('');
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postShrineId, setPostShrineId] = useState<string>(selectedShrine.id);
  const [postTagsText, setPostTagsText] = useState('');
  const [postAnonymous, setPostAnonymous] = useState(false);
  const [attachedCard, setAttachedCard] = useState<ForumAttachmentCard | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);

  // Active expanded post thread (2-level replies + cursor pagination + async race guards)
  const [activePost, setActivePost] = useState<ForumPost | null>(null);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [repliesNextCursor, setRepliesNextCursor] = useState<string | null>(null);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [loadingMoreReplies, setLoadingMoreReplies] = useState(false);
  const [replyBody, setReplyBody] = useState('');
  const [replyAnonymous, setReplyAnonymous] = useState(false);
  const [replyTarget, setReplyTarget] = useState<ForumReply | null>(null);
  const [submittingReply, setSubmittingReply] = useState(false);

  const feedReqSeqRef = useRef(0);
  const repliesReqSeqRef = useRef(0);
  const activePostIdRef = useRef<string | null>(null);

  // Report modal state
  const [reportTarget, setReportTarget] = useState<{
    targetType: 'post' | 'reply';
    targetId: string;
    preview: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3400);
  };

  useEffect(() => {
    if (initialFilterShrineId !== undefined) {
      setFilterShrineId(initialFilterShrineId);
    }
  }, [initialFilterShrineId]);

  // Open composer automatically when user shares a Fortune or Vow card into Forum!
  useEffect(() => {
    if (!draftAttachment) return;
    setAttachedCard(draftAttachment);
    setPostShrineId(draftAttachment.shrineId || selectedShrine.id);
    if (!postTitle.trim()) {
      setPostTitle(
        draftAttachment.type === 'fortune'
          ? isEn
            ? `[Oracle Share] ${draftAttachment.title}`
            : `【晒灵签沾喜气】${draftAttachment.title}`
          : isEn
            ? `[Milestone Vow] ${draftAttachment.title}`
            : `【上岸还愿分享】${draftAttachment.title}`,
      );
    }
    setComposerOpen(true);
    onClearDraftAttachment?.();
  }, [draftAttachment, isEn, onClearDraftAttachment, postTitle, selectedShrine.id]);

  useEffect(() => {
    void getAuthStatus().then(setAuthStatus).catch(() => undefined);
  }, []);

  const loadFeed = useCallback(
    async (reset = true, cursorArg?: string) => {
      const seq = ++feedReqSeqRef.current;
      if (reset) {
        setLoadingFeed(true);
        setFeedError(null);
      } else {
        setLoadingMore(true);
      }
      try {
        const page = await listPosts({
          shrineId: filterShrineId || undefined,
          tag: filterTag || undefined,
          search: appliedSearch || undefined,
          cursor: reset ? undefined : cursorArg,
          limit: 15,
        });
        if (seq !== feedReqSeqRef.current) return;
        setAuthStatus((prev) => ({ ...prev, mode: page.mode }));
        setPosts((prev) => (reset ? page.items : [...prev, ...page.items]));
        setNextCursor(page.nextCursor);
      } catch (err) {
        if (seq !== feedReqSeqRef.current) return;
        setFeedError(err instanceof ForumApiError ? err.message : String(err));
      } finally {
        if (seq === feedReqSeqRef.current) {
          setLoadingFeed(false);
          setLoadingMore(false);
        }
      }
    },
    [filterShrineId, filterTag, appliedSearch],
  );

  useEffect(() => {
    void loadFeed(true);
  }, [loadFeed]);

  const openPostThread = async (post: ForumPost) => {
    const seq = ++repliesReqSeqRef.current;
    activePostIdRef.current = post.id;
    setActivePost(post);
    setReplyTarget(null);
    setReplyBody('');
    setReplies([]);
    setRepliesNextCursor(null);
    setLoadingReplies(true);
    try {
      const page = await listReplies(post.id, { limit: 40 });
      if (seq !== repliesReqSeqRef.current || activePostIdRef.current !== post.id) return;
      setReplies(page.items);
      setRepliesNextCursor(page.nextCursor);
    } catch {
      if (seq !== repliesReqSeqRef.current) return;
      setReplies([]);
      setRepliesNextCursor(null);
    } finally {
      if (seq === repliesReqSeqRef.current) {
        setLoadingReplies(false);
      }
    }
  };

  const loadMoreReplies = async () => {
    if (!activePost || !repliesNextCursor || loadingMoreReplies) return;
    const targetPostId = activePost.id;
    const seq = ++repliesReqSeqRef.current;
    setLoadingMoreReplies(true);
    try {
      const page = await listReplies(targetPostId, { cursor: repliesNextCursor, limit: 40 });
      if (seq !== repliesReqSeqRef.current || activePostIdRef.current !== targetPostId) return;
      setReplies((prev) => [...prev, ...page.items]);
      setRepliesNextCursor(page.nextCursor);
    } finally {
      if (seq === repliesReqSeqRef.current) {
        setLoadingMoreReplies(false);
      }
    }
  };

  const shrineMap = useMemo(() => new Map(SHRINES.map((s) => [s.id, s])), []);

  const handlePublishPost = async () => {
    if (publishing) return;
    if (!authStatus.user) {
      setProfileModalOpen(true);
      return;
    }
    setComposerError(null);
    setPublishing(true);
    try {
      const tags = postTagsText
        .split(/[，,、\s#]+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);

      const created = await createPost({
        title: postTitle,
        body: postBody,
        shrineId: postShrineId || undefined,
        tags,
        isAnonymous: postAnonymous,
        attachment: attachedCard ?? undefined,
      });

      soundEngine.playTempleBell();
      setPosts((prev) => [created, ...prev]);
      setPostTitle('');
      setPostBody('');
      setPostTagsText('');
      setAttachedCard(null);
      setComposerOpen(false);
      showToast(isEn ? 'Published to Forum!' : '论道帖已发布！');
    } catch (err) {
      setComposerError(err instanceof ForumApiError ? err.message : String(err));
    } finally {
      setPublishing(false);
    }
  };

  const handlePublishReply = async () => {
    if (!activePost || submittingReply || !replyBody.trim()) return;
    if (!authStatus.user) {
      setProfileModalOpen(true);
      return;
    }
    const targetPostId = activePost.id;
    setSubmittingReply(true);
    try {
      const created = await createReply(targetPostId, {
        body: replyBody,
        rootReplyId: replyTarget ? replyTarget.rootReplyId ?? replyTarget.id : null,
        replyToId: replyTarget ? replyTarget.id : null,
        isAnonymous: replyAnonymous,
      });
      soundEngine.playWoodenFish();
      setPosts((prev) =>
        prev.map((p) => (p.id === targetPostId ? { ...p, replyCount: p.replyCount + 1 } : p)),
      );
      if (activePostIdRef.current === targetPostId) {
        setReplies((prev) => [...prev, created]);
        setActivePost((prev) => (prev ? { ...prev, replyCount: prev.replyCount + 1 } : prev));
        setReplyBody('');
        setReplyTarget(null);
      }
    } catch (err) {
      showToast(err instanceof ForumApiError ? err.message : String(err));
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTarget || submittingReport || reportReason.trim().length < 2) return;
    setSubmittingReport(true);
    try {
      await report({
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        reason: reportReason,
      });
      setReportTarget(null);
      setReportReason('');
      showToast(
        isEn
          ? 'Report submitted for moderation review. Thank you!'
          : '已提交护法审核队列，感谢共同维护清净学术社区！',
      );
    } catch (err) {
      showToast(err instanceof ForumApiError ? err.message : String(err));
    } finally {
      setSubmittingReport(false);
    }
  };

  // Group replies into 2 levels: top-level comments + child replies anchored by `rootReplyId`
  const groupedReplies = useMemo(() => {
    const roots = replies.filter((r) => !r.rootReplyId);
    const childrenByRoot = new Map<string, ForumReply[]>();
    for (const r of replies) {
      if (!r.rootReplyId) continue;
      const list = childrenByRoot.get(r.rootReplyId) ?? [];
      list.push(r);
      childrenByRoot.set(r.rootReplyId, list);
    }
    return roots.map((root) => ({
      root,
      children: childrenByRoot.get(root.id) ?? [],
    }));
  }, [replies]);

  const handleUserUpdated = (nextUser: UserProfile | null) => {
    setAuthStatus((prev) => ({ ...prev, user: nextUser }));
  };

  return (
    <div className="space-y-4">
      {/* Top Banner: Unified Community + 68 Sanctuary Entryways + Identity Bar */}
      <div className="glass-hud flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className={
                isEn
                  ? 'font-venue-display text-xl font-extrabold tracking-wider text-[#ffe8a3] sm:text-2xl'
                  : 'font-calligraphy text-2xl tracking-widest text-[#ffe8a3] sm:text-3xl'
              }
            >
              {isEn ? 'SCHOLARLY AGORA · 68 HALLS' : '论道广场 · 六十八殿同修会'}
            </h2>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${
                authStatus.mode === 'server'
                  ? 'border-emerald-400/40 bg-emerald-950/45 text-emerald-300'
                  : 'border-[#ffe28a]/35 bg-[#ffe28a]/12 text-[#ffe89e]'
              }`}
            >
              {authStatus.mode === 'server'
                ? isEn
                  ? 'Live Cloud Forum'
                  : '全网云端互通'
                : isEn
                  ? 'Local Sandbox Preview'
                  : '静态沙盒预览'}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#cbb898]">
            {isEn
              ? 'Unified timeline + 68 venue channels · Custom scholar persona, optional GitHub verification & per-post double-blind anonymity'
              : '广场聚人气 · 68 殿归档讨论 —— 支持自定义道号、GitHub 账号关联，以及保护双盲审稿的「单帖匿名马甲」'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#ffe28a]/35 bg-black/35 px-3.5 py-2 text-xs font-bold text-[#fff4dc] transition hover:bg-[#ffe28a]/15 cursor-pointer"
          >
            {authStatus.user ? (
              <>
                <span>
                  {AVATAR_PRESETS.find((a) => a.id === authStatus.user?.avatarPreset)?.emoji ?? '🎓'}
                </span>
                <span>{authStatus.user.nickname}</span>
                <span className="font-mono text-[10.5px] text-[#d4bc94]">
                  #{authStatus.user.shortCode}
                </span>
                {authStatus.user.githubLogin && authStatus.user.showGithubBadge && (
                  <Github className="h-3.5 w-3.5 text-emerald-300" />
                )}
              </>
            ) : (
              <>
                <UserCircle2 className="h-4 w-4 text-[#ffe8a3]" />
                <span>{isEn ? 'Set Persona / GitHub Login' : '设置道号 / GitHub 关联'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!authStatus.user) {
                setProfileModalOpen(true);
              } else {
                setPostShrineId(filterShrineId || selectedShrine.id);
                setComposerOpen((prev) => !prev);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#c9382e] to-[#992017] px-4 py-2 text-xs font-extrabold text-[#fff8eb] shadow-lg shadow-[#c9382e]/25 transition hover:brightness-110 cursor-pointer"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>{isEn ? 'New Post' : '发帖论道'}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-2xl border border-[#ffe899]/50 bg-[#5c230e]/85 px-4 py-2.5 text-center text-xs font-bold text-[#fff6df] shadow-lg">
          ✦ {toast}
        </div>
      )}

      {/* Filter Bar: Quick Sanctuaries (All / Graduation / NSFC / Active Shrine / 68 Selector) + Tags + Search */}
      <div className="glass-hud space-y-2.5 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setFilterShrineId('')}
              className={`rounded-xl px-3 py-1.5 font-bold transition cursor-pointer ${
                filterShrineId === ''
                  ? 'bg-[#c9382e] text-[#fff8eb] shadow'
                  : 'bg-black/30 text-[#e6cfa5] hover:bg-white/10'
              }`}
            >
              {isEn ? 'All Square' : '全站广场'}
            </button>

            <button
              type="button"
              onClick={() => setFilterShrineId('special-grad')}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold transition cursor-pointer ${
                filterShrineId === 'special-grad'
                  ? 'bg-[#c9382e] text-[#fff8eb] shadow'
                  : 'bg-black/30 text-[#ffe699] hover:bg-white/10'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              {isEn ? 'Graduation' : '毕业神殿'}
            </button>

            <button
              type="button"
              onClick={() => setFilterShrineId('special-nsfc')}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold transition cursor-pointer ${
                filterShrineId === 'special-nsfc'
                  ? 'bg-[#c9382e] text-[#fff8eb] shadow'
                  : 'bg-black/30 text-[#ffe699] hover:bg-white/10'
              }`}
            >
              <Landmark className="h-3.5 w-3.5" />
              {isEn ? 'NSFC Grant' : '国自然神殿'}
            </button>

            {selectedShrine.id !== 'special-grad' && selectedShrine.id !== 'special-nsfc' && (
              <button
                type="button"
                onClick={() => setFilterShrineId(selectedShrine.id)}
                className={`rounded-xl px-3 py-1.5 font-bold transition cursor-pointer ${
                  filterShrineId === selectedShrine.id
                    ? 'bg-[#c9382e] text-[#fff8eb] shadow'
                    : 'bg-black/30 text-[#e6cfa5] hover:bg-white/10'
                }`}
              >
                {localizeShortVenueName(selectedShrine.name, lang)}
              </button>
            )}

            <select
              aria-label={isEn ? 'Filter by 68 sanctuaries' : '按 68 座殿堂筛选'}
              value={filterShrineId}
              onChange={(e) => {
                const id = e.target.value;
                setFilterShrineId(id);
                const found = shrineMap.get(id);
                if (found && onSelectShrine) onSelectShrine(found);
              }}
              className="rounded-xl border border-[#ffe28a]/28 bg-[#160b05] px-2.5 py-1.5 text-xs text-[#fff3db] focus:border-[#ffe8a3] focus:outline-none"
            >
              <option value="">{isEn ? 'Filter any of 68 Halls...' : '切换任意 68 座专殿...'}</option>
              {SHRINES.map((s) => (
                <option key={s.id} value={s.id}>
                  {localizeVenueName(s.name, lang)}
                </option>
              ))}
            </select>
          </div>

          {/* Search box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedSearch(searchInput.trim());
            }}
            className="flex items-center gap-1.5"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#bfa782]" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={isEn ? 'Search posts / topics...' : '搜帖子 / 审稿 / 盲审...'}
                className="w-44 rounded-xl border border-[#ffe28a]/25 bg-black/35 py-1.5 pl-8 pr-6 text-xs text-[#fff6e5] placeholder-[#9c8460] focus:border-[#ffe8a3] focus:outline-none sm:w-56"
              />
              {(searchInput || appliedSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setAppliedSearch('');
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#bfa782] hover:text-white cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => void loadFeed(true)}
              title={isEn ? 'Refresh feed' : '刷新广场'}
              className="rounded-xl border border-[#ffe28a]/25 bg-black/30 p-1.5 text-[#ffe8a3] hover:bg-[#ffe28a]/15 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingFeed ? 'animate-spin' : ''}`} />
            </button>
          </form>
        </div>

        {/* Hot Topic Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {HOT_TAGS.map((item) => {
            const active = filterTag === item.tag;
            return (
              <button
                key={item.tag}
                type="button"
                onClick={() => setFilterTag(active ? '' : item.tag)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[#ffe899] bg-[#ffe28a]/25 text-[#fff8e8]'
                    : 'border-white/12 bg-black/20 text-[#d8c098] hover:border-[#ffe28a]/40'
                }`}
              >
                {isEn ? item.en : item.zh}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Post Composer */}
      {composerOpen && (
        <div className="glass-hud rounded-3xl border border-[#ffe899]/45 p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-[#ffe28a]/20 pb-2.5">
            <span className="font-venue text-sm font-extrabold text-[#ffe8a3]">
              {isEn ? 'Compose Scholarly Post' : '撰写论道帖 · 交流经验与求助'}
            </span>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="rounded-lg p-1 text-[#cbb38a] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-950/30 px-3 py-1.5 text-[11px] text-amber-200/90">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isEn
                ? 'Confidentiality Reminder: Do not disclose blinded paper titles/links, raw confidential review texts, or personal info.'
                : '保密与伦理提醒：双盲/盲审/基金评审期内切勿透露论文真名、仓库链接、审稿原文或特定审稿人/导师隐私。'}
            </span>
          </div>

          {composerError && (
            <div className="mt-2.5 rounded-xl border border-red-400/40 bg-red-950/50 px-3 py-2 text-xs text-red-200">
              {composerError}
            </div>
          )}

          <div className="mt-3 space-y-3">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-[#cbb99b]">
                  {isEn ? 'Associated Sanctuary' : '归属殿堂入口'}
                </label>
                <select
                  value={postShrineId}
                  onChange={(e) => setPostShrineId(e.target.value)}
                  className="w-full rounded-xl border border-[#ffe28a]/25 bg-[#140a04] px-3 py-2 text-xs text-[#fff5e2]"
                >
                  <option value="">{isEn ? 'General Tea House' : '综合茶馆（不限殿堂）'}</option>
                  {SHRINES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {localizeVenueName(s.name, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#cbb99b]">
                  {isEn ? 'Topic Tags (space/comma separated)' : '话题标签（空格或逗号分隔，最多 5 个）'}
                </label>
                <input
                  type="text"
                  value={postTagsText}
                  onChange={(e) => setPostTagsText(e.target.value)}
                  placeholder={isEn ? 'e.g. Rebuttal, Ablation' : '如 Rebuttal, 盲审全优, 炼丹'}
                  maxLength={60}
                  className="w-full rounded-xl border border-[#ffe28a]/25 bg-black/40 px-3 py-2 text-xs text-[#fff5e2] focus:border-[#ffe8a3] focus:outline-none"
                />
              </div>
            </div>

            <input
              type="text"
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder={
                isEn
                  ? 'Clear post title (2–100 chars)...'
                  : '一句话写清主题（如：CVPR Rebuttal 算力不够怎么排实验优先级？）'
              }
              maxLength={100}
              className="w-full rounded-xl border border-[#ffe28a]/30 bg-black/40 px-3.5 py-2 text-sm font-bold text-[#fff8e8] placeholder-[#8f7958] focus:border-[#ffe8a3] focus:outline-none"
            />

            <textarea
              rows={4}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder={
                isEn
                  ? 'Share your question, rebuttal strategy, thesis defense tips, or good news (plain text, max 2000 chars)...'
                  : '详述你的背景、疑问或上岸经验（纯文本安全渲染，2~2000 字）...'
              }
              maxLength={2000}
              className="w-full resize-y rounded-xl border border-[#ffe28a]/25 bg-black/40 px-3.5 py-2.5 text-xs leading-relaxed text-[#fff5e2] placeholder-[#8f7958] focus:border-[#ffe8a3] focus:outline-none"
            />

            {attachedCard && (
              <div className="relative">
                <StructuredAttachmentView card={attachedCard} isEn={isEn} />
                <button
                  type="button"
                  onClick={() => setAttachedCard(null)}
                  className="absolute right-2.5 top-2.5 rounded-lg bg-black/50 p-1 text-xs text-[#e6cfa5] hover:text-white cursor-pointer"
                  title={isEn ? 'Remove card' : '移除附件卡'}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 rounded-xl border border-[#ffe28a]/25 bg-black/30 px-3 py-1.5 text-xs text-[#ebd7b5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={postAnonymous}
                  onChange={(e) => setPostAnonymous(e.target.checked)}
                  className="accent-[#d4af37]"
                />
                <EyeOff className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {isEn
                    ? 'Post Anonymously (Fixed per-post alias, hides persona & GitHub)'
                    : '本帖双盲匿名（生成同帖固定随机代号，隐藏真实名片与 GitHub）'}
                </span>
              </label>

              <button
                type="button"
                disabled={publishing || postTitle.trim().length < 2 || postBody.trim().length < 2}
                onClick={() => void handlePublishPost()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f5d77f] px-5 py-2 text-xs font-extrabold text-[#1a1107] shadow-lg hover:brightness-105 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {publishing
                  ? isEn
                    ? 'Publishing...'
                    : '发布中...'
                  : isEn
                    ? 'Publish Post'
                    : '发布到广场'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Layout: Timeline Feed + Thread Drawer */}
      <div className="grid items-start gap-4 lg:grid-cols-12">
        <div className={activePost ? 'space-y-3 lg:col-span-7' : 'space-y-3 lg:col-span-12'}>
          {feedError && (
            <div className="zen-card flex items-center gap-2 rounded-2xl border-red-400/35 p-4 text-xs text-red-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{feedError}</span>
            </div>
          )}

          {loadingFeed ? (
            <div className="zen-card flex items-center justify-center gap-2 rounded-3xl p-10 text-xs text-[#d8c098]">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>{isEn ? 'Loading scholarly discussions...' : '正在展开论道书卷...'}</span>
            </div>
          ) : posts.length === 0 ? (
            <div className="zen-card rounded-3xl p-10 text-center">
              <Sparkles className="mx-auto h-7 w-7 text-[#ffe8a3]" />
              <p className="mt-2 text-sm font-bold text-[#fff4dc]">
                {isEn
                  ? 'No posts under this filter yet — be the first to start a discussion!'
                  : '此筛选条件下尚无论道帖，来做第一位开坛道友吧！'}
              </p>
            </div>
          ) : (
            posts.map((post) => {
              const shrine = post.shrineId ? shrineMap.get(post.shrineId) : undefined;
              const isSelected = activePost?.id === post.id;
              return (
                <article
                  key={post.id}
                  onClick={() => void openPostThread(post)}
                  className={`zen-card rounded-2xl p-4 transition cursor-pointer sm:p-5 ${
                    isSelected
                      ? 'border-[#ffe899] ring-1 ring-[#ffe899]/50'
                      : 'hover:border-[#ffe28a]/55'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AuthorAvatar author={post.author} />
                      <div className="min-w-0">
                        <AuthorHeaderLine author={post.author} isEn={isEn} />
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#a99474]">
                          <span>{formatRelativeTime(post.createdAt, isEn)}</span>
                          {shrine && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFilterShrineId(shrine.id);
                              }}
                              className="rounded bg-[#c9382e]/25 px-1.5 py-0.2 text-[10.5px] font-bold text-[#ffcf9e] hover:bg-[#c9382e]/40 cursor-pointer"
                            >
                              {localizeShortVenueName(shrine.name, lang)}
                            </button>
                          )}
                          {post.isSeed && (
                            <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.2 text-[10px] text-[#c7b28e]">
                              {isEn ? 'Demo Example' : '精选示例'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReportTarget({
                          targetType: 'post',
                          targetId: post.id,
                          preview: post.title,
                        });
                      }}
                      title={isEn ? 'Report post' : '举报违规内容'}
                      className="rounded-lg p-1.5 text-[#9e8969] hover:bg-white/10 hover:text-[#ffb4a8] cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <h3 className="mt-3 text-sm font-extrabold leading-snug text-[#fff8e8] sm:text-base">
                    {post.title}
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#e8dcc6] sm:text-[13px]">
                    {post.body}
                  </p>

                  {post.attachment && <StructuredAttachmentView card={post.attachment} isEn={isEn} />}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#ffe28a]/12 pt-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFilterTag(t);
                          }}
                          className="rounded-md bg-[#ffe28a]/10 px-2 py-0.5 text-[10.5px] text-[#e6c995] hover:bg-[#ffe28a]/20 cursor-pointer"
                        >
                          #{t}
                        </button>
                      ))}
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#ffe699]">
                      <MessageCircle className="h-3.5 w-3.5" />
                      {post.replyCount}{' '}
                      {isEn ? 'Replies' : '条回复'}
                    </span>
                  </div>
                </article>
              );
            })
          )}

          {nextCursor && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void loadFeed(false, nextCursor)}
                className="rounded-xl border border-[#ffe28a]/35 bg-black/35 px-5 py-2 text-xs font-bold text-[#ffe8a3] hover:bg-[#ffe28a]/15 disabled:opacity-50 cursor-pointer"
              >
                {loadingMore
                  ? isEn
                    ? 'Loading...'
                    : '加载中...'
                  : isEn
                    ? 'Load More Discussions'
                    : '加载更多论道帖'}
              </button>
            </div>
          )}
        </div>

        {/* Right Sticky Panel: Post Thread & Two-Level Replies */}
        {activePost && (
          <aside className="glass-hud sticky top-4 rounded-3xl p-4 sm:p-5 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#ffe28a]/20 pb-2.5">
              <span className="font-venue text-xs font-extrabold tracking-wider text-[#ffe8a3]">
                {isEn
                  ? `DISCUSSION THREAD (${activePost.replyCount})`
                  : `论道详情与二级回帖 (${activePost.replyCount})`}
              </span>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="rounded-lg p-1 text-[#cbb38a] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 border-b border-[#ffe28a]/15 pb-3">
              <AuthorHeaderLine author={activePost.author} isEn={isEn} />
              <h4 className="mt-1.5 text-sm font-extrabold text-[#fff8e8]">{activePost.title}</h4>
              <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#e8dcc6]">
                {activePost.body}
              </p>
            </div>

            {/* Two-Level Replies List */}
            <div className="mt-3 max-h-[360px] space-y-3 overflow-y-auto pr-1">
              {loadingReplies ? (
                <p className="py-6 text-center text-xs text-[#cbb38a]">
                  {isEn ? 'Loading replies...' : '正在读取同门回音...'}
                </p>
              ) : groupedReplies.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#a8926e]">
                  {isEn ? 'No replies yet — share your thoughts below!' : '尚无回帖，来留下第一条真知灼见吧！'}
                </p>
              ) : (
                groupedReplies.map(({ root, children }) => (
                  <div
                    key={root.id}
                    className="rounded-2xl border border-white/10 bg-black/28 p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <AuthorHeaderLine author={root.author} isEn={isEn} />
                      <div className="flex shrink-0 items-center gap-1.5 text-[10.5px] text-[#a99474]">
                        <span>{formatRelativeTime(root.createdAt, isEn)}</span>
                        <button
                          type="button"
                          onClick={() => setReplyTarget(root)}
                          className="font-bold text-[#ffe699] hover:underline cursor-pointer"
                        >
                          {isEn ? 'Reply' : '回复'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              targetType: 'reply',
                              targetId: root.id,
                              preview: root.body.slice(0, 50),
                            })
                          }
                          title={isEn ? 'Report' : '举报'}
                          className="text-[#9e8969] hover:text-[#ffb4a8] cursor-pointer"
                        >
                          <Flag className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line leading-relaxed text-[#efe4cf]">
                      {root.body}
                    </p>

                    {/* Level-2 Quoted Replies */}
                    {children.length > 0 && (
                      <div className="mt-2.5 space-y-2 border-l-2 border-[#ffe28a]/25 pl-3">
                        {children.map((child) => (
                          <div key={child.id} className="rounded-xl bg-black/25 p-2">
                            <div className="flex items-start justify-between gap-2">
                              <AuthorHeaderLine author={child.author} isEn={isEn} />
                              <div className="flex shrink-0 items-center gap-1.5 text-[10px] text-[#a99474]">
                                <button
                                  type="button"
                                  onClick={() => setReplyTarget(child)}
                                  className="font-bold text-[#ffe699] hover:underline cursor-pointer"
                                >
                                  {isEn ? 'Reply' : '回复'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReportTarget({
                                      targetType: 'reply',
                                      targetId: child.id,
                                      preview: child.body.slice(0, 50),
                                    })
                                  }
                                  className="text-[#9e8969] hover:text-[#ffb4a8] cursor-pointer"
                                >
                                  <Flag className="h-2.5 w-2.5" />
                                </button>
                              </div>
                            </div>
                            <p className="mt-1 whitespace-pre-line leading-relaxed text-[#e6d9c0]">
                              {child.replyToName && (
                                <span className="mr-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#ffe699]">
                                  <CornerDownRight className="h-3 w-3" />@{child.replyToName}:
                                </span>
                              )}
                              {child.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}

              {repliesNextCursor && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    disabled={loadingMoreReplies}
                    onClick={() => void loadMoreReplies()}
                    className="rounded-xl border border-[#ffe28a]/30 bg-black/30 px-3.5 py-1 text-[11px] font-bold text-[#ffe8a3] hover:bg-[#ffe28a]/15 disabled:opacity-50 cursor-pointer"
                  >
                    {loadingMoreReplies
                      ? isEn
                        ? 'Loading...'
                        : '加载中...'
                      : isEn
                        ? 'Load More Replies'
                        : '加载更多回帖'}
                  </button>
                </div>
              )}
            </div>

            {/* Reply Input Box */}
            <div className="mt-3 space-y-2 border-t border-[#ffe28a]/18 pt-3">
              {replyTarget && (
                <div className="flex items-center justify-between rounded-lg bg-[#ffe28a]/12 px-2.5 py-1 text-[11px] text-[#ffe8a3]">
                  <span className="truncate">
                    {isEn ? 'Replying to ' : '引用回复 '}@{replyTarget.author.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyTarget(null)}
                    className="ml-2 text-[#cbb38a] hover:text-white cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}

              <textarea
                rows={2}
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder={
                  authStatus.user
                    ? isEn
                      ? 'Write a constructive reply...'
                      : '友善交流、理性论道（支持勾选下方单帖匿名）...'
                    : isEn
                      ? 'Click to set your scholar persona before replying...'
                      : '请先点击右上角设置道号 / 关联 GitHub 后参与回帖...'
                }
                maxLength={1000}
                className="w-full resize-none rounded-xl border border-[#ffe28a]/25 bg-black/40 px-3 py-2 text-xs text-[#fff5e2] placeholder-[#8f7958] focus:border-[#ffe8a3] focus:outline-none"
              />

              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#d9c39e] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replyAnonymous}
                    onChange={(e) => setReplyAnonymous(e.target.checked)}
                    className="accent-[#d4af37]"
                  />
                  <EyeOff className="h-3 w-3 text-amber-300" />
                  <span>{isEn ? 'Anon in this post' : '本帖匿名回帖'}</span>
                </label>

                <button
                  type="button"
                  disabled={submittingReply || !replyBody.trim()}
                  onClick={() => void handlePublishReply()}
                  className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#c9382e] to-[#992017] px-3.5 py-1.5 text-xs font-extrabold text-[#fff8eb] shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3 w-3" />
                  {submittingReply ? '...' : isEn ? 'Reply' : '发送回帖'}
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Report Content Modal */}
      {reportTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setReportTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="glass-hud w-full max-w-sm rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-[#ffe28a]/20 pb-2.5">
              <span className="text-sm font-extrabold text-[#ffb4a8]">
                {isEn ? 'Report Community Violation' : '举报违规或泄密内容'}
              </span>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="text-[#cbb38a] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 truncate text-[11px] text-[#baa27c]">“{reportTarget.preview}”</p>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder={
                isEn
                  ? 'e.g. Spam ad / Double-blind leak / Personal attack...'
                  : '请说明原因（如：垃圾广告 / 泄露盲审未公开信息 / 挂人网暴）...'
              }
              maxLength={300}
              className="mt-2.5 w-full resize-none rounded-xl border border-[#ffe28a]/25 bg-black/40 px-3 py-2 text-xs text-[#fff5e2] focus:border-[#ffe8a3] focus:outline-none"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="rounded-xl border border-white/15 px-3 py-1.5 text-xs text-[#d9c39e] cursor-pointer"
              >
                {isEn ? 'Cancel' : '取消'}
              </button>
              <button
                type="button"
                disabled={submittingReport || reportReason.trim().length < 2}
                onClick={() => void handleSubmitReport()}
                className="rounded-xl bg-[#b52f28] px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                {isEn ? 'Submit Report' : '提交举报'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ProfileModal
        open={profileModalOpen}
        authStatus={authStatus}
        onClose={() => setProfileModalOpen(false)}
        onAuthChanged={handleUserUpdated}
      />
    </div>
  );
}

export default ForumHall;
