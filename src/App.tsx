import { useCallback, useEffect, useMemo, useState } from 'react';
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
  X,
} from 'lucide-react';
import { CONFERENCE_SHRINES, SHRINES } from './data/shrines';
import { SEED_VOWS, SEED_WISHES } from './data/seedCommunity';
import {
  addGlobalMerit,
  blessVow,
  fetchTempleState,
  submitIncense,
  submitVow,
} from './lib/api';
import { fetchCcfddlMap, type CcfddlConference } from './lib/ccfddl';
import { localizeShrineMeta, localizeVenueName, useLang } from './lib/i18n';
import { soundEngine } from './lib/sound';
import { isTauriRuntime, toggleTauriMiniMode } from './lib/tauriBridge';
import { CelestialBackdrop } from './components/CelestialBackdrop';
import { CelestialStaircaseView } from './components/CelestialStaircaseView';
import { DanmakuWall } from './components/DanmakuWall';
import { ShrineHall } from './components/ShrineHall';
import { FortuneHall } from './components/FortuneHall';
import { WoodenFish } from './components/WoodenFish';
import { VowBoard } from './components/VowBoard';
import type { IncenseTierId, Shrine, TempleStats } from './types';

type TabId = 'courtyard' | 'shrine' | 'fortune' | 'fish' | 'vow';

