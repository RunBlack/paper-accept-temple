import { useCallback, useEffect, useMemo, useState } from 'react';
import { Minimize2, Maximize2, Pin, Play, Square, Sparkles, PartyPopper, RotateCcw } from 'lucide-react';
import { getShrineKnockTexts } from '../data/shrines';
import {
  getEnglishShrineKnockTexts,
  localizeShrineMeta,
  localizeVenueName,
  useLang,
  type Lang,
} from '../lib/i18n';
import { soundEngine } from '../lib/sound';
import { isTauriRuntime, setTauriAlwaysOnTop } from '../lib/tauriBridge';
import { WoodenFish3D } from './WoodenFish3D';
import type { Shrine } from '../types';

const KNOCK_STORAGE_KEY = 'accept_temple_muyu_total_knocks_v1';
const DAILY_STORAGE_KEY = 'accept_temple_muyu_daily_knocks_v1';
const TARGET_KNOCKS = 108;

const AUTO_SPEEDS = [
  { labelZh: '舒缓', labelEn: 'Calm', ms: 1200 },
  { labelZh: '常速', labelEn: 'Normal', ms: 700 },
  { labelZh: '极速', labelEn: 'Turbo', ms: 350 },
] as const;

const ZEN_COUPLETS: [string, string][] = [
  ['心静自然出佳作', '木鱼声里化烦恼'],
  ['一敲消融皆全绿', '再敲二审尽回心'],
  ['深夜炼丹莫焦躁', '功德圆满自然成'],
  ['佛光普照三十三', '顶会接收在今朝'],
  ['三审温和频赞叹', '一纸录用报佳音'],
];

const ZEN_COUPLETS_EN: [string, string][] = [
  ['Calm Mind Crafts Great Papers', 'Every Knock Dissolves Anxiety'],
  ['First Knock Turns Ablations Green', 'Next Knock Wins Reviewer #2 Over'],
  ['Steady Runs Through Midnight Hours', 'SOTA Converges at Dawn'],
  ['Golden Light Over 33 Heavens', 'Paper Acceptance Arrives Today'],
];

interface FloatingPop {
  id: number;
  text: string;
  xOffset: number;
}

interface WoodenFishProps {
  selectedShrine: Shrine;
  sessionMerit: number;
  onKnock: () => void;
  miniMode: boolean;
  onToggleMiniMode: () => void;
}

