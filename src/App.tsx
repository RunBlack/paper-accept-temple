import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Flame,
  ScrollText,
  Award,
  Volume2,
  VolumeX,
  Sparkles,
  Wifi,
  WifiOff,
  Monitor,
  Globe,
  Languages,
  Search,
  Share2,
  EyeOff,
  Eye,
  Github,
  MessageSquareText,
  UserCircle2,
  X,
} from 'lucide-react';
import { CONFERENCE_SHRINES, SHRINES } from './data/shrines';
import {
  addGlobalMerit,
  blessVow,
  fetchTempleState,
  getApiMode,
  submitIncense,
  submitVow,
} from './lib/api';
import { AVATAR_PRESETS, getAuthStatus } from './lib/forumApi';
import { fetchCcfddlMap, type CcfddlConference } from './lib/ccfddl';
import { localizeShrineMeta, localizeVenueName, useLang } from './lib/i18n';
import { soundEngine } from './lib/sound';
import { isTauriRuntime, toggleTauriMiniMode } from './lib/tauriBridge';
import { CelestialBackdrop } from './components/CelestialBackdrop';
import { CelestialStaircaseView } from './components/CelestialStaircaseView';
import { DanmakuWall } from './components/DanmakuWall';
import type {
  ForumAttachmentCard,
  ForumAuthStatus,
  IncenseTierId,
  Shrine,
  TempleStats,
  UserProfile,
} from './types';

// Route-level async code splitting: keeps Three.js & secondary halls out of the initial courtyard bundle!
const LazyShrineHall = lazy(() =>
  import('./components/ShrineHall').then((m) => ({ default: m.ShrineHall })),
);
const LazyFortuneHall = lazy(() =>
  import('./components/FortuneHall').then((m) => ({ default: m.FortuneHall })),
);
const LazyWoodenFish = lazy(() =>
  import('./components/WoodenFish').then((m) => ({ default: m.WoodenFish })),
);
const LazyVowBoard = lazy(() =>
  import('./components/VowBoard').then((m) => ({ default: m.VowBoard })),
);
const LazyForumHall = lazy(() => import('./components/ForumHall'));
const LazyProfileModal = lazy(() =>
  import('./components/ProfileModal').then((m) => ({ default: m.ProfileModal })),
);

type TabId = 'courtyard' | 'shrine' | 'fortune' | 'fish' | 'vow' | 'forum';

const VALID_TABS = new Set<TabId>(['courtyard', 'shrine', 'fortune', 'fish', 'vow', 'forum']);
const ZEN_MODE_KEY = 'accept_temple:v3:zen_mode';

function parseHashRoute(): { tab: TabId; shrine?: Shrine; forumFilterShrineId?: string } {
  if (typeof window === 'undefined') return { tab: 'courtyard' };
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return { tab: 'courtyard' };

  const [pathPart, queryPart] = raw.split('?');
  const segs = pathPart.split('/').filter(Boolean);
  const maybeTab = (segs[0] || 'courtyard') as TabId;
  const tab: TabId = VALID_TABS.has(maybeTab) ? maybeTab : 'courtyard';

  const params = new URLSearchParams(queryPart || '');
  const shrineIdParam = segs[1] || params.get('shrine') || undefined;
  const shrine = shrineIdParam ? SHRINES.find((s) => s.id === shrineIdParam) : undefined;

  return {
    tab,
    shrine,
    forumFilterShrineId: tab === 'forum' ? shrineIdParam ?? '' : undefined,
  };
}

function buildHashUrl(tab: TabId, shrineId?: string): string {
  if (tab === 'courtyard') return '#/';
  if (tab === 'vow') return '#/vow';
  if (tab === 'forum') return shrineId ? `#/forum/${shrineId}` : '#/forum';
  return shrineId ? `#/${tab}/${shrineId}` : `#/${tab}`;
}