export default function App() {
  const { lang, toggleLang } = useLang();
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<TabId>('courtyard');
  const [selectedShrine, setSelectedShrine] = useState<Shrine>(
    () => CONFERENCE_SHRINES.find((s) => s.id === 'conf-cvpr') ?? SHRINES[0],
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [stats, setStats] = useState<TempleStats>(() => ({
    totalIncense: 844307,
    totalMerit: 2894510,
    shrineCounts: Object.fromEntries(SHRINES.map((s) => [s.id, s.baseIncense])),
    wishes: SEED_WISHES,
    vows: SEED_VOWS,
  }));
  const [online, setOnline] = useState(false);
  const [ccfddlMap, setCcfddlMap] = useState<Record<string, CcfddlConference>>({});
  const [muted, setMuted] = useState(false);
  const [sessionMerit, setSessionMerit] = useState(0);
  const [miniMode, setMiniMode] = useState(false);
  const inTauri = isTauriRuntime();

  useEffect(() => {
    let mounted = true;
    void fetchCcfddlMap().then((map) => {
      if (mounted) setCcfddlMap(map);
    });
    const load = async () => {
      const res = await fetchTempleState();
      if (mounted) {
        setStats(res.state);
        setOnline(res.online);
      }
    };
    void load();
    const poll = setInterval(load, 15000);
    return () => {
      mounted = false;
      clearInterval(poll);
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

  const switchTab = useCallback((tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleEnterShrine = useCallback((shrine: Shrine) => {
    soundEngine.playTempleBell();
    setSelectedShrine(shrine);
    setSearchQuery('');
    setSearchFocused(false);
    setActiveTab('shrine');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (miniMode) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-b from-[#3d210d] via-[#2b1608] to-[#1e0f05] p-3">
        <div className="relative z-10 w-full">
          <WoodenFish
            selectedShrine={selectedShrine}
            sessionMerit={sessionMerit}
            onKnock={() => handleMeritEarned(1)}
            miniMode={miniMode}
            onToggleMiniMode={handleToggleMiniMode}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen pb-28">
      {/* Cinema-Grade Oriental Celestial Palace & Sea-of-Clouds Backdrop */}
      <CelestialBackdrop dimmed={activeTab !== 'courtyard'} />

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
                <span className={isEn ? 'font-venue-display text-lg font-extrabold tracking-[0.08em] text-[#fff5db]' : 'font-calligraphy text-xl text-[#fff5db]'}>
                  {isEn ? 'TEMPLE' : '寺'}
                </span>
              </h1>
              <p className="mt-1 text-[11px] tracking-wider text-[#e2c99e]">
                {isEn
                  ? '33 Heavens · Academic Sanctuary for Top Conferences & Journals'
                  : '三十三重天 · 顶会顶刊祈福圣地'}
              </p>
            </div>
          </button>

          {/* Sleek Quick-Search Spotlight */}
          <div className="relative w-full max-w-xs sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#dfc59a]" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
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

          <div className="font-venue flex flex-wrap items-center gap-2 text-xs">
            <div className="rounded-xl border border-[#ffe28a]/28 bg-black/30 px-3 py-1.5 backdrop-blur-md">
              <span className="text-[#dfc59a]">{isEn ? 'Incense ' : '香火 '}</span>
              <strong className="font-bold text-[#ffe8a3]">{stats.totalIncense.toLocaleString()}</strong>
            </div>
            <div className="rounded-xl border border-[#ffe28a]/28 bg-black/30 px-3 py-1.5 backdrop-blur-md">
              <span className="text-[#dfc59a]">{isEn ? 'Merit ' : '功德 '}</span>
              <strong className="font-bold text-[#ffe8a3]">{stats.totalMerit.toLocaleString()}</strong>
            </div>

            <span className="hidden items-center gap-1.5 rounded-xl border border-white/12 bg-black/25 px-2.5 py-1.5 text-[11px] text-[#eedbc0] md:inline-flex">
              {inTauri ? <Monitor className="h-3.5 w-3.5 text-[#ffe8a3]" /> : <Globe className="h-3.5 w-3.5 text-[#ffe8a3]" />}
              {inTauri ? 'Tauri' : 'Web'}
            </span>

            <span className="hidden items-center gap-1.5 rounded-xl border border-white/12 bg-black/25 px-2.5 py-1.5 text-[11px] text-[#eedbc0] lg:inline-flex">
              {online ? <Wifi className="h-3.5 w-3.5 text-emerald-300" /> : <WifiOff className="h-3.5 w-3.5 text-[#d4bc94]" />}
              {online ? (isEn ? 'Cloud Sync' : '云殿同步') : isEn ? 'Local' : '本地'}
            </span>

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

            <button
              type="button"
              onClick={handleToggleMute}
              className="rounded-xl border border-[#ffe28a]/30 bg-black/30 p-2 text-[#ffe8a3] transition hover:bg-[#ffe28a]/15 cursor-pointer"
              title={muted ? (isEn ? 'Unmute Temple Audio' : '开启钟声与木鱼音效') : isEn ? 'Mute' : '静音'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Two-Row Serene Merit Danmaku Ribbon */}
      <div className="relative z-20">
        <DanmakuWall wishes={stats.wishes} />
      </div>

      {/* Twin 33-Tier Stepped Jade-Gold Staircases vs Hall Panels */}
      {activeTab === 'courtyard' ? (
        <CelestialStaircaseView
          selectedShrine={selectedShrine}
          shrineCounts={stats.shrineCounts}
          ccfddlMap={ccfddlMap}
          wishes={stats.wishes}
          onMeritEarned={handleMeritEarned}
          onSelectShrine={setSelectedShrine}
          onEnterShrine={handleEnterShrine}
        />
      ) : (
        <main className="relative z-10 mx-auto max-w-6xl px-4 pt-5 sm:px-6">
          {activeTab === 'shrine' && (
            <ShrineHall
              selectedShrine={selectedShrine}
              onSelectShrine={setSelectedShrine}
              onBackToCourtyard={() => switchTab('courtyard')}
              shrineCounts={stats.shrineCounts}
              wishes={stats.wishes}
              ccfddlMap={ccfddlMap}
              onOfferIncense={handleOfferIncense}
            />
          )}

          {activeTab === 'fortune' && (
            <FortuneHall
              selectedShrine={selectedShrine}
              onSelectShrine={setSelectedShrine}
              onBackToCourtyard={() => switchTab('courtyard')}
              ccfddlMap={ccfddlMap}
              onMeritEarned={handleMeritEarned}
            />
          )}

          {activeTab === 'fish' && (
            <WoodenFish
              selectedShrine={selectedShrine}
              sessionMerit={sessionMerit}
              onKnock={() => handleMeritEarned(1)}
              miniMode={miniMode}
              onToggleMiniMode={handleToggleMiniMode}
            />
          )}

          {activeTab === 'vow' && (
            <VowBoard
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
            />
          )}
        </main>
      )}

      {/* Sleek Floating Bottom Navigation Dock */}
      <nav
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
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold tracking-wider transition sm:px-4 sm:text-sm cursor-pointer ${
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