function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadSavedTotalKnocks(): number {
  try {
    const raw = localStorage.getItem(KNOCK_STORAGE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function loadTodayKnocks(): number {
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    if (parsed.date === getTodayKey() && Number.isFinite(parsed.count) && (parsed.count ?? 0) >= 0) {
      return parsed.count ?? 0;
    }
    return 0;
  } catch {
    return 0;
  }
}

function getCultivationRank(knocks: number, lang: Lang): string {
  if (lang === 'en') {
    if (knocks >= 500) return '33rd-Heaven Grandmaster';
    if (knocks >= 200) return 'Top-Venue Patron Saint';
    if (knocks >= 100) return 'Enlightened Fellow';
    if (knocks >= 30) return 'GPU Alchemist';
    return 'Novice Scholar';
  }
  if (knocks >= 500) return '凌霄飞升大圆满';
  if (knocks >= 200) return '顶会护法金身';
  if (knocks >= 100) return '功德圆满修士';
  if (knocks >= 30) return '潜心炼丹居士';
  return '初入禅门学子';
}

export function WoodenFish({
  selectedShrine,
  sessionMerit,
  onKnock,
  miniMode,
  onToggleMiniMode,
}: WoodenFishProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';
  const shrineMeta = localizeShrineMeta(selectedShrine, lang);
  const shrineDisplayName = localizeVenueName(selectedShrine.name, lang);
  const [strikeTrigger, setStrikeTrigger] = useState(0);
  const [pops, setPops] = useState<FloatingPop[]>([]);
  const [recentLog, setRecentLog] = useState<string[]>([]);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [autoKnock, setAutoKnock] = useState(false);
  const [autoSpeedMs, setAutoSpeedMs] = useState<number>(700);
  const [customText, setCustomText] = useState('');
  const [totalKnocks, setTotalKnocks] = useState<number>(() => loadSavedTotalKnocks());
  const [todayKnocks, setTodayKnocks] = useState<number>(() => loadTodayKnocks());
  const [trackedDate, setTrackedDate] = useState<string>(() => getTodayKey());
  const [showAcceptEasterEgg, setShowAcceptEasterEgg] = useState(false);
  const [mantraIdx, setMantraIdx] = useState(0);
  const inTauri = isTauriRuntime();

  const shrineTexts = useMemo(
    () => (isEn ? getEnglishShrineKnockTexts(selectedShrine) : getShrineKnockTexts(selectedShrine)),
    [selectedShrine, isEn],
  );

  // Rotate zen couplet on right flanking panel every 5s (using active language pool length!)
  useEffect(() => {
    const poolLen = isEn ? ZEN_COUPLETS_EN.length : ZEN_COUPLETS.length;
    const t = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setMantraIdx((i) => (i + 1) % poolLen);
    }, 5000);
    return () => clearInterval(t);
  }, [isEn]);

  // Automatically reset today's knock count at midnight if page stays open across days
  useEffect(() => {
    const t = setInterval(() => {
      const nowDate = getTodayKey();
      if (nowDate !== trackedDate) {
        setTrackedDate(nowDate);
        setTodayKnocks(0);
        try {
          localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify({ date: nowDate, count: 0 }));
        } catch {
          // ignore
        }
      }
    }, 30000);
    return () => clearInterval(t);
  }, [trackedDate]);

  const triggerKnock = useCallback(() => {
    soundEngine.playWoodenFish();
    setStrikeTrigger((prev) => prev + 1);
    onKnock();

    const nowDate = getTodayKey();
    setTotalKnocks((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(KNOCK_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });

    setTodayKnocks((prev) => {
      const base = nowDate === trackedDate ? prev : 0;
      const nextToday = base + 1;
      if (nowDate !== trackedDate) {
        setTrackedDate(nowDate);
      }
      try {
        localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify({ date: nowDate, count: nextToday }));
      } catch {
        // ignore
      }
      if (nextToday > 0 && nextToday % TARGET_KNOCKS === 0) {
        setAutoKnock(false);
        setShowAcceptEasterEgg(true);
        setTimeout(() => soundEngine.playTempleBell(), 120);
      }
      return nextToday;
    });

    const customList = customText
      .split(/[，,、\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const pool = customList.length > 0 ? customList : shrineTexts.pool;
    const text = pool[Math.floor(Math.random() * pool.length)];

    setRecentLog((prev) => [text, ...prev].slice(0, 8));

    const id = Date.now() + Math.random();
    const xOffset = Math.round((Math.random() - 0.5) * 110);
    setPops((prev) => [...prev.slice(-10), { id, text, xOffset }]);

    setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== id));
    }, 1100);
  }, [onKnock, customText, shrineTexts.pool, trackedDate]);

  // Auto-knock timer (pauses silently while tab is hidden in background to save CPU/battery)
  useEffect(() => {
    if (!autoKnock) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      triggerKnock();
    }, autoSpeedMs);
    return () => clearInterval(timer);
  }, [autoKnock, autoSpeedMs, triggerKnock]);

  // Spacebar shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        triggerKnock();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerKnock]);

  const handleTogglePin = async () => {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    await setTauriAlwaysOnTop(next);
  };

  const [upperLine, lowerLine] = ZEN_COUPLETS[mantraIdx % ZEN_COUPLETS.length];
  const [enLine1, enLine2] = ZEN_COUPLETS_EN[mantraIdx % ZEN_COUPLETS_EN.length];

  return (
    <div className="relative mx-auto max-w-6xl">
      {/* LEFT FLANKING ZEN SANCTUARY PANEL */}
      {!miniMode && (
        <aside className="fixed left-4 top-[172px] z-20 hidden w-56 flex-col justify-between rounded-3xl border border-[#ffe28a]/40 bg-gradient-to-b from-[#4f260e]/82 via-[#331808]/88 to-[#4f260e]/82 p-4 shadow-[0_22px_55px_rgba(0,0,0,0.6)] backdrop-blur-xl 2xl:left-7 2xl:flex 2xl:w-72 h-[min(550px,calc(100vh-255px))]">
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="border-b border-[#ffe28a]/30 pb-3 text-center">
              <span className={isEn ? 'font-venue-display text-2xl font-extrabold tracking-wider text-[#ffea9e]' : 'font-calligraphy text-3xl tracking-[0.22em] text-[#ffea9e] drop-shadow-[0_2px_8px_rgba(255,215,95,0.4)]'}>
                {isEn ? 'Merit Tablet' : '功德修行碑'}
              </span>
              <p className="mt-1 text-xs font-medium text-[#f0d6a8]">
                {isEn ? 'Realm: ' : '境界：'}
                <span className="text-[#ffe699]">{getCultivationRank(totalKnocks, lang)}</span>
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-2xl border border-[#ffe28a]/35 bg-[#ffe28a]/10 p-3">
                <p className="text-[11px] font-medium text-[#f5dfb8]">{isEn ? 'Today' : '今日敲击'}</p>
                <p className="font-venue mt-1 text-2xl font-extrabold text-[#ffec9e]">{todayKnocks}</p>
                <p className="mt-0.5 text-[10px] text-[#d9be8f]">{isEn ? 'Resets 00:00' : '每日零点重置'}</p>
              </div>
              <div className="rounded-2xl border border-[#ffe28a]/22 bg-black/30 p-3">
                <p className="text-[11px] font-medium text-[#d8be92]">{isEn ? 'All-Time' : '历史累计'}</p>
                <p className="font-venue mt-1 text-2xl font-extrabold text-[#fff4d6]">{totalKnocks}</p>
                <p className="mt-0.5 text-[10px] text-[#bfa57a]">
                  {autoKnock ? (isEn ? 'Auto-Zen' : '自动修行中') : isEn ? 'Manual' : '静心手敲'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex min-h-0 flex-1 flex-col">
              <div className="mb-2 flex items-center justify-between text-xs text-[#f0d8ae]">
                <span className="font-semibold">{isEn ? 'Recent Echoes' : '近期功德回响'}</span>
                <span className="text-[10px] text-[#cbb286]">{trackedDate}</span>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {recentLog.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-black/25 px-3 py-3 text-xs leading-relaxed text-[#cbb286]">
                    {isEn
                      ? 'Knock the Cyber Muyu to accumulate good karma for your submissions...'
                      : '轻叩赛博木鱼，记录今日每一声科研功德回响...'}
                  </p>
                ) : (
                  recentLog.map((item, idx) => (
                    <div
                      key={`${item}-${idx}`}
                      className="font-venue truncate rounded-xl border border-[#ffe28a]/18 bg-black/28 px-3 py-2 text-xs font-medium text-[#fff4dc]"
                      style={{ opacity: Math.max(0.5, 1 - idx * 0.08) }}
                    >
                      ✦ {item}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <p className="mt-3 border-t border-[#ffe28a]/25 pt-2.5 text-center text-[11px] text-[#e6cfa3]">
            {isEn ? 'Steady Effort · Good Karma Endures' : '日积月累 · 功德常存'}
          </p>
        </aside>
      )}

      {/* RIGHT FLANKING ZEN SANCTUARY PANEL */}
      {!miniMode && (
        <aside className="fixed right-4 top-[172px] z-20 hidden w-56 flex-col items-center justify-between rounded-3xl border border-[#ffe28a]/40 bg-gradient-to-b from-[#691912]/84 via-[#47110c]/88 to-[#691912]/84 p-4 shadow-[0_22px_55px_rgba(0,0,0,0.6)] backdrop-blur-xl 2xl:right-7 2xl:flex 2xl:w-72 h-[min(550px,calc(100vh-255px))]">
          <div className="w-full border-b border-[#ffe28a]/30 pb-3 text-center">
            <span className={isEn ? 'font-venue-display text-2xl font-extrabold tracking-wider text-[#ffea9e]' : 'font-calligraphy text-3xl tracking-[0.22em] text-[#ffea9e] drop-shadow-[0_2px_8px_rgba(255,215,95,0.4)]'}>
              {isEn ? 'Zen Guardian' : '禅音护法殿'}
            </span>
            <p className="font-venue mt-1 truncate text-xs font-semibold text-[#ffe28a]">
              {shrineDisplayName} · {isEn ? `Tier ${selectedShrine.tier}` : `第${selectedShrine.tier}重天`}
            </p>
          </div>

          {isEn ? (
            <div
              key={mantraIdx}
              className="animate-scroll-fade my-3 flex flex-1 flex-col items-center justify-center gap-4 rounded-2xl border border-[#ffe28a]/20 bg-black/20 px-4 py-5 text-center w-full"
            >
              <p className="font-venue-display text-lg font-bold leading-relaxed text-[#ffea9e]">
                “{enLine1}”
              </p>
              <div className="h-px w-24 bg-[#ffe28a]/35" />
              <p className="font-venue text-sm font-semibold leading-relaxed text-[#fff6dc]">
                “{enLine2}”
              </p>
            </div>
          ) : (
            <div
              key={mantraIdx}
              className="animate-scroll-fade my-3 flex flex-1 items-center justify-center gap-7 rounded-2xl border border-[#ffe28a]/20 bg-black/20 px-6 py-4 w-full"
            >
              <p className="writing-vertical-rl font-calligraphy text-2xl leading-none tracking-[0.26em] text-[#fff6dc] drop-shadow-[0_2px_10px_rgba(255,210,85,0.55)] 2xl:text-[26px]">
                {lowerLine}
              </p>
              <div className="h-44 w-px bg-gradient-to-b from-transparent via-[#ffe28a]/40 to-transparent" />
              <p className="writing-vertical-rl font-calligraphy text-2xl leading-none tracking-[0.26em] text-[#ffea9e] drop-shadow-[0_2px_10px_rgba(255,210,85,0.55)] 2xl:text-[26px]">
                {upperLine}
              </p>
            </div>
          )}

          <div className="w-full space-y-2 border-t border-[#ffe28a]/25 pt-3 text-center">
            <p className="text-xs font-semibold text-[#ffea9e]">
              {isEn ? `Guardian: ${shrineMeta.deity}` : `护法：${selectedShrine.deity}`}
            </p>
            <p className="line-clamp-2 text-[11px] leading-relaxed text-[#f0d8ae]">
              {shrineMeta.blessing}
            </p>
          </div>
        </aside>
      )}

      {/* MAIN CENTER WOODEN FISH STAGE with Rotating Sacred Dharma Mandala Backdrop */}
      <div className="glass-hud relative mx-auto flex max-w-2xl flex-col items-center overflow-hidden rounded-3xl p-6 text-center">
        {/* Subtle Sacred Golden Mandala Ring behind the Cyber Wooden Fish */}
        <svg
          viewBox="0 0 400 400"
          className="pointer-events-none absolute left-1/2 top-[42%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 opacity-20 animate-[spin_48s_linear_infinite]"
          aria-hidden="true"
        >
          <circle cx="200" cy="200" r="180" fill="none" stroke="#ffe28a" strokeWidth="1.2" strokeDasharray="6 6" />
          <circle cx="200" cy="200" r="145" fill="none" stroke="#ffcf5c" strokeWidth="1.5" />
          <circle cx="200" cy="200" r="105" fill="none" stroke="#ffe28a" strokeWidth="1" strokeDasharray="3 5" />
          {Array.from({ length: 12 }).map((_, i) => (
            <g key={i} transform={`rotate(${i * 30} 200 200)`}>
              <line x1="200" y1="20" x2="200" y2="55" stroke="#ffe28a" strokeWidth="1.2" />
              <ellipse cx="200" cy="125" rx="14" ry="34" fill="none" stroke="#ffdf82" strokeWidth="1" />
            </g>
          ))}
        </svg>

        {/* Top Status & Controls */}
        <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#ffe28a]/40 bg-[#ffe28a]/15 px-3 py-1 text-xs font-bold text-[#ffea9e]">
              {isEn ? `Today: ${todayKnocks}` : `今日：${todayKnocks} 下`}
            </span>
            <span className="rounded-full border border-white/15 bg-black/30 px-3 py-1 text-xs text-[#f0d8ae]">
              {isEn ? `Total: ${totalKnocks}` : `累计：${totalKnocks} 下`}
            </span>
            <span className="font-venue hidden rounded-full border border-[#ffe28a]/25 bg-black/30 px-3 py-1 text-xs text-[#f2d8aa] sm:inline-block">
              {isEn ? `Hall: ${shrineDisplayName}` : `修行殿：${selectedShrine.name}`}
            </span>
            <span className="hidden rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-xs text-[#e6cfa3] md:inline-block">
              {isEn ? `Session Merit: ${sessionMerit}` : `本次功德：${sessionMerit}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {inTauri && (
              <button
                type="button"
                onClick={handleTogglePin}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs transition cursor-pointer ${
                  alwaysOnTop
                    ? 'border-[#ffe699] bg-[#ffe28a]/25 text-[#ffea9e]'
                    : 'border-[#ffe28a]/25 text-[#d4bc94] hover:border-[#ffe28a]/50'
                }`}
                title={isEn ? 'Always on Top' : '桌面置顶'}
              >
                <Pin className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMiniMode}
              className="inline-flex items-center gap-1 rounded-xl border border-[#ffe28a]/30 px-2.5 py-1 text-xs text-[#ffea9e] hover:bg-[#ffe28a]/15 cursor-pointer"
            >
              {miniMode ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
              {miniMode ? (isEn ? 'Expand' : '展开') : isEn ? 'Focus' : '专注'}
            </button>
          </div>
        </div>

        {!miniMode && (
          <div className="relative z-10 mt-3 w-full">
            <h2 className={isEn ? 'font-venue-display text-3xl font-extrabold tracking-wider text-[#fff3cf]' : 'font-calligraphy text-4xl tracking-widest text-[#fff3cf]'}>
              {isEn ? 'CYBER MUYU' : '赛博木鱼'}
            </h2>
            <p className="mt-1 text-xs text-[#e0c79e]">
              {isEn ? (
                <>
                  Matched <strong className="font-venue text-[#ffe699]">{shrineDisplayName}</strong> buffs · Press{' '}
                  <kbd className="rounded border border-[#ffe28a]/35 bg-black/35 px-1.5 py-0.5 text-[#ffea9e]">
                    Space
                  </kbd>{' '}
                  or enable Auto-Knock
                </>
              ) : (
                <>
                  已自动匹配 <strong className="font-venue text-[#ffe699]">{selectedShrine.name}</strong> 专属功德飘字 · 按{' '}
                  <kbd className="rounded border border-[#ffe28a]/35 bg-black/35 px-1.5 py-0.5 text-[#ffea9e]">
                    Space
                  </kbd>{' '}
                  或自动挂机敲击
                </>
              )}
            </p>
          </div>
        )}

        {/* Sculpted Cyber Wooden Fish + Centered Mallet + Floating Merit Buffs */}
        <div className="relative z-10 my-1 w-full select-none">
          {pops.map((pop) => (
            <span
              key={pop.id}
              style={{ left: `calc(50% + ${pop.xOffset}px)` }}
              className="animate-float-up pointer-events-none absolute top-8 z-30 whitespace-nowrap font-venue text-xl font-bold tracking-wider text-[#ffeb99] drop-shadow-[0_2px_12px_rgba(212,175,55,0.85)]"
            >
              {pop.text}
            </span>
          ))}

          <WoodenFish3D
            strikeTrigger={strikeTrigger}
            onStrikeClick={triggerKnock}
            compact={miniMode}
          />
        </div>

        {/* Action Controls: Manual Knock + Auto-Knock Toggle + Speed */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              triggerKnock();
            }}
            className="rounded-2xl border border-[#ffe28a]/50 bg-gradient-to-r from-[#a62922] via-[#cc3d34] to-[#a62922] px-6 py-2.5 text-sm font-bold tracking-widest text-[#fff8e8] shadow-lg transition hover:brightness-110 active:scale-95 cursor-pointer"
          >
            {isEn ? 'Knock · Merit +1' : '手动敲击 · 功德 +1'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              setAutoKnock((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1.5 rounded-2xl border px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
              autoKnock
                ? 'border-[#ffe699] bg-gradient-to-r from-[#d4af37] to-[#ffe28a] text-[#2b1608] shadow-lg shadow-[#ffe28a]/25'
                : 'border-[#ffe28a]/40 bg-black/30 text-[#ffea9e] hover:bg-[#ffe28a]/15'
            }`}
          >
            {autoKnock ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {autoKnock
              ? isEn
                ? 'Stop Auto-Knock'
                : '停止自动敲击'
              : isEn
                ? 'Auto-Knock Muyu'
                : '自动挂机敲木鱼'}
          </button>

          {autoKnock && (
            <div className="inline-flex items-center gap-1 rounded-xl border border-[#ffe28a]/30 bg-black/30 p-1">
              {AUTO_SPEEDS.map((sp) => (
                <button
                  key={sp.ms}
                  type="button"
                  onClick={() => setAutoSpeedMs(sp.ms)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    autoSpeedMs === sp.ms
                      ? 'bg-[#c83e37] text-[#fff8e8]'
                      : 'text-[#e6cfa3] hover:text-[#ffea9e]'
                  }`}
                >
                  {isEn ? sp.labelEn : sp.labelZh}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Custom Floating Text Editor with Shrine-Specific Presets */}
        {!miniMode && (
          <div className="relative z-10 mt-4 w-full rounded-2xl border border-[#ffe28a]/22 bg-black/25 p-3.5 text-left">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffea9e]">
                <Sparkles className="h-3.5 w-3.5" />
                {isEn
                  ? `Custom Floating Buffs (Leave blank for ${shrineDisplayName} presets)`
                  : `定制敲击飘字（留空自动轮播 ${selectedShrine.name} 专属词）`}
              </span>
              {customText && (
                <button
                  type="button"
                  onClick={() => setCustomText('')}
                  className="text-[11px] text-[#e6cfa3] hover:text-[#ffea9e] hover:underline cursor-pointer"
                >
                  {isEn ? 'Reset to Venue Presets' : '恢复殿堂专属词'}
                </button>
              )}
            </div>

            <input
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder={
                isEn
                  ? `e.g. ${shrineTexts.presets.slice(0, 2).join(', ')}`
                  : `例如：${shrineTexts.presets.slice(0, 2).join(', ')}`
              }
              maxLength={80}
              className="font-venue w-full rounded-xl border border-[#ffe28a]/25 bg-black/35 px-3 py-2 text-xs text-[#fff6e3] placeholder-[#a8906b] focus:border-[#ffe699] focus:outline-none"
            />

            <div className="mt-2 flex flex-wrap gap-1.5">
              {shrineTexts.presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCustomText(preset)}
                  className="font-venue rounded-lg border border-[#ffe28a]/25 bg-[#ffe28a]/10 px-2.5 py-1 text-[11px] text-[#f5dfb8] hover:border-[#ffe699] hover:text-[#ffea9e] cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Hidden Daily 108-Knock Epic ACCEPTED! Easter Egg Modal */}
      {showAcceptEasterEgg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="rice-paper relative w-full max-w-md overflow-hidden rounded-3xl border-4 border-[#d4af37] p-7 text-center shadow-[0_0_80px_rgba(255,215,95,0.45)]">
            <div className="pointer-events-none absolute inset-2 rounded-2xl border border-[#b79452]/60" />

            <div className="relative z-10">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#b52f28] text-[#ffe699] shadow-lg">
                <PartyPopper className="h-7 w-7" />
              </div>

              <span className="font-venue inline-block rounded-full bg-emerald-700/15 px-3 py-1 text-xs font-bold tracking-widest text-emerald-800">
                {shrineDisplayName} · OFFICIAL DECISION
              </span>

              <h3 className="font-venue mt-3 text-3xl font-black tracking-wide text-[#1a5e3a]">
                {selectedShrine.id === 'special-grad'
                  ? '🎓 THESIS PASSED!'
                  : selectedShrine.id === 'special-nsfc'
                    ? '🏛️ GRANT APPROVED!'
                    : '🎉 PAPER ACCEPTED!'}
              </h3>

              <p className="font-calligraphy mt-1 text-2xl text-[#9c241d]">
                {isEn
                  ? `108 Daily Knocks Complete! (${todayKnocks} Today)`
                  : `今日功德圆满 · 敕令赐福（今日 ${todayKnocks} 下）`}
              </p>

              <div className="mt-4 rounded-2xl border border-[#b79452]/40 bg-[#efe3c8]/80 p-4 text-left text-xs leading-relaxed text-[#332418]">
                <p className="font-venue font-bold text-[#1f1610]">
                  Decision:{' '}
                  <span className="text-emerald-700">
                    {selectedShrine.id === 'special-grad'
                      ? 'Blind Review AAA · Unanimous Defense Pass'
                      : selectedShrine.id === 'special-nsfc'
                        ? 'All-A Mail Reviews · NSFC Grant Funded'
                        : selectedShrine.ladder === 'journal'
                          ? 'Accept without Revision'
                          : 'Strong Accept (Oral / Spotlight)'}
                  </span>
                </p>
                <p className="font-venue mt-1 text-[#5a4326]">
                  {isEn
                    ? 'Reviewer #1: 8 · Reviewer #2: 8 (Converted by 108 Knocks!) · Reviewer #3: 8'
                    : 'Reviewer #1: 8 · Reviewer #2: 8 (已被 108 下功德感化) · Reviewer #3: 8'}
                </p>
                <p className="mt-2">
                  {selectedShrine.id === 'special-grad' ? (
                    isEn ? (
                      <>
                        Congratulations on completing <strong>108 mindful knocks</strong> today! May your dissertation pass blind review with <strong>All-A honors</strong> and unanimous oral defense approval!
                      </>
                    ) : (
                      <>
                        恭喜施主今日虔诚敲满 <strong>108 下</strong>！百八烦恼尽消，愿你的学位论文双盲外审 <strong>全优 AAA</strong>、答辩全票通过顺利拨穗拿双证！
                      </>
                    )
                  ) : selectedShrine.id === 'special-nsfc' ? (
                    isEn ? (
                      <>
                        Congratulations on completing <strong>108 mindful knocks</strong> today! May your <strong>NSFC Grant</strong> proposal win All-A mail reviews and full research funding!
                      </>
                    ) : (
                      <>
                        恭喜施主今日虔诚敲满 <strong>108 下</strong>！百八烦恼尽消，愿你的国家自然科学基金本子 <strong>函评五审全 A</strong>、金秋八月稳稳获批立项！
                      </>
                    )
                  ) : isEn ? (
                    <>
                      Congratulations on completing <strong>108 mindful knocks</strong> today! May your next{' '}
                      <strong>{shrineDisplayName}</strong> submission receive this exact{' '}
                      <strong>ACCEPT</strong> notification!
                    </>
                  ) : (
                    <>
                      恭喜施主今日虔诚敲满 <strong>108 下</strong>！百八烦恼尽消，愿你的下一篇{' '}
                      <strong>{selectedShrine.name}</strong> 论文真正收到这封激动人心的{' '}
                      <strong>Accept</strong> 录用通知！
                    </>
                  )}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-center gap-3">
                <div className="cinnabar-seal -rotate-6 px-3 py-1 font-calligraphy text-xl">
                  {selectedShrine.id === 'special-grad'
                    ? isEn
                      ? 'GRADUATED'
                      : '准予毕业'
                    : selectedShrine.id === 'special-nsfc'
                      ? isEn
                        ? 'FUNDED'
                        : '准予立项'
                      : isEn
                        ? 'ACCEPTED'
                        : '准予录用'}
                </div>
                <button
                  type="button"
                  onClick={() => setShowAcceptEasterEgg(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#b52f28] to-[#8f1f19] px-5 py-2.5 text-sm font-bold text-[#fff8e8] shadow-lg hover:brightness-110 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  {isEn ? 'Claim Good Karma · Continue' : '接住好运 · 继续修行'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