export default function App() {
  const { lang, toggleLang } = useLang();
  const isEn = lang === 'en';

  const initialRoute = useMemo(() => parseHashRoute(), []);
  const [activeTab, setActiveTab] = useState<TabId>(initialRoute.tab);
  const [selectedShrine, setSelectedShrine] = useState<Shrine>(
    () =>
      initialRoute.shrine ??
      CONFERENCE_SHRINES.find((s) => s.id === 'conf-cvpr') ??
      SHRINES[0],
  );
  const [forumFilterShrineId, setForumFilterShrineId] = useState<string>(
    initialRoute.forumFilterShrineId ?? '',
  );
  const [draftAttachment, setDraftAttachment] = useState<ForumAttachmentCard | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [stats, setStats] = useState<TempleStats>(() => {
    const shrineCounts = Object.fromEntries(SHRINES.map((s) => [s.id, s.baseIncense]));
    const totalIncense = Object.values(shrineCounts).reduce((a, b) => a + b, 0);
    return {
      totalIncense,
      totalMerit: 2894510,
      shrineCounts,
      wishes: [],
      vows: [],
    };
  });
  const [online, setOnline] = useState(false);
  const [ccfddlMap, setCcfddlMap] = useState<Record<string, CcfddlConference>>({});
  const [muted, setMuted] = useState(() => soundEngine.muted);
  const [volume, setVolume] = useState(() => soundEngine.volume);
  const [zenMode, setZenMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ZEN_MODE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [copiedLink, setCopiedLink] = useState(false);
  const [sessionMerit, setSessionMerit] = useState(0);
  const [miniMode, setMiniMode] = useState(false);
  const [authStatus, setAuthStatus] = useState<ForumAuthStatus>({
    mode: 'static',
    githubConfigured: false,
    devLoginEnabled: true,
    user: null,
  });
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const inTauri = isTauriRuntime();

  // Sync browser Back/Forward hash navigation
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setActiveTab(parsed.tab);
      if (parsed.shrine) {
        setSelectedShrine(parsed.shrine);
      }
      if (parsed.forumFilterShrineId !== undefined) {
        setForumFilterShrineId(parsed.forumFilterShrineId);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Load deadlines & state; only poll in true `'server'` mode while tab is visible (zero 404 spam on GitHub Pages!)
  useEffect(() => {
    let mounted = true;
    let pollTimer: ReturnType<typeof setInterval> | undefined;

    void fetchCcfddlMap().then((map) => {
      if (mounted) setCcfddlMap(map);
    });
    void getAuthStatus()
      .then((st) => {
        if (mounted) setAuthStatus(st);
      })
      .catch(() => undefined);

    const load = async () => {
      const res = await fetchTempleState();
      if (mounted) {
        setStats(res.state);
        setOnline(res.online);
      }
    };

    void (async () => {
      await load();
      const mode = await getApiMode();
      if (mounted && mode === 'server') {
        pollTimer = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
          void load();
        }, 30000);
      }
    })();

    return () => {
      mounted = false;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return SHRINES.filter((s) => {
      const enName = localizeVenueName(s.name, 'en').toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        enName.includes(q) ||
        s.badge.toLowerCase().includes(q) ||
        s.blessing.toLowerCase().includes(q) ||
        String(s.tier) === q
      );
    }).slice(0, 8);
  }, [searchQuery]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.muted = next;
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    soundEngine.setVolume(val);
    setMuted(soundEngine.muted);
  };

  const handleToggleZenMode = () => {
    const next = !zenMode;
    setZenMode(next);
    try {
      localStorage.setItem(ZEN_MODE_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const updateRouteHash = useCallback((tab: TabId, shrineId?: string) => {
    const nextHash = buildHashUrl(tab, shrineId);
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, []);

  const handleCopyShareLink = async () => {
    const shareShrineId =
      activeTab === 'forum'
        ? forumFilterShrineId || undefined
        : activeTab === 'courtyard' || activeTab === 'vow'
          ? undefined
          : selectedShrine.id;
    const hash = buildHashUrl(activeTab, shareShrineId);
    const fullUrl = `${window.location.origin}${window.location.pathname}${window.location.search}${hash}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      window.location.hash = hash;
    }
  };

  const handleOfferIncense = async (payload: {
    shrineId: string;
    shrineName: string;
    tier: IncenseTierId;
    paperCode: string;
    wish: string;
    authorTag: string;
  }) => {
    const res = await submitIncense(payload);
    setStats(res.state);
    setOnline(res.online);
    const delta = payload.tier === 'jin' ? 88 : payload.tier === 'gao' ? 33 : 10;
    setSessionMerit((prev) => prev + delta);
  };

  const handleMeritEarned = useCallback((delta: number) => {
    setSessionMerit((prev) => prev + delta);
    setStats((prev) => ({ ...prev, totalMerit: prev.totalMerit + delta }));
    void addGlobalMerit(delta);
  }, []);

  const handleToggleMiniMode = async () => {
    const next = !miniMode;
    await toggleTauriMiniMode(next);
    setMiniMode(next);
    if (next) {
      setActiveTab('fish');
    }
  };

  const switchTab = useCallback(
    (tab: TabId) => {
      setActiveTab(tab);
      const sId =
        tab === 'shrine' || tab === 'fortune' || tab === 'fish'
          ? selectedShrine.id
          : tab === 'forum'
            ? forumFilterShrineId || undefined
            : undefined;
      updateRouteHash(tab, sId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [selectedShrine.id, forumFilterShrineId, updateRouteHash],
  );

  const handleSelectShrine = useCallback(
    (shrine: Shrine) => {
      setSelectedShrine(shrine);
      if (activeTab === 'shrine' || activeTab === 'fortune' || activeTab === 'fish') {
        updateRouteHash(activeTab, shrine.id);
      }
    },
    [activeTab, updateRouteHash],
  );

  const handleEnterShrine = useCallback(
    (shrine: Shrine) => {
      soundEngine.playTempleBell();
      setSelectedShrine(shrine);
      setSearchQuery('');
      setSearchFocused(false);
      setActiveTab('shrine');
      updateRouteHash('shrine', shrine.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [updateRouteHash],
  );

  const handleOpenForumForShrine = useCallback(
    (shrine: Shrine) => {
      setSelectedShrine(shrine);
      setForumFilterShrineId(shrine.id);
      setActiveTab('forum');
      updateRouteHash('forum', shrine.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [updateRouteHash],
  );

  const handleShareCardToForum = useCallback(
    (card: ForumAttachmentCard) => {
      setDraftAttachment(card);
      setForumFilterShrineId(card.shrineId || '');
      setActiveTab('forum');
      updateRouteHash('forum', card.shrineId || undefined);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [updateRouteHash],
  );

  const HallFallback = (
    <div className="glass-hud mx-auto flex max-w-md items-center justify-center gap-2.5 rounded-3xl p-10 text-xs text-[#ffe8a3]">
      <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#ffe899]/30 border-t-[#ffe899]" />
      <span>{isEn ? 'Entering Sanctuary...' : '正在步入殿堂...'}</span>
    </div>
  );

  if (miniMode) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-b from-[#3d210d] via-[#2b1608] to-[#1e0f05] p-3">
        <div className="relative z-10 w-full">
          <Suspense fallback={HallFallback}>
            <LazyWoodenFish
              selectedShrine={selectedShrine}
              sessionMerit={sessionMerit}
              onKnock={() => handleMeritEarned(1)}
              miniMode={miniMode}
              onToggleMiniMode={handleToggleMiniMode}
            />
          </Suspense>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen pb-28">
      {/* Cinema-Grade Oriental Celestial Palace & Sea-of-Clouds Backdrop */}
      <CelestialBackdrop dimmed={activeTab !== 'courtyard'} lowPower={zenMode} />

      {/* Refined Top Header HUD with Integrated Venue Search Spotlight */}
      <header className="pointer-events-auto relative z-30 border-b border-[#ffe28a]/22 bg-[#211006]/72 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1720px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => switchTab('courtyard')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ffe699]/60 bg-gradient-to-br from-[#c9382e] to-[#6e1610] shadow-lg shadow-[#c9382e]/25">
              <span className="font-calligraphy pl-0.5 text-xl text-[#fff5d8]">寺</span>
            </div>
            <div>
              <h1 className="flex items-baseline gap-1.5 leading-none">
                <span className="font-venue-display text-xl font-extrabold tracking-[0.1em] text-[#ffe8a3]">
                  ACCEPT
                </span>
                <span
                  className={
                    isEn
                      ? 'font-venue-display text-lg font-extrabold tracking-[0.08em] text-[#fff5db]'
                      : 'font-calligraphy text-xl text-[#fff5db]'
                  }
                >
                  {isEn ? 'TEMPLE' : '寺'}
                </span>
              </h1>
              <p className="mt-1 text-[11px] tracking-wider text-[#e2c99e]">
                {isEn
                  ? '33 Heavens · Sanctuary & Forum for Researchers'
                  : '三十三重天 · 顶会顶刊祈福与论道圣地'}
              </p>
            </div>
          </button>

          {/* Sleek Quick-Search Spotlight */}
          <div className="relative w-full max-w-xs sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#dfc59a]" />
            <input
              type="text"
              aria-label={isEn ? 'Search 68 sanctuaries' : '搜索 68 座祈福圣殿'}
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearchQuery('');
                  setSearchFocused(false);
                }
              }}
              placeholder={
                isEn
                  ? 'Search 68 Halls (Graduation, NSFC, CVPR)...'
                  : '直达 68 座圣殿 (毕业 / 国自然 / CVPR / TPAMI)...'
              }
              className="font-venue w-full rounded-xl border border-[#ffe28a]/30 bg-black/35 py-1.5 pl-8 pr-8 text-xs text-[#fff6e5] placeholder-[#baa077] focus:border-[#ffe8a3] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#cbb286] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {searchFocused && searchResults.length > 0 && (
              <div className="glass-hud absolute left-0 right-0 top-full z-50 mt-1.5 max-h-72 overflow-y-auto rounded-2xl p-1.5 shadow-2xl">
                {searchResults.map((s) => {
                  const meta = localizeShrineMeta(s, lang);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onMouseDown={() => handleEnterShrine(s)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-[#ffe28a]/15 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-venue truncate text-xs font-bold text-[#fff8e8]">
                          {localizeVenueName(s.name, lang)}
                        </p>
                        <p className="font-venue truncate text-[10px] text-[#d8be92]">
                          {s.ladder === 'special'
                            ? isEn
                              ? `Supreme Milestone Sanctuary · ${meta.badge}`
                              : `镇寺圣殿 · ${s.badge}`
                            : isEn
                              ? `${s.ladder === 'conference' ? 'Conferences' : 'Journals'} · Tier ${s.tier} · ${meta.badge}`
                              : `${s.ladder === 'conference' ? '顶会天梯' : '顶刊天梯'} · 第${s.tier}重 · ${s.badge}`}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-[#c9382e] px-2 py-0.5 text-[10px] font-bold text-[#fff8e8]">
                        {isEn ? 'Enter' : '入殿上香'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="font-venue flex flex-wrap items-center gap-1.5 text-xs sm:gap-2">
            {/* Prominent Global Top-Bar Scholar Identity & GitHub Account Link Entry */}
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold shadow transition cursor-pointer ${
                authStatus.user
                  ? 'border-[#ffe899]/65 bg-gradient-to-r from-[#5c2610]/90 to-[#3b1709]/90 text-[#fff6df] hover:brightness-110'
                  : 'border-[#ffe899] bg-gradient-to-r from-[#c9382e] via-[#a8261d] to-[#871b13] text-[#fff9eb] shadow-[#c9382e]/30 hover:brightness-110'
              }`}
              title={
                isEn
                  ? 'Customize Scholar Persona & Link GitHub Account'
                  : '自定义修士道号名片 · 绑定 GitHub 账号'
              }
            >
              {authStatus.user ? (
                <>
                  <span>
                    {AVATAR_PRESETS.find((a) => a.id === authStatus.user?.avatarPreset)?.emoji ??
                      '🎓'}
                  </span>
                  <span className="max-w-[96px] truncate">{authStatus.user.nickname}</span>
                  <span className="font-mono text-[10.5px] text-[#ffe294]">
                    #{authStatus.user.shortCode}
                  </span>
                  {authStatus.user.githubLogin ? (
                    <Github className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <UserCircle2 className="h-3.5 w-3.5 text-[#ffe8a3]" />
                  )}
                </>
              ) : (
                <>
                  <Github className="h-3.5 w-3.5 text-[#ffe899]" />
                  <span>{isEn ? 'GitHub / Persona' : '绑定 GitHub · 设道号'}</span>
                </>
              )}
            </button>

            <div className="rounded-xl border border-[#ffe28a]/28 bg-black/30 px-2.5 py-1.5 backdrop-blur-md">
              <span className="text-[#dfc59a]">{isEn ? 'Incense ' : '香火 '}</span>
              <strong className="font-bold text-[#ffe8a3]">
                {stats.totalIncense.toLocaleString()}
              </strong>
            </div>
            <div className="rounded-xl border border-[#ffe28a]/28 bg-black/30 px-2.5 py-1.5 backdrop-blur-md">
              <span className="text-[#dfc59a]">{isEn ? 'Merit ' : '功德 '}</span>
              <strong className="font-bold text-[#ffe8a3]">
                {stats.totalMerit.toLocaleString()}
              </strong>
            </div>

            <span className="hidden items-center gap-1.5 rounded-xl border border-white/12 bg-black/25 px-2.5 py-1.5 text-[11px] text-[#eedbc0] xl:inline-flex">
              {inTauri ? (
                <Monitor className="h-3.5 w-3.5 text-[#ffe8a3]" />
              ) : (
                <Globe className="h-3.5 w-3.5 text-[#ffe8a3]" />
              )}
              {inTauri ? 'Tauri' : 'Web'}
            </span>

            <span className="hidden items-center gap-1.5 rounded-xl border border-white/12 bg-black/25 px-2.5 py-1.5 text-[11px] text-[#eedbc0] lg:inline-flex">
              {online ? (
                <Wifi className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-[#d4bc94]" />
              )}
              {online ? (isEn ? 'Cloud' : '云同步') : isEn ? 'Local' : '本地'}
            </span>

            {/* Copy Direct Hash Share Link */}
            <button
              type="button"
              onClick={() => void handleCopyShareLink()}
              className="inline-flex items-center gap-1 rounded-xl border border-[#ffe28a]/30 bg-black/30 px-2.5 py-1.5 text-[11px] font-bold text-[#ffe8a3] transition hover:bg-[#ffe28a]/15 cursor-pointer"
              title={
                isEn
                  ? 'Copy direct link to current sanctuary / forum view'
                  : '复制当前殿堂或论道板块的直达分享链接'
              }
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {copiedLink ? (isEn ? 'Copied!' : '已复制') : isEn ? 'Share' : '分享'}
              </span>
            </button>

            {/* Zen / Power-Save Mode Toggle (hides Danmaku & pauses background particle Canvas) */}
            <button
              type="button"
              onClick={handleToggleZenMode}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                zenMode
                  ? 'border-[#ffe899] bg-[#ffe28a]/20 text-[#fff6df]'
                  : 'border-[#ffe28a]/30 bg-black/30 text-[#d8c098] hover:bg-[#ffe28a]/15'
              }`}
              title={
                isEn
                  ? 'Zen / Power-Save Mode: Hide floating prayers & reduce background particles'
                  : '清净省电模式：隐藏顶部飘屏并降低后台粒子消耗'
              }
            >
              {zenMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">{isEn ? 'Zen' : '清净'}</span>
            </button>

            {/* 1-Click Bilingual Switcher (中文 <-> EN) */}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1 rounded-xl border border-[#ffe699]/55 bg-gradient-to-r from-[#7d1f16]/85 to-[#57130d]/85 px-2.5 py-1.5 text-xs font-extrabold text-[#fff6df] shadow transition hover:brightness-115 cursor-pointer"
              title={isEn ? '切换为中文界面' : 'Switch to English UI'}
            >
              <Languages className="h-3.5 w-3.5 text-[#ffe89c]" />
              <span>{isEn ? '中文' : 'EN'}</span>
            </button>

            {/* Audio Mute + Smooth Volume Slider */}
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#ffe28a]/30 bg-black/30 px-2 py-1">
              <button
                type="button"
                aria-label={muted ? 'Unmute' : 'Mute'}
                onClick={handleToggleMute}
                className="text-[#ffe8a3] transition hover:text-white cursor-pointer"
                title={
                  muted
                    ? isEn
                      ? 'Unmute Temple Audio'
                      : '开启钟声与木鱼音效'
                    : isEn
                      ? 'Mute'
                      : '静音'
                }
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                aria-label={isEn ? 'Audio volume' : '音效音量'}
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="hidden h-1 w-14 accent-[#ebc05c] sm:block cursor-pointer"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Two-Row Serene Merit Danmaku Ribbon (respects Zen Mode) */}
      <div className="relative z-20">
        <DanmakuWall wishes={stats.wishes} hidden={zenMode} />
      </div>

      {/* Twin 33-Tier Stepped Jade-Gold Staircases vs Lazy-Loaded Sanctuary / Forum Panels */}
      {activeTab === 'courtyard' ? (
        <CelestialStaircaseView
          selectedShrine={selectedShrine}
          shrineCounts={stats.shrineCounts}
          ccfddlMap={ccfddlMap}
          wishes={stats.wishes}
          onMeritEarned={handleMeritEarned}
          onSelectShrine={handleSelectShrine}
          onEnterShrine={handleEnterShrine}
        />
      ) : (
        <main className="relative z-10 mx-auto max-w-6xl px-4 pt-5 sm:px-6">
          <Suspense fallback={HallFallback}>
            {activeTab === 'shrine' && (
              <LazyShrineHall
                selectedShrine={selectedShrine}
                onSelectShrine={handleSelectShrine}
                onBackToCourtyard={() => switchTab('courtyard')}
                shrineCounts={stats.shrineCounts}
                wishes={stats.wishes}
                ccfddlMap={ccfddlMap}
                onOfferIncense={handleOfferIncense}
                onOpenForumForShrine={handleOpenForumForShrine}
              />
            )}

            {activeTab === 'fortune' && (
              <LazyFortuneHall
                selectedShrine={selectedShrine}
                onSelectShrine={handleSelectShrine}
                onBackToCourtyard={() => switchTab('courtyard')}
                ccfddlMap={ccfddlMap}
                onMeritEarned={handleMeritEarned}
                onShareToForum={handleShareCardToForum}
              />
            )}

            {activeTab === 'fish' && (
              <LazyWoodenFish
                selectedShrine={selectedShrine}
                sessionMerit={sessionMerit}
                onKnock={() => handleMeritEarned(1)}
                miniMode={miniMode}
                onToggleMiniMode={handleToggleMiniMode}
              />
            )}

            {activeTab === 'vow' && (
              <LazyVowBoard
                vows={stats.vows}
                onSubmitVow={async (payload) => {
                  const res = await submitVow(payload);
                  setStats(res.state);
                  setOnline(res.online);
                }}
                onBlessVow={async (id) => {
                  const nextState = await blessVow(id);
                  setStats(nextState);
                }}
                onShareToForum={handleShareCardToForum}
              />
            )}

            {activeTab === 'forum' && (
              <LazyForumHall
                selectedShrine={selectedShrine}
                authStatus={authStatus}
                onOpenProfileModal={() => setProfileModalOpen(true)}
                onAuthStatusUpdate={setAuthStatus}
                initialFilterShrineId={forumFilterShrineId}
                draftAttachment={draftAttachment}
                onClearDraftAttachment={() => setDraftAttachment(null)}
                onSelectShrine={handleSelectShrine}
              />
            )}
          </Suspense>
        </main>
      )}

      {profileModalOpen && (
        <Suspense fallback={null}>
          <LazyProfileModal
            open={profileModalOpen}
            authStatus={authStatus}
            onClose={() => setProfileModalOpen(false)}
            onAuthChanged={(nextUser: UserProfile | null) =>
              setAuthStatus((prev) => ({ ...prev, user: nextUser }))
            }
          />
        </Suspense>
      )}

      {/* Sleek Floating Bottom Navigation Dock */}
      <nav
        aria-label={isEn ? 'Sanctuary Navigation' : '圣殿主导航'}
        className="pointer-events-auto fixed bottom-3.5 left-1/2 z-50 max-w-[96vw] -translate-x-1/2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="glass-dock flex items-center gap-1 overflow-x-auto rounded-2xl p-1.5 sm:gap-1.5">
          {[
            { id: 'courtyard' as const, label: isEn ? 'Twin Stairs' : '双天梯', icon: Compass },
            { id: 'shrine' as const, label: isEn ? 'Offer Incense' : '入殿上香', icon: Flame },
            { id: 'fortune' as const, label: isEn ? '3D Fortune' : '3D 灵签', icon: ScrollText },
            { id: 'fish' as const, label: isEn ? 'Cyber Muyu' : '赛博木鱼', icon: Sparkles },
            { id: 'vow' as const, label: isEn ? 'Hall of Vows' : '还愿金榜', icon: Award },
            { id: 'forum' as const, label: isEn ? 'Agora Forum' : '论道广场', icon: MessageSquareText },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold tracking-wider transition sm:px-3.5 sm:text-sm cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#c9382e] to-[#9e241c] text-[#fff8e8] shadow-lg shadow-[#c9382e]/30'
                    : 'text-[#f2dfc0] hover:bg-white/10 hover:text-[#ffe8a3]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
