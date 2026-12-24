import { useEffect, useRef, useState } from 'react';
import { Flame, Clock, Send, Compass, ChevronLeft, ChevronRight, ExternalLink, GraduationCap, Landmark } from 'lucide-react';
import { getShrineWishes, INCENSE_TIERS, CONFERENCE_SHRINES, JOURNAL_SHRINES, SPECIAL_SHRINES } from '../data/shrines';
import {
  formatCcfddlCountdown,
  getConferenceRankTag,
  getShortDdlBadge,
  getSortedConferenceShrines,
  type CcfddlConference,
} from '../lib/ccfddl';
import {
  getEnglishShrineWishes,
  localizeShortVenueName,
  localizeShrineMeta,
  localizeVenueName,
  localizeWishRecord,
  useLang,
} from '../lib/i18n';
import { soundEngine } from '../lib/sound';
import { DynamicPilgrimCrowd } from './DynamicPilgrimCrowd';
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
  onOpenForumForShrine?: (shrine: Shrine) => void;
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

const CONFERENCE_EN_COUPLETS = [
  { text: 'Three green scores without a flaw — sail straight to the Main Conference!', tag: 'Top-Venue · Oral Prayer' },
  { text: 'Airtight ablations & clear insights — beat every baseline across the board!', tag: 'SOTA · Experiment Guard' },
  { text: 'Merciful Reviewer #2 — raise the score after our earnest Rebuttal!', tag: 'Rebuttal · Comeback Prayer' },
  { text: 'Steady GPUs through the night — clean convergence by morning light!', tag: 'Compute · Zero OOM' },
];

const JOURNAL_EN_COUPLETS = [
  { text: 'Swift editorial assignment — no more months stuck in With Editor!', tag: 'Fast-Track · Editorial' },
  { text: 'Gentle peer reviews — polish a few lines for Immediate Acceptance!', tag: 'Minor Rev · Direct Accept' },
  { text: 'Thorough revision tables clear every doubt — Round 2 brings Victory!', tag: 'Revision · Triumph' },
  { text: 'Timeless flagship journal article — smooth publication & graduation!', tag: 'Top Journal · Milestone' },
];

const GRAD_VERTICAL_COUPLETS = [
  { text: '查重一次低飘过，导师颔首喜签字', tag: '毕业护法 · 定稿愿' },
  { text: '双盲外审逢伯乐，三优高分定乾坤', tag: '盲审全优 · 顺遂愿' },
  { text: '答辩台上从容对，全票通过授学位', tag: '答辩稳过 · 圆满愿' },
  { text: '数年寒窗终硕果，盛夏拨穗领双证', tag: '零延毕业 · 飞升愿' },
];

const NSFC_VERTICAL_COUPLETS = [
  { text: '科学问题凝精粹，立项依据动群贤', tag: '本子护法 · 妙笔愿' },
  { text: '五审全优强力荐，高分直上会评堂', tag: '函评全A · 上会愿' },
  { text: '青基面上皆得中，八月放榜喜报传', tag: '金秋立项 · 高中愿' },
  { text: '科研粮草足四载，潜心攻关铸大成', tag: '经费落袋 · 丰收愿' },
];

const GRAD_EN_COUPLETS = [
  { text: 'Plagiarism check under 2% — advisor signs off with a warm smile!', tag: 'Thesis · Clean Pass' },
  { text: 'All-A blind external reviews — zero major rewrites, zero delay!', tag: 'Blind Review · AAA' },
  { text: 'Confident oral defense — unanimous committee vote for your degree!', tag: 'Defense · Graduated' },
  { text: 'Years of hard work crowned in summer — diploma & degree in hand!', tag: 'Milestone · On Time' },
];

const NSFC_EN_COUPLETS = [
  { text: 'Crisp scientific questions & solid roadmap — reviewers love every page!', tag: 'Proposal · Excellence' },
  { text: 'All-A mail review scores — strongly championed onto the funding panel!', tag: 'Mail Review · All-A' },
  { text: 'Youth & General grants approved — August announcement brings full funding!', tag: 'NSFC · Grant Funded' },
  { text: 'Four years of abundant research funding — breakthrough discoveries ahead!', tag: 'Funding · Approved' },
];

