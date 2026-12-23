import { useEffect, useRef, useState } from 'react';
import { Flame, Clock, Send, Compass, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { getShrineWishes, INCENSE_TIERS, CONFERENCE_SHRINES, JOURNAL_SHRINES } from '../data/shrines';
import {
  formatCcfddlCountdown,
  getConferenceRankTag,
  getShortDdlBadge,
  getSortedConferenceShrines,
  type CcfddlConference,
} from '../lib/ccfddl';
import { soundEngine } from '../lib/sound';
import { IncenseCenser3D } from './IncenseCenser3D';
import type { IncenseTierId, Shrine, WishRecord } from '../types';

interface ShrineHallProps {
  selectedShrine: Shrine;
  onSelectShrine: (shrine: Shrine) => void;
  onBackToCourtyard: () => void;
  shrineCounts: Record<string, number>;
  wishes: WishRecord[];
  ccfddlMap?: Record<string, CcfddlConference>;
  onOfferIncense: (payload: {
    shrineId: string;
    shrineName: string;
    tier: IncenseTierId;
    paperCode: string;
    wish: string;
    authorTag: string;
  }) => Promise<void>;
}

const CONFERENCE_VERTICAL_COUPLETS = [
  { text: '三审全绿无瑕疵，直挂云帆登主会', tag: '顶会祈福 · 上上愿' },
  { text: '消融严谨破陈局，指标全面超基线', tag: '实验护法 · 稳胜愿' },
  { text: '二审慈悲回心意，返修一举逆翻盘', tag: '镇压恶评 · 转运愿' },
  { text: '算力长明炉火稳，丹成一夜榜首悬', tag: '炼丹护法 · 收敛愿' },
  { text: '双盲护体排版雅，主席慧眼力荐录', tag: '顺遂上岸 · 贵人愿' },
  { text: '莫道截稿夜色深，明朝金榜必题名', tag: '凌霄金榜 · 飞升愿' },
];

const JOURNAL_VERTICAL_COUPLETS = [
  { text: '主编慧眼早送审，莫教长夜苦相候', tag: '长明催审 · 速审愿' },
  { text: '三审温和皆称善，略修数行即录用', tag: '小修直录 · 顺遂愿' },
  { text: '大修补表破疑窦，二审归来喜报传', tag: '返修必过 · 翻盘愿' },
  { text: '长文厚重成佳作，玉简长明耀学林', tag: '顶刊圆梦 · 长青愿' },
  { text: '一审顺遂无波折，早日见刊领学位', tag: '如愿毕业 · 功德愿' },
  { text: '原创突破震学界，荣登封面名四海', tag: '太清珠峰 · 飞升愿' },
];

function formatCountdown(iso?: string): string | null {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return '截稿将至 / 审稿进行中';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  return `距截稿 ${days} 天 ${hours} 小时`;
}

export function ShrineHall({
  selectedShrine,
  onSelectShrine,
  onBackToCourtyard,
  shrineCounts,
  wishes,
  ccfddlMap = {},
  onOfferIncense,
}: ShrineHallProps) {
  const [tier, setTier] = useState<IncenseTierId>('gao');
  const [paperCode, setPaperCode] = useState('');
  const [authorTag, setAuthorTag] = useState('');
  const shrineWishesPool = getShrineWishes(selectedShrine);
  const [wishIdx, setWishIdx] = useState(0);
  const [wish, setWish] = useState(() => getShrineWishes(selectedShrine)[0]);
  const [burningSec, setBurningSec] = useState(0);
  const [maxBurnSec, setMaxBurnSec] = useState(35);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [bannerTick, setBannerTick] = useState(0);
  const ribbonRef = useRef<HTMLDivElement | null>(null);

  const scrollRibbon = (dir: -1 | 1) => {
    ribbonRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  // Sync prayer text automatically when switching shrines!
  useEffect(() => {
    const pool = getShrineWishes(selectedShrine);
    setWishIdx(0);
    setWish(pool[0]);
    setBannerTick(0);
  }, [selectedShrine]);

  // Rotate left & right vertical prayer scrolls every 4.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setBannerTick((prev) => prev + 1);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (burningSec <= 0) return;
    const timer = setInterval(() => {
      setBurningSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [burningSec]);

  const currentTier = INCENSE_TIERS.find((t) => t.id === tier) ?? INCENSE_TIERS[1];
  const burnRatio = burningSec > 0 ? burningSec / maxBurnSec : 0;

  const handleOffer = async () => {
    if (submitting) return;
    setSubmitting(true);
    soundEngine.playTempleBell();
    try {
      await onOfferIncense({
        shrineId: selectedShrine.id,
        shrineName: selectedShrine.name,
        tier,
        paperCode: paperCode.trim() || `${selectedShrine.name}-匿名稿`,
        wish: wish.trim() || '祈求顺遂录用，三审全绿！',
        authorTag: authorTag.trim() || '匿名科研信众',
      });
      setMaxBurnSec(currentTier.durationSec);
      setBurningSec(currentTier.durationSec);
      setToast(`已向【${selectedShrine.title}】敬奉${currentTier.name}，功德 +${currentTier.merit}！`);
      setTimeout(() => setToast(null), 3600);
    } finally {
      setSubmitting(false);
    }
  };

  const shrineWishes = wishes.filter((w) => w.shrineId === selectedShrine.id).slice(0, 5);
  const displayWishes = shrineWishes.length > 0 ? shrineWishes : wishes.slice(0, 5);

  // Pure classical Chinese couplets for vertical silk screens (no awkward upright Latin letters!)
  const scrollFeed =
    selectedShrine.ladder === 'conference'
      ? CONFERENCE_VERTICAL_COUPLETS
      : JOURNAL_VERTICAL_COUPLETS;
  const leftMain = scrollFeed[bannerTick % scrollFeed.length];
  const leftSub = scrollFeed[(bannerTick + 2) % scrollFeed.length];
  const rightMain = scrollFeed[(bannerTick + 1) % scrollFeed.length];
  const rightSub = scrollFeed[(bannerTick + 3) % scrollFeed.length];

  const renderPrayerScreen = (
    side: 'left' | 'right',
    headerTitle: string,
    mainItem: { text: string; tag: string },
    subItem: { text: string; tag: string },
  ) => (
    <aside
      className={`fixed top-[164px] z-20 hidden flex-col items-center xl:flex ${
        side === 'left' ? 'left-4 2xl:left-8' : 'right-4 2xl:right-8'
      }`}
    >
      {/* Top ornate golden scroll beam */}
      <div className="flex w-44 items-center justify-between rounded-full bg-gradient-to-r from-[#8f6216] via-[#ffea9e] to-[#8f6216] px-1 py-1.5 shadow-[0_6px_20px_rgba(245,190,65,0.35)] 2xl:w-60">
        <span className="h-3 w-3 rounded-full bg-[#fff3c4] shadow" />
        <span className="h-3 w-3 rounded-full bg-[#fff3c4] shadow" />
      </div>

      {/* Grand Translucent Imperial Silk Prayer Screen (宽幅大殿祈福屏风) */}
      <div className="relative flex h-[min(500px,calc(100vh-255px))] w-40 flex-col justify-between overflow-hidden border-x-2 border-[#ffe28a]/55 bg-gradient-to-b from-[#691912]/82 via-[#4a110c]/86 to-[#691912]/82 px-3 py-4 shadow-[0_22px_55px_rgba(0,0,0,0.6)] backdrop-blur-xl 2xl:h-[min(540px,calc(100vh-255px))] 2xl:w-56 2xl:px-4">
        {/* Inner antique gold frame */}
        <div className="pointer-events-none absolute inset-2 border border-[#ffe28a]/30" />

        {/* Screen Header Plaque */}
        <div className="relative z-10 flex flex-col items-center border-b border-[#ffe28a]/30 pb-2.5 text-center">
          <span className="font-calligraphy text-2xl tracking-[0.22em] text-[#ffea9e] drop-shadow-[0_2px_8px_rgba(255,215,95,0.45)] 2xl:text-3xl">
            {headerTitle}
          </span>
          <span className="font-venue mt-0.5 text-[10px] tracking-wider text-[#f0d29c]">
            {selectedShrine.name} · 实时轮播
          </span>
        </div>

        {/* Dual Vertical Prayer Columns (一大一辅双列竖排，字号大气清晰) */}
        <div className="relative z-10 my-3 flex flex-1 items-center justify-center gap-3 overflow-hidden 2xl:gap-5">
          <button
            type="button"
            onClick={() => setWish(mainItem.text)}
            title="点击采纳此句祈祷语填入疏文"
            className="group flex h-full flex-col items-center justify-between rounded-xl border border-[#ffe28a]/25 bg-black/20 px-2.5 py-3 transition hover:border-[#ffe899] hover:bg-[#ffe28a]/12 cursor-pointer"
          >
            <span className="rounded bg-[#ffe28a]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#ffea9e]">
              上香
            </span>
            <p
              key={`${side}-main-${bannerTick}`}
              className="animate-scroll-fade writing-vertical-rl max-h-[340px] overflow-hidden text-[17px] font-bold leading-relaxed tracking-[0.16em] text-[#fff6dc] drop-shadow-[0_2px_10px_rgba(255,210,85,0.5)] 2xl:max-h-[375px] 2xl:text-[19px]"
            >
              {mainItem.text}
            </p>
            <span className="text-[10px] text-[#e6c468] opacity-85 group-hover:text-[#fff3cf]">
              采纳
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWish(subItem.text)}
            title="点击采纳此句祈祷语填入疏文"
            className="group hidden h-[92%] flex-col items-center justify-between rounded-xl border border-[#ffe28a]/18 bg-black/15 px-2 py-3 transition hover:border-[#ffe899] hover:bg-[#ffe28a]/10 2xl:flex cursor-pointer"
          >
            <span className="rounded bg-[#c83e37]/35 px-1.5 py-0.5 text-[10px] font-semibold text-[#ffd8cc]">
              心愿
            </span>
            <p
              key={`${side}-sub-${bannerTick}`}
              className="animate-scroll-fade writing-vertical-rl max-h-[325px] overflow-hidden text-[15px] font-medium leading-relaxed tracking-[0.14em] text-[#f3dfb8] opacity-90"
            >
              {subItem.text}
            </p>
            <span className="text-[10px] text-[#d9bc86] opacity-75 group-hover:text-[#ffea9e]">
              采纳
            </span>
          </button>
        </div>

        {/* Footer Seal & Live Dot */}
        <div className="relative z-10 flex items-center justify-between border-t border-[#ffe28a]/25 pt-2 text-[10px] text-[#e6cfa3]">
          <span className="inline-flex items-center gap-1.5 truncate">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ffe28a] shadow-[0_0_8px_#ffe28a]" />
            <span className="truncate">{mainItem.tag}</span>
          </span>
        </div>
      </div>

      {/* Bottom ornate golden scroll beam + twin crimson-gold tassels */}
      <div className="flex w-44 items-center justify-between rounded-full bg-gradient-to-r from-[#8f6216] via-[#ffea9e] to-[#8f6216] px-1 py-1.5 shadow-[0_6px_20px_rgba(245,190,65,0.35)] 2xl:w-60">
        <span className="h-3 w-3 rounded-full bg-[#fff3c4] shadow" />
        <span className="h-3 w-3 rounded-full bg-[#fff3c4] shadow" />
      </div>
      <div className="flex w-32 justify-between 2xl:w-44">
        <div className="h-8 w-1.5 rounded-b-full bg-gradient-to-b from-[#ffe28a] via-[#d13b32] to-[#8f1d17]" />
        <div className="h-10 w-1.5 rounded-b-full bg-gradient-to-b from-[#ffe28a] via-[#d13b32] to-[#8f1d17]" />
        <div className="h-8 w-1.5 rounded-b-full bg-gradient-to-b from-[#ffe28a] via-[#d13b32] to-[#8f1d17]" />
      </div>
    </aside>
  );

  return (
    <div className="relative space-y-4">
      {leftMain && leftSub && renderPrayerScreen('left', '大殿祈愿', leftMain, leftSub)}
      {rightMain && rightSub && renderPrayerScreen('right', '愿力上达', rightMain, rightSub)}
      {/* Sleek Horizontal Shrine Quick-Switch Ribbon with visible gold scrollbar + arrow buttons + mouse-wheel support */}
      <div className="glass-hud flex items-center gap-2 rounded-2xl px-3 py-2">
        <button
          type="button"
          onClick={onBackToCourtyard}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/12 px-3 py-1.5 text-xs font-semibold text-[#ffea9e] hover:bg-[#d4af37]/25 cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5" />
          返回双天梯
        </button>

        <div className="h-5 w-px shrink-0 bg-[#ffe28a]/25" />

        <button
          type="button"
          onClick={() => scrollRibbon(-1)}
          aria-label="向左滚动殿堂列表"
          className="shrink-0 rounded-lg border border-[#ffe28a]/25 bg-black/25 p-1 text-[#ffe699] hover:bg-[#ffe28a]/15 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          ref={ribbonRef}
          onWheel={(e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && ribbonRef.current) {
              e.preventDefault();
              ribbonRef.current.scrollLeft += e.deltaY;
            }
          }}
          className="shrine-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto pb-1.5 pt-0.5"
        >
          {(selectedShrine.ladder === 'conference'
            ? getSortedConferenceShrines(CONFERENCE_SHRINES, ccfddlMap)
            : [...JOURNAL_SHRINES].sort((a, b) => b.tier - a.tier)
          ).map((shrine) => {
              const active = shrine.id === selectedShrine.id;
              const isConf = shrine.ladder === 'conference' && shrine.tier < 33;
              const ddl = isConf ? getShortDdlBadge(ccfddlMap[shrine.id]) : null;
              return (
                <button
                  key={shrine.id}
                  type="button"
                  onClick={() => onSelectShrine(shrine)}
                  className={`font-venue inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#c83e37] to-[#9c2822] text-[#fff8e8] shadow'
                      : 'text-[#e6d5b8] hover:bg-[#ffe28a]/12 hover:text-[#ffea9e]'
                  }`}
                >
                  <span>
                    {isConf ? `CCF-${getConferenceRankTag(shrine)}` : `${shrine.tier}重`} · {shrine.name}
                  </span>
                  {ddl && (
                    <span
                      className={`rounded px-1 py-0.2 text-[10px] font-bold ${
                        ddl.status === 'urgent'
                          ? 'bg-[#e03528] text-white'
                          : 'bg-white/12 text-[#ffe699]'
                      }`}
                    >
                      {ddl.label}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        <button
          type="button"
          onClick={() => scrollRibbon(1)}
          aria-label="向右滚动殿堂列表"
          className="shrink-0 rounded-lg border border-[#ffe28a]/25 bg-black/25 p-1 text-[#ffe699] hover:bg-[#ffe28a]/15 cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Main 3D Censer + Translucent Wish Panel */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Interactive 3D Bronze Censer */}
        <div className="glass-hud relative flex flex-col items-center justify-between overflow-hidden rounded-3xl p-6 lg:col-span-5">
          <div className="w-full text-center">
            <span className="inline-block rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-0.5 text-[11px] text-[#f5d77f]">
              {selectedShrine.badge}
            </span>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <span className="font-calligraphy text-3xl tracking-widest text-[#f5d77f]">
                第{selectedShrine.tier}重天
              </span>
              <span className="font-venue rounded-xl border border-[#ffe28a]/45 bg-[#ffe28a]/14 px-3 py-0.5 text-xl font-bold tracking-wider text-[#fff6dc] shadow-inner sm:text-2xl">
                {selectedShrine.name}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#cbb99b]">
              供奉：{selectedShrine.deity} · 香火{' '}
              <strong className="text-[#ffe699]">
                {(shrineCounts[selectedShrine.id] ?? selectedShrine.baseIncense).toLocaleString()}
              </strong>
            </p>
            <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#d4af37]/25 bg-black/35 px-3 py-1 text-[11px] text-[#e6c468]">
              <Clock className="h-3 w-3 shrink-0" />
              <span>
                {formatCcfddlCountdown(ccfddlMap[selectedShrine.id]) ||
                  formatCountdown(selectedShrine.nextDeadline) ||
                  selectedShrine.deadlineLabel}
              </span>
            </div>

            {/* Live CCFDDL Metadata Pill (Acceptance Rate, Venue City & Attribution Link to ccfddl.top) */}
            {ccfddlMap[selectedShrine.id] && (
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-[10.5px] text-[#d8c29d]">
                {ccfddlMap[selectedShrine.id].acceptRate && (
                  <span className="rounded-md border border-[#ffe28a]/25 bg-[#ffe28a]/10 px-2 py-0.5 text-[#ffe89e]">
                    录用率 {ccfddlMap[selectedShrine.id].acceptRate}
                  </span>
                )}
                {ccfddlMap[selectedShrine.id].place && (
                  <span className="max-w-[190px] truncate text-[#d4bc94]">
                    {ccfddlMap[selectedShrine.id].place}
                  </span>
                )}
                <a
                  href="https://ccfddl.top/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-[#f0c96b] underline-offset-2 hover:text-[#fff2bd] hover:underline"
                  title="实时截稿与录用率数据由 ccfddl.top 提供"
                >
                  <span>ccfddl.top</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            )}
          </div>

          <div className="w-full">
            <IncenseCenser3D tier={tier} burningRatio={burnRatio} />
          </div>

          <div className="w-full text-center">
            {burningSec > 0 ? (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[#f5d77f]">
                  <span>青烟袅袅 · 愿力上达诸神</span>
                  <span>剩余 {burningSec}s</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#c83e37] to-[#f5d77f] transition-all duration-1000"
                    style={{ width: `${Math.max(4, burnRatio * 100)}%` }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#a5957b]">
                盛唐双龙耳青铜宝鼎 · 点击右侧点香即燃三柱山字香
              </p>
            )}
          </div>
        </div>

        {/* Right: Offering Controls & Recent Shrine Wishes */}
        <div className="glass-hud flex flex-col justify-between rounded-3xl p-6 lg:col-span-7">
          <div className="space-y-4">
            <p className="rounded-xl border border-[#d4af37]/15 bg-black/25 px-3.5 py-2 text-xs leading-relaxed text-[#d9c9ad]">
              <strong className="text-[#f5d77f]">殿堂庇佑：</strong>
              {selectedShrine.blessing}
            </p>

            <div>
              <label className="mb-2 block text-xs font-semibold tracking-wider text-[#f5d77f]">
                一、敬选香品
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {INCENSE_TIERS.map((item) => {
                  const selected = tier === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTier(item.id)}
                      className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                        selected
                          ? 'border-[#f5d77f] bg-[#d4af37]/16 shadow-lg shadow-[#d4af37]/10'
                          : 'border-white/10 bg-black/30 hover:border-[#d4af37]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#f7e7c4]">{item.name}</span>
                        <span className="text-[11px] text-[#f5d77f]">+{item.merit}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#a5957b]">{item.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#cbb99b]">
                  论文代号（保护双盲）
                </label>
                <input
                  type="text"
                  value={paperCode}
                  onChange={(e) => setPaperCode(e.target.value)}
                  placeholder="如 Paper #3421 或 MyNet"
                  maxLength={32}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-black/40 px-3.5 py-2 text-sm text-[#f6e8cc] placeholder-[#756754] focus:border-[#f5d77f] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#cbb99b]">信众道号（匿名）</label>
                <input
                  type="text"
                  value={authorTag}
                  onChange={(e) => setAuthorTag(e.target.value)}
                  placeholder="如 海淀炼丹师 / 匿名博士生"
                  maxLength={24}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-black/40 px-3.5 py-2 text-sm text-[#f6e8cc] placeholder-[#756754] focus:border-[#f5d77f] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs text-[#cbb99b]">二、手书祈福疏文</label>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (wishIdx + 1) % shrineWishesPool.length;
                    setWishIdx(nextIdx);
                    setWish(shrineWishesPool[nextIdx]);
                  }}
                  className="text-xs text-[#f5d77f] hover:underline cursor-pointer"
                >
                  换一句 {selectedShrine.name} 专属祷词 ({wishIdx + 1}/{shrineWishesPool.length})
                </button>
              </div>
              <textarea
                rows={2}
                value={wish}
                onChange={(e) => setWish(e.target.value)}
                maxLength={120}
                className="w-full resize-none rounded-xl border border-[#d4af37]/25 bg-black/40 px-3.5 py-2 text-sm text-[#f6e8cc] placeholder-[#756754] focus:border-[#f5d77f] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleOffer}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#b52f28] via-[#d1433a] to-[#a93226] px-5 py-3 text-base font-bold tracking-widest text-[#fbf4e4] shadow-xl shadow-[#c83e37]/30 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              <Flame className="h-5 w-5 text-[#ffcf5c]" />
              {submitting ? '正在焚香上达...' : `诚心点香 · 敬奉${selectedShrine.name}`}
            </button>

            {toast && (
              <div className="rounded-xl border border-[#f5d77f]/45 bg-[#d4af37]/15 px-3.5 py-2 text-center text-xs text-[#f7e7c4]">
                {toast}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-[#d4af37]/15 pt-3.5">
            <div className="mb-2 flex items-center justify-between text-xs text-[#b5a489]">
              <span className="flex items-center gap-1.5">
                <Send className="h-3.5 w-3.5 text-[#d4af37]" />
                本殿最新香火疏文
              </span>
              <span>实时同步</span>
            </div>
            <div className="max-h-36 space-y-2 overflow-y-auto pr-1">
              {displayWishes.map((w) => (
                <div
                  key={w.id}
                  className="rounded-xl border border-white/8 bg-black/35 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#9e8f77]">
                    <span>
                      <strong className="text-[#f5d77f]">{w.authorTag}</strong> · [{w.paperCode}]
                    </span>
                    <span className="text-[#f38b82]">{w.shrineName}</span>
                  </div>
                  <p className="mt-0.5 text-[#efe5d1]">{w.wish}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