function formatCountdown(iso?: string, isEn = false): string | null {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return isEn ? 'Deadline Passed / In Review' : '截稿将至 / 审稿进行中';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  return isEn ? `DDL in ${days}d ${hours}h` : `距截稿 ${days} 天 ${hours} 小时`;
}

const INCENSE_TIERS_EN: Record<IncenseTierId, { name: string; subtitle: string }> = {
  qing: { name: 'Pure Incense', subtitle: 'Zero compile errors, stable training runs' },
  gao: { name: 'High Incense', subtitle: 'Borderline comeback & Rebuttal victory' },
  jin: { name: 'Cyber Gold', subtitle: 'Direct Accept / Spotlight / Oral glory' },
};

export function ShrineHall({
  selectedShrine,
  onSelectShrine,
  onBackToCourtyard,
  shrineCounts,
  wishes,
  ccfddlMap = {},
  onOfferIncense,
  onOpenForumForShrine,
}: ShrineHallProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';
  const shrineMeta = localizeShrineMeta(selectedShrine, lang);
  const shrineDisplayName = localizeVenueName(selectedShrine.name, lang);
  const shrineShortName = localizeShortVenueName(selectedShrine.name, lang);

  const [tier, setTier] = useState<IncenseTierId>('gao');
  const [paperCode, setPaperCode] = useState('');
  const [authorTag, setAuthorTag] = useState('');
  const shrineWishesPool = isEn
    ? getEnglishShrineWishes(selectedShrine)
    : getShrineWishes(selectedShrine);
  const [wishIdx, setWishIdx] = useState(0);
  const [wishDirty, setWishDirty] = useState(false);
  const [wish, setWish] = useState(() =>
    (isEn ? getEnglishShrineWishes(selectedShrine) : getShrineWishes(selectedShrine))[0],
  );
  const prevShrineIdRef = useRef(selectedShrine.id);
  const [burningSec, setBurningSec] = useState(0);
  const [maxBurnSec, setMaxBurnSec] = useState(35);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [bannerTick, setBannerTick] = useState(0);
  const ribbonRef = useRef<HTMLDivElement | null>(null);

  const scrollRibbon = (dir: -1 | 1) => {
    ribbonRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  // Sync preset prayer text when switching shrines; on language switch, preserve user's unsaved custom draft!
  useEffect(() => {
    const pool = isEn ? getEnglishShrineWishes(selectedShrine) : getShrineWishes(selectedShrine);
    const shrineChanged = prevShrineIdRef.current !== selectedShrine.id;
    prevShrineIdRef.current = selectedShrine.id;
    if (shrineChanged) {
      setWishIdx(0);
      setWishDirty(false);
      setWish(pool[0]);
      setBannerTick(0);
    } else if (!wishDirty) {
      setWish(pool[wishIdx % pool.length] ?? pool[0]);
    }
  }, [selectedShrine, isEn, wishDirty, wishIdx]);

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
        paperCode:
          paperCode.trim() ||
          (isEn ? `${shrineDisplayName}-Anon` : `${selectedShrine.name}-匿名稿`),
        wish:
          wish.trim() ||
          (isEn ? 'Praying for smooth review & clear Acceptance!' : '祈求顺遂录用，三审全绿！'),
        authorTag: authorTag.trim() || (isEn ? 'Anon Researcher' : '匿名科研信众'),
      });
      setMaxBurnSec(currentTier.durationSec);
      setBurningSec(currentTier.durationSec);
      setToast(
        isEn
          ? `Offered ${INCENSE_TIERS_EN[tier].name} at [${shrineDisplayName}] · Merit +${currentTier.merit}!`
          : `已向【${selectedShrine.title}】敬奉${currentTier.name}，功德 +${currentTier.merit}！`,
      );
      setTimeout(() => setToast(null), 3600);
    } finally {
      setSubmitting(false);
    }
  };

  const shrineWishes = wishes.filter((w) => w.shrineId === selectedShrine.id).slice(0, 5);
  const displayWishes = (shrineWishes.length > 0 ? shrineWishes : wishes.slice(0, 5)).map((w) =>
    localizeWishRecord(w, lang),
  );

  const scrollFeed =
    selectedShrine.id === 'special-grad'
      ? isEn
        ? GRAD_EN_COUPLETS
        : GRAD_VERTICAL_COUPLETS
      : selectedShrine.id === 'special-nsfc'
        ? isEn
          ? NSFC_EN_COUPLETS
          : NSFC_VERTICAL_COUPLETS
        : isEn
          ? selectedShrine.ladder === 'conference'
            ? CONFERENCE_EN_COUPLETS
            : JOURNAL_EN_COUPLETS
          : selectedShrine.ladder === 'conference'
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
      className={`fixed top-[172px] z-20 hidden flex-col items-center 2xl:flex ${
        side === 'left' ? 'left-5' : 'right-5'
      }`}
    >
      {/* Top ornate golden scroll beam */}
      <div className="flex w-52 items-center justify-between rounded-full bg-gradient-to-r from-[#8f6216] via-[#ffea9e] to-[#8f6216] px-1 py-1.5 shadow-[0_6px_20px_rgba(245,190,65,0.35)]">
        <span className="h-3 w-3 rounded-full bg-[#fff3c4] shadow" />
        <span className="h-3 w-3 rounded-full bg-[#fff3c4] shadow" />
      </div>

      {/* Grand Translucent Imperial Silk Prayer Screen (宽幅大殿祈福屏风) */}
      <div className="relative flex h-[min(520px,calc(100vh-260px))] w-48 flex-col justify-between overflow-hidden border-x-2 border-[#ffe28a]/55 bg-gradient-to-b from-[#691912]/84 via-[#4a110c]/88 to-[#691912]/84 px-3.5 py-4 shadow-[0_22px_55px_rgba(0,0,0,0.6)] backdrop-blur-xl">
        {/* Inner antique gold frame */}
        <div className="pointer-events-none absolute inset-2 border border-[#ffe28a]/30" />

        {/* Screen Header Plaque */}
        <div className="relative z-10 flex flex-col items-center border-b border-[#ffe28a]/30 pb-2 text-center">
          <span
            className={
              isEn
                ? 'font-venue-display text-sm font-extrabold tracking-wider text-[#ffea9e]'
                : 'font-calligraphy text-2xl tracking-[0.22em] text-[#ffea9e] drop-shadow-[0_2px_8px_rgba(255,215,95,0.45)]'
            }
          >
            {headerTitle}
          </span>
          <span className="font-venue mt-0.5 max-w-full truncate text-[10px] tracking-wider text-[#f0d29c]">
            {shrineShortName} · {isEn ? 'Click to Use' : '实时轮播'}
          </span>
        </div>

        {/* Prayer Content: Two Balanced Stacked Cards in EN mode, Traditional Vertical Couplets in ZH mode */}
        {isEn ? (
          <div className="relative z-10 my-2.5 flex flex-1 flex-col justify-center gap-2.5 overflow-hidden w-full">
            {[
              { label: 'BLESSING I', item: mainItem, keySuffix: 'm' },
              { label: 'BLESSING II', item: subItem, keySuffix: 's' },
            ].map(({ label, item, keySuffix }) => (
              <button
                key={`${side}-${keySuffix}`}
                type="button"
                onClick={() => setWish(item.text)}
                className="group flex flex-1 flex-col items-center justify-between rounded-xl border border-[#ffe28a]/25 bg-black/28 p-2.5 text-center transition hover:border-[#ffe899] hover:bg-[#ffe28a]/12 cursor-pointer"
              >
                <span className="rounded bg-[#ffe28a]/20 px-2 py-0.5 text-[9.5px] font-bold tracking-wider text-[#ffea9e]">
                  {label}
                </span>
                <p
                  key={`${side}-en-${keySuffix}-${bannerTick}`}
                  className="animate-scroll-fade my-1.5 line-clamp-4 font-serif text-[11.5px] font-semibold italic leading-snug text-[#fff6dc]"
                >
                  “{item.text}”
                </p>
                <span className="text-[9.5px] font-semibold text-[#e6c468] group-hover:text-[#fff3cf]">
                  Adopt Prayer →
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="relative z-10 my-3 flex flex-1 items-center justify-center gap-3.5 overflow-hidden">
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
                className="animate-scroll-fade writing-vertical-rl max-h-[345px] overflow-hidden text-[17px] font-bold leading-relaxed tracking-[0.16em] text-[#fff6dc] drop-shadow-[0_2px_10px_rgba(255,210,85,0.5)]"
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
              className="group flex h-[92%] flex-col items-center justify-between rounded-xl border border-[#ffe28a]/18 bg-black/15 px-2 py-3 transition hover:border-[#ffe899] hover:bg-[#ffe28a]/10 cursor-pointer"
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
        )}

        {/* Footer Seal & Live Dot */}
        <div className="relative z-10 flex items-center justify-between border-t border-[#ffe28a]/25 pt-2 text-[10px] text-[#e6cfa3]">
          <span className="inline-flex items-center gap-1.5 truncate">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ffe28a] shadow-[0_0_8px_#ffe28a]" />
            <span className="truncate">{mainItem.tag}</span>
          </span>
        </div>
      </div>

      {/* Bottom ornate golden scroll beam + twin crimson-gold tassels */}
      <div className="flex w-52 items-center justify-between rounded-full bg-gradient-to-r from-[#8f6216] via-[#ffea9e] to-[#8f6216] px-1 py-1.5 shadow-[0_6px_20px_rgba(245,190,65,0.35)]">
        <span className="h-3 w-3 rounded-full bg-[#fff3c4] shadow" />
        <span className="h-3 w-3 rounded-full bg-[#fff3c4] shadow" />
      </div>
      <div className="flex w-36 justify-between">
        <div className="h-8 w-1.5 rounded-b-full bg-gradient-to-b from-[#ffe28a] via-[#d13b32] to-[#8f1d17]" />
        <div className="h-10 w-1.5 rounded-b-full bg-gradient-to-b from-[#ffe28a] via-[#d13b32] to-[#8f1d17]" />
        <div className="h-8 w-1.5 rounded-b-full bg-gradient-to-b from-[#ffe28a] via-[#d13b32] to-[#8f1d17]" />
      </div>
    </aside>
  );

  return (
    <div className="relative space-y-4">
      {leftMain &&
        leftSub &&
        renderPrayerScreen('left', isEn ? 'TEMPLE PRAYERS' : '大殿祈愿', leftMain, leftSub)}
      {rightMain &&
        rightSub &&
        renderPrayerScreen('right', isEn ? 'DIVINE BLESSING' : '愿力上达', rightMain, rightSub)}
      {/* Sleek Horizontal Shrine Quick-Switch Ribbon */}
      <div className="glass-hud flex items-center gap-2 rounded-2xl px-3 py-2">
        <button
          type="button"
          onClick={onBackToCourtyard}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/12 px-3 py-1.5 text-xs font-semibold text-[#ffea9e] hover:bg-[#d4af37]/25 cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5" />
          {isEn ? 'Back to Stairs' : '返回双天梯'}
        </button>

        <div className="h-5 w-px shrink-0 bg-[#ffe28a]/25" />

        {/* Quick-Switch Sanctuary Category Pills: 毕业神殿 | 国自然神殿 | 顶会殿 | 顶刊殿 */}
        <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[#ffe28a]/25 bg-black/30 p-0.5 text-xs">
          {SPECIAL_SHRINES.map((sp) => {
            const isGrad = sp.id === 'special-grad';
            const Icon = isGrad ? GraduationCap : Landmark;
            const active = selectedShrine.id === sp.id;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => onSelectShrine(sp)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#d43224] to-[#9e1c12] text-[#fff8e8] shadow'
                    : 'text-[#ffe699] hover:bg-[#ffe28a]/15 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>
                  {isGrad
                    ? isEn
                      ? 'Graduation'
                      : '毕业神殿'
                    : isEn
                      ? 'NSFC Grant'
                      : '国自然神殿'}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              if (selectedShrine.ladder !== 'conference') {
                onSelectShrine(
                  CONFERENCE_SHRINES.find((s) => s.id === 'conf-cvpr') ?? CONFERENCE_SHRINES[0],
                );
              }
            }}
            className={`rounded-lg px-2.5 py-1 font-bold transition cursor-pointer ${
              selectedShrine.ladder === 'conference'
                ? 'bg-[#b82d23] text-[#fff8e8]'
                : 'text-[#dec79e] hover:text-white'
            }`}
          >
            {isEn ? 'Conferences' : '顶会殿'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (selectedShrine.ladder !== 'journal') {
                onSelectShrine(
                  JOURNAL_SHRINES.find((s) => s.id === 'jour-tpami') ?? JOURNAL_SHRINES[0],
                );
              }
            }}
            className={`rounded-lg px-2.5 py-1 font-bold transition cursor-pointer ${
              selectedShrine.ladder === 'journal'
                ? 'bg-[#1b6e56] text-[#f2fff9]'
                : 'text-[#dec79e] hover:text-white'
            }`}
          >
            {isEn ? 'Journals' : '顶刊殿'}
          </button>
        </div>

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
          {(selectedShrine.ladder === 'special'
            ? [...SPECIAL_SHRINES, ...getSortedConferenceShrines(CONFERENCE_SHRINES, ccfddlMap).slice(0, 12)]
            : selectedShrine.ladder === 'conference'
              ? getSortedConferenceShrines(CONFERENCE_SHRINES, ccfddlMap)
              : [...JOURNAL_SHRINES].sort((a, b) => b.tier - a.tier)
          ).map((shrine) => {
              const active = shrine.id === selectedShrine.id;
              const isSpecial = shrine.ladder === 'special';
              const isConf = shrine.ladder === 'conference' && shrine.tier < 33;
              const ddl = isConf ? getShortDdlBadge(ccfddlMap[shrine.id], lang) : null;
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
                    {isSpecial
                      ? isEn
                        ? 'Supreme'
                        : '镇寺'
                      : isConf
                        ? `CCF-${getConferenceRankTag(shrine)}`
                        : isEn
                          ? `T${shrine.tier}`
                          : `${shrine.tier}重`}{' '}
                    · {localizeVenueName(shrine.name, lang)}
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
              {shrineMeta.badge}
            </span>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <span className={isEn ? 'font-venue-display text-2xl font-extrabold text-[#f5d77f]' : 'font-calligraphy text-3xl tracking-widest text-[#f5d77f]'}>
                {selectedShrine.ladder === 'special'
                  ? isEn
                    ? 'Supreme Sanctuary'
                    : '镇寺圣殿'
                  : isEn
                    ? `Tier ${selectedShrine.tier}`
                    : `第${selectedShrine.tier}重天`}
              </span>
              <span className="font-venue rounded-xl border border-[#ffe28a]/45 bg-[#ffe28a]/14 px-3 py-0.5 text-xl font-bold tracking-wider text-[#fff6dc] shadow-inner sm:text-2xl">
                {shrineDisplayName}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#cbb99b]">
              {isEn ? 'Guardian: ' : '供奉：'}
              {shrineMeta.deity} · {isEn ? 'Incense ' : '香火 '}
              <strong className="text-[#ffe699]">
                {(shrineCounts[selectedShrine.id] ?? selectedShrine.baseIncense).toLocaleString()}
              </strong>
            </p>
            <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#d4af37]/25 bg-black/35 px-3 py-1 text-[11px] text-[#e6c468]">
              <Clock className="h-3 w-3 shrink-0" />
              <span>
                {formatCcfddlCountdown(ccfddlMap[selectedShrine.id], lang) ||
                  formatCountdown(selectedShrine.nextDeadline, isEn) ||
                  shrineMeta.deadlineLabel}
              </span>
            </div>

            {/* Live CCFDDL Metadata Pill */}
            {ccfddlMap[selectedShrine.id] && (
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-[10.5px] text-[#d8c29d]">
                {ccfddlMap[selectedShrine.id].acceptRate && (
                  <span className="rounded-md border border-[#ffe28a]/25 bg-[#ffe28a]/10 px-2 py-0.5 text-[#ffe89e]">
                    {isEn ? 'Accept Rate ' : '录用率 '}
                    {ccfddlMap[selectedShrine.id].acceptRate}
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
                  title={isEn ? 'Live deadlines & acceptance rates powered by ccfddl.top' : '实时截稿与录用率数据由 ccfddl.top 提供'}
                >
                  <span>ccfddl.top</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            )}
          </div>

          <div className="relative w-full">
            {/* Upper Cloud Guardians inside the Shrine Hall: Kind AC (left) & Pacified Reviewer #2 (right) */}
            <div className="pointer-events-none absolute left-0 top-1 z-20 hidden flex-col items-center sm:flex">
              <img
                src={`${import.meta.env.BASE_URL}reviewer-ac.png`}
                alt={isEn ? 'Kind AC' : '慈悲主审'}
                draggable={false}
                className="animate-reviewer-bob h-[78px] w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]"
              />
              <span className="-mt-1 rounded-full border border-[#ffe28a]/50 bg-black/55 px-2 py-0.2 text-[9.5px] font-bold text-[#ffe89e]">
                {isEn ? 'Kind AC' : '慈悲主审'}
              </span>
            </div>

            <div className="pointer-events-none absolute right-0 top-1 z-20 hidden flex-col items-center sm:flex">
              <img
                src={`${import.meta.env.BASE_URL}reviewer-two.png`}
                alt={isEn ? 'Pacified R2' : '二审护法'}
                draggable={false}
                style={{ animationDelay: '-2s' }}
                className="animate-reviewer-bob h-[82px] w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]"
              />
              <span className="-mt-1 rounded-full border border-[#ffe28a]/50 bg-black/55 px-2 py-0.2 text-[9.5px] font-bold text-[#ffb4a8]">
                {burningSec > 0
                  ? isEn
                    ? 'R2 Pacified!'
                    : 'R2 已感化'
                  : 'Reviewer #2'}
              </span>
            </div>

            <IncenseCenser3D tier={tier} burningRatio={burnRatio} />

            {/* Live Stream of Diverse Visiting Scholars Bowing & Offering Incense */}
            <DynamicPilgrimCrowd wishes={wishes} compact />
          </div>

          <div className="w-full text-center">
            {burningSec > 0 ? (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[#f5d77f]">
                  <span>{isEn ? 'Incense Burning · Prayers Ascending' : '青烟袅袅 · 愿力上达诸神'}</span>
                  <span>{isEn ? `${burningSec}s left` : `剩余 ${burningSec}s`}</span>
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
                {isEn
                  ? 'Imperial Twin-Dragon Bronze Censer · Offer 3 Mountain-Shaped Incense Sticks'
                  : '盛唐双龙耳青铜宝鼎 · 点击右侧点香即燃三柱山字香'}
              </p>
            )}
          </div>
        </div>

        {/* Right: Offering Controls & Recent Shrine Wishes */}
        <div className="glass-hud flex flex-col justify-between rounded-3xl p-6 lg:col-span-7">
          <div className="space-y-4">
            <p className="rounded-xl border border-[#d4af37]/15 bg-black/25 px-3.5 py-2 text-xs leading-relaxed text-[#d9c9ad]">
              <strong className="text-[#f5d77f]">{isEn ? 'Sanctuary Blessing: ' : '殿堂庇佑：'}</strong>
              {shrineMeta.blessing}
            </p>

            <div>
              <label className="mb-2 block text-xs font-semibold tracking-wider text-[#f5d77f]">
                {isEn ? '1. Choose Incense Offering' : '一、敬选香品'}
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {INCENSE_TIERS.map((item) => {
                  const selected = tier === item.id;
                  const enTier = INCENSE_TIERS_EN[item.id];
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
                        <span className="text-sm font-bold text-[#f7e7c4]">
                          {isEn ? enTier.name : item.name}
                        </span>
                        <span className="text-[11px] text-[#f5d77f]">+{item.merit}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#a5957b]">
                        {isEn ? enTier.subtitle : item.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#cbb99b]">
                  {isEn ? 'Paper Alias (Double-Blind Safe)' : '论文代号（保护双盲）'}
                </label>
                <input
                  type="text"
                  value={paperCode}
                  onChange={(e) => setPaperCode(e.target.value)}
                  placeholder={isEn ? 'e.g. Paper #3421 or MyNet' : '如 Paper #3421 或 MyNet'}
                  maxLength={32}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-black/40 px-3.5 py-2 text-sm text-[#f6e8cc] placeholder-[#756754] focus:border-[#f5d77f] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#cbb99b]">
                  {isEn ? 'Scholar Alias (Anonymous)' : '信众道号（匿名）'}
                </label>
                <input
                  type="text"
                  value={authorTag}
                  onChange={(e) => setAuthorTag(e.target.value)}
                  placeholder={isEn ? 'e.g. GPU Alchemist / Anon PhD' : '如 海淀炼丹师 / 匿名博士生'}
                  maxLength={24}
                  className="w-full rounded-xl border border-[#d4af37]/25 bg-black/40 px-3.5 py-2 text-sm text-[#f6e8cc] placeholder-[#756754] focus:border-[#f5d77f] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs text-[#cbb99b]">
                  {isEn ? '2. Submission Prayer' : '二、手书祈福疏文'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (wishIdx + 1) % shrineWishesPool.length;
                    setWishIdx(nextIdx);
                    setWishDirty(false);
                    setWish(shrineWishesPool[nextIdx]);
                  }}
                  className="text-xs text-[#f5d77f] hover:underline cursor-pointer"
                >
                  {isEn
                    ? `Switch ${shrineShortName} Prayer (${wishIdx + 1}/${shrineWishesPool.length})`
                    : `换一句 ${selectedShrine.name} 专属祷词 (${wishIdx + 1}/${shrineWishesPool.length})`}
                </button>
              </div>
              <textarea
                rows={2}
                value={wish}
                onChange={(e) => {
                  setWish(e.target.value);
                  setWishDirty(true);
                }}
                maxLength={160}
                className="w-full resize-none rounded-xl border border-[#d4af37]/25 bg-black/40 px-3.5 py-2 text-sm text-[#f6e8cc] placeholder-[#756754] focus:border-[#f5d77f] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleOffer}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#b52f28] via-[#d1433a] to-[#a93226] px-5 py-3 text-base font-bold tracking-wider text-[#fbf4e4] shadow-xl shadow-[#c83e37]/30 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              <Flame className="h-5 w-5 shrink-0 text-[#ffcf5c]" />
              <span className="truncate">
                {submitting
                  ? isEn
                    ? 'Lighting Incense...'
                    : '正在焚香上达...'
                  : isEn
                    ? `Light Incense · Pray at ${shrineShortName}`
                    : `诚心点香 · 敬奉${selectedShrine.name}`}
              </span>
            </button>

            {toast && (
              <div className="rounded-xl border border-[#f5d77f]/45 bg-[#d4af37]/15 px-3.5 py-2 text-center text-xs text-[#f7e7c4]">
                {toast}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-[#d4af37]/15 pt-3.5">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[#b5a489]">
              <span className="flex items-center gap-1.5">
                <Send className="h-3.5 w-3.5 text-[#d4af37]" />
                {isEn ? 'Recent Shrine Prayers' : '本殿最新香火疏文'}
              </span>
              {onOpenForumForShrine ? (
                <button
                  type="button"
                  onClick={() => onOpenForumForShrine(selectedShrine)}
                  className="rounded-lg border border-[#ffe28a]/35 bg-[#ffe28a]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#ffea9e] transition hover:bg-[#ffe28a]/22 cursor-pointer"
                >
                  {isEn ? `Open ${shrineShortName} Forum →` : `进入${shrineShortName}论道区 →`}
                </button>
              ) : (
                <span>{isEn ? 'Live Sync' : '实时同步'}</span>
              )}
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
