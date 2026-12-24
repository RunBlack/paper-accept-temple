import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Flame,
  GraduationCap,
  Landmark,
  MessageSquarePlus,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { drawShrineFortune } from '../data/fortunes';
import { CONFERENCE_SHRINES, JOURNAL_SHRINES, SPECIAL_SHRINES } from '../data/shrines';
import {
  getConferenceRankTag,
  getShortDdlBadge,
  getSortedConferenceShrines,
  type CcfddlConference,
} from '../lib/ccfddl';
import {
  localizeFortune,
  localizeFortuneGrade,
  localizeShortVenueName,
  localizeShrineMeta,
  localizeVenueName,
  useLang,
} from '../lib/i18n';
import { generateFortunePosterBlob } from '../lib/poster';
import { soundEngine } from '../lib/sound';
import type { Fortune, ForumAttachmentCard, OracleIntentId, Shrine } from '../types';

export type DivinationPhase = 'idle' | 'shaking' | 'dropping' | 'revealed';

const LazyFortuneTube3D = lazy(() => import('./FortuneTube3D'));

interface FortuneHallProps {
  selectedShrine: Shrine;
  onSelectShrine: (shrine: Shrine) => void;
  onBackToCourtyard: () => void;
  ccfddlMap?: Record<string, CcfddlConference>;
  onMeritEarned: (delta: number) => void;
  onShareToForum?: (card: ForumAttachmentCard) => void;
}

interface DivinationIntention {
  id: OracleIntentId;
  labelZh: string;
  descZh: string;
  labelEn: string;
  descEn: string;
}

function getShrineIntentions(shrineId: string): DivinationIntention[] {
  if (shrineId === 'special-grad') {
    return [
      {
        id: 'accept',
        labelZh: '问盲审全优',
        descZh: '查重达标 · 外审 AAA',
        labelEn: 'All-A Blind Review',
        descEn: 'Clean check · AAA reviews',
      },
      {
        id: 'rebuttal',
        labelZh: '问修改顺遂',
        descZh: '专家认可 · 定稿无忧',
        labelEn: 'Smooth Revision',
        descEn: 'Quick polish · Advisor sign-off',
      },
      {
        id: 'exp',
        labelZh: '问章节收官',
        descZh: '图表齐备 · 逻辑自洽',
        labelEn: 'Thesis Completion',
        descEn: 'Cohesive chapters & tables',
      },
      {
        id: 'reviewer',
        labelZh: '问答辩贵人',
        descZh: '全票通过 · 准时拨穗',
        labelEn: 'Defense Approval',
        descEn: 'Unanimous committee pass',
      },
    ];
  }
  if (shrineId === 'special-nsfc') {
    return [
      {
        id: 'accept',
        labelZh: '问首报立项',
        descZh: '五审全 A · 八月高中',
        labelEn: 'First-Try Funded',
        descEn: 'All-A mail reviews · Approved',
      },
      {
        id: 'rebuttal',
        labelZh: '问打磨重报',
        descZh: '补齐短板 · 上会翻盘',
        labelEn: 'Resubmission Win',
        descEn: 'Upgraded proposal · Panel win',
      },
      {
        id: 'exp',
        labelZh: '问研究基础',
        descZh: '预研扎实 · 路线清晰',
        labelEn: 'Solid Prelim Data',
        descEn: 'Compelling roadmap & proof',
      },
      {
        id: 'reviewer',
        labelZh: '问函评伯乐',
        descZh: '专家共鸣 · 强推上会',
        labelEn: 'Champion Panelist',
        descEn: 'Strong Grade-A endorsement',
      },
    ];
  }
  return [
    {
      id: 'accept',
      labelZh: '问一投录用',
      descZh: '初审顺遂 · 直通录用',
      labelEn: 'First-Try Accept',
      descEn: 'Smooth review · Direct Accept',
    },
    {
      id: 'rebuttal',
      labelZh: '问返修翻盘',
      descZh: 'Rebuttal / 大修逆转',
      labelEn: 'Rebuttal Comeback',
      descEn: 'Turn borderline into Accept',
    },
    {
      id: 'exp',
      labelZh: '问实验收敛',
      descZh: '炼丹出圣 · 指标夺魁',
      labelEn: 'SOTA Convergence',
      descEn: 'Zero OOM · Beat all baselines',
    },
    {
      id: 'reviewer',
      labelZh: '问审稿贵人',
      descZh: '主编慧眼 · 审稿慈悲',
      labelEn: 'Merciful Reviewers',
      descEn: 'Champion AC/AE · Kind peers',
    },
  ];
}

function ImperialScrollRoller({ top = false }: { top?: boolean }) {
  return (
    <div className="relative flex w-full items-center select-none">
      {top && (
        <svg
          viewBox="0 0 140 20"
          className="pointer-events-none absolute -top-4 left-1/2 h-5 w-28 -translate-x-1/2"
        >
          <path d="M12 19 Q70 2 128 19" fill="none" stroke="#e8be58" strokeWidth="2.2" />
          <circle cx="70" cy="4" r="3.5" fill="#ffe899" stroke="#9e670e" strokeWidth="1.1" />
        </svg>
      )}
      <div className="h-4 w-3.5 shrink-0 rounded-l-full border border-[#d6a442] bg-gradient-to-b from-[#fffdf5] via-[#ebd8ad] to-[#bfa269] shadow" />
      <div className="h-5 w-2 shrink-0 bg-gradient-to-b from-[#ffe896] via-[#c78c20] to-[#7d5208]" />
      <div className="relative h-3.5 flex-1 border-y border-[#d4a23e]/65 bg-gradient-to-b from-[#6e2a16] via-[#3d1409] to-[#210903] shadow-[0_4px_10px_rgba(0,0,0,0.45)]">
        <div className="absolute inset-x-0 top-[2px] h-[1px] bg-[#ffe699]/40" />
      </div>
      <div className="h-5 w-2 shrink-0 bg-gradient-to-b from-[#ffe896] via-[#c78c20] to-[#7d5208]" />
      <div className="h-4 w-3.5 shrink-0 rounded-r-full border border-[#d6a442] bg-gradient-to-b from-[#fffdf5] via-[#ebd8ad] to-[#bfa269] shadow" />
    </div>
  );
}

const EN_SEAL_LABELS: Record<string, string> = {
  ORAL: 'ORAL PASS',
  SPOT: 'SPOTLIGHT',
  ACPT: 'ACCEPTED',
  SOTA: 'SOTA GOLD',
  RISE: 'COMEBACK',
  ALLY: 'AC ALLY',
  SAFE: 'ACCEPTED',
  KIND: 'BLESSED',
  PASS: 'APPROVED',
  FIG1: 'BRILLIANT',
  TEAM: 'SYNERGY',
  CALM: 'SERENE',
  CARE: 'VERIFIED',
  WISE: 'PRECISE',
  WARD: 'CLEANSED',
  HEAL: 'STABLE',
  TURN: 'FORTUNE',
  GRAD: 'GRADUATED',
  FUND: 'GRANT WON',
};

function SquareCinnabarSeal({ text, isEn }: { text: string; isEn: boolean }) {
  if (isEn) {
    const label = EN_SEAL_LABELS[text] ?? text;
    return (
      <div className="cinnabar-seal animate-seal-slam inline-flex flex-col items-center justify-center rounded-md px-3 py-1.5 text-center shadow-sm">
        <span className="font-venue-display text-[9px] font-bold tracking-[0.2em] opacity-80">
          IMPERIAL SEAL
        </span>
        <span className="font-venue-display text-sm font-black tracking-wider leading-tight">
          {label}
        </span>
      </div>
    );
  }
  const chars = Array.from(text.slice(0, 4));
  return (
    <div className="cinnabar-seal animate-seal-slam font-brush inline-grid h-13 w-13 grid-cols-2 place-items-center rounded-md p-1 text-[17px] font-black leading-none shadow-sm">
      {chars.map((c, idx) => (
        <span key={idx}>{c}</span>
      ))}
    </div>
  );
}

export function FortuneHall({
  selectedShrine,
  onSelectShrine,
  onBackToCourtyard,
  ccfddlMap = {},
  onMeritEarned,
  onShareToForum,
}: FortuneHallProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';
  const shrineMeta = localizeShrineMeta(selectedShrine, lang);
  const shrineDisplayName = localizeVenueName(selectedShrine.name, lang);
  const shrineShortName = localizeShortVenueName(selectedShrine.name, lang);

  const intentions = getShrineIntentions(selectedShrine.id);
  const [phase, setPhase] = useState<DivinationPhase>('idle');
  const [intentionId, setIntentionId] = useState<OracleIntentId>('accept');
  const intention = intentions.find((item) => item.id === intentionId) ?? intentions[0];
  const [rawFortune, setRawFortune] = useState<Fortune | null>(null);
  const [sealStamped, setSealStamped] = useState(false);
  const [cleanseCount, setCleanseCount] = useState(0);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [posterBlob, setPosterBlob] = useState<Blob | null>(null);
  const [showPosterModal, setShowPosterModal] = useState(false);
  const [drawKey, setDrawKey] = useState(0);

  const ribbonRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const blobUrlRef = useRef<string | null>(null);

  const revokePosterUrl = useCallback(() => {
    if (blobUrlRef.current && blobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  const fortune = rawFortune ? localizeFortune(rawFortune, selectedShrine, lang) : null;
  const isCleansed = Boolean(fortune?.needsCleansing && cleanseCount >= 9);

  const clearRitualTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearRitualTimers();
      revokePosterUrl();
    };
  }, [revokePosterUrl]);

  useEffect(() => {
    clearRitualTimers();
    revokePosterUrl();
    setPhase('idle');
    setRawFortune(null);
    setSealStamped(false);
    setPosterUrl(null);
    setPosterBlob(null);
    setShowPosterModal(false);
    setCleanseCount(0);
  }, [selectedShrine.id, revokePosterUrl]);

  const scrollRibbon = (dir: -1 | 1) => {
    ribbonRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const drawFortune = useCallback(() => {
    if (phase === 'shaking' || phase === 'dropping') return;
    clearRitualTimers();
    revokePosterUrl();

    const picked = drawShrineFortune(selectedShrine, intentionId, rawFortune?.id);
    setRawFortune(picked);
    setSealStamped(false);
    setPosterUrl(null);
    setPosterBlob(null);
    setShowPosterModal(false);
    setCleanseCount(0);
    setPhase('shaking');
    soundEngine.playBambooShake();

    const t1 = window.setTimeout(() => {
      setPhase('dropping');
    }, 2060);

    const t2 = window.setTimeout(() => {
      setDrawKey((prev) => prev + 1);
      setPhase('revealed');
      soundEngine.playTempleBell();
      onMeritEarned(5);
    }, 2640);

    const t3 = window.setTimeout(() => {
      setSealStamped(true);
      soundEngine.playSealStamp();
    }, 3240);

    timersRef.current = [t1, t2, t3];
  }, [phase, selectedShrine, intentionId, rawFortune?.id, onMeritEarned, revokePosterUrl]);

  const handleCleanseKnock = () => {
    if (!fortune?.needsCleansing || isCleansed) return;
    soundEngine.playWoodenFish();
    const next = cleanseCount + 1;
    setCleanseCount(next);
    onMeritEarned(1);
    if (next === 9) {
      soundEngine.playTempleBell();
      soundEngine.playSealStamp();
    }
  };

  const handleDownloadPoster = async () => {
    if (!fortune) return;
    revokePosterUrl();
    const intentionText = isEn ? intention.labelEn : intention.labelZh;
    const { blob, url } = await generateFortunePosterBlob(
      fortune,
      shrineShortName,
      isCleansed,
      lang,
      intentionText,
    );
    if (url.startsWith('blob:')) {
      blobUrlRef.current = url;
    }
    setPosterBlob(blob);
    setPosterUrl(url);
    setShowPosterModal(true);

    // Attempt automatic download on desktop browsers; mobile/iOS users can also long-press or share from modal!
    const link = document.createElement('a');
    link.download = `AcceptTemple-${shrineShortName}-Oracle.png`;
    link.href = url;
    link.click();
  };

  const handleNativeSharePoster = async () => {
    if (!posterBlob || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      const file = new File([posterBlob], `AcceptTemple-${shrineShortName}.png`, {
        type: 'image/png',
      });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: fortune?.title ?? 'ACCEPT Temple Oracle',
          files: [file],
        });
      }
    } catch {
      // User cancelled share sheet
    }
  };

  const currentLadderList =
    selectedShrine.ladder === 'special'
      ? SPECIAL_SHRINES
      : selectedShrine.ladder === 'conference'
        ? CONFERENCE_SHRINES
        : JOURNAL_SHRINES;

  // Keep 3D wooden slip face crisp in Chinese seal characters while UI adapts cleanly to zh/en
  const shortSlipCodeZh = rawFortune?.code.split('·').pop()?.trim() || '第一签';
  const stickGradeZh = isCleansed ? '上吉签' : rawFortune?.grade || '上上签';
  const displayGradeText = fortune
    ? localizeFortuneGrade(fortune.grade, isCleansed, lang)
    : isEn
      ? 'Supreme Luck'
      : '上上签';
  const intentionLabel = isEn ? intention.labelEn : intention.labelZh;

  const leftCouplet =
    selectedShrine.id === 'special-grad'
      ? '金筒摇开青云路，盲审全优答辩过'
      : selectedShrine.id === 'special-nsfc'
        ? '紫檀响彻基金殿，函评全优立项成'
        : selectedShrine.ladder === 'conference'
          ? '金筒摇开凌霄路，一签直指主会门'
          : '紫檀响彻长明殿，朱印钦定顶刊篇';
  const rightCouplet =
    selectedShrine.id === 'special-grad'
      ? '寒窗数载终圆满，盛夏拨穗领双证'
      : selectedShrine.id === 'special-nsfc'
        ? '科学妙笔惊四座，金秋八月喜报临'
        : selectedShrine.ladder === 'conference'
          ? '心诚自有神明佑，三审全绿捷报频'
          : '墨香化作祥云起，小修直录喜临门';

  return (
    <div className="relative space-y-3">
      {/* Flanking Wide-Screen Ceremonial Divination Pillars (2xl+ only so 1280-1535px screens never overlap!) */}
      <aside className="pointer-events-none fixed left-5 top-[172px] z-20 hidden w-[192px] flex-col items-center rounded-2xl border border-[#ffe28a]/35 bg-gradient-to-b from-[#6e1912]/88 via-[#4d110c]/90 to-[#330b07]/92 p-3.5 shadow-2xl backdrop-blur-md 2xl:flex">
        <span className={isEn ? 'font-venue-display border-b border-[#ffe28a]/30 pb-1.5 text-sm font-extrabold tracking-wider text-[#ffea9e]' : 'font-calligraphy border-b border-[#ffe28a]/30 pb-1.5 text-lg tracking-[0.22em] text-[#ffea9e]'}>
          {isEn ? 'DIVINE ORACLE' : '天机问卜'}
        </span>
        {isEn ? (
          <p className="my-5 flex h-[280px] items-center text-center font-venue text-sm font-semibold leading-relaxed text-[#fff5dc]">
            “Shake the rosewood cylinder with a steady heart — one golden bamboo slip reveals your destiny.”
          </p>
        ) : (
          <p className="writing-vertical-rl my-4 h-[310px] text-[16px] font-bold leading-relaxed tracking-[0.18em] text-[#fff5dc] drop-shadow-[0_2px_8px_rgba(255,210,85,0.4)]">
            {leftCouplet}
          </p>
        )}
        <span className="truncate max-w-full text-[10.5px] text-[#e6c995]">
          {isEn ? intentionLabel : `所求 · ${intentionLabel}`}
        </span>
      </aside>

      <aside className="pointer-events-none fixed right-5 top-[172px] z-20 hidden w-[192px] flex-col items-center rounded-2xl border border-[#ffe28a]/35 bg-gradient-to-b from-[#6e1912]/88 via-[#4d110c]/90 to-[#330b07]/92 p-3.5 shadow-2xl backdrop-blur-md 2xl:flex">
        <span className={isEn ? 'font-venue-display border-b border-[#ffe28a]/30 pb-1.5 text-sm font-extrabold tracking-wider text-[#ffea9e]' : 'font-calligraphy border-b border-[#ffe28a]/30 pb-1.5 text-lg tracking-[0.22em] text-[#ffea9e]'}>
          {isEn ? 'SACRED BLESSING' : '灵签护佑'}
        </span>
        {isEn ? (
          <p className="my-5 flex h-[280px] items-center text-center font-venue text-sm font-semibold leading-relaxed text-[#fff5dc]">
            “Sincere effort draws merciful reviewers — may every evaluation return green and victorious!”
          </p>
        ) : (
          <p className="writing-vertical-rl my-4 h-[310px] text-[16px] font-bold leading-relaxed tracking-[0.18em] text-[#fff5dc] drop-shadow-[0_2px_8px_rgba(255,210,85,0.4)]">
            {rightCouplet}
          </p>
        )}
        <span className="font-venue truncate max-w-full text-[10.5px] text-[#e6c995]">
          {shrineShortName}
        </span>
      </aside>

      {/* Top Sleek Venue Quick-Switch Bar */}
      <div className="glass-hud flex flex-wrap items-center gap-2 rounded-2xl px-3 py-1.5">
        <button
          type="button"
          onClick={onBackToCourtyard}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#ffe28a]/40 bg-[#ffe28a]/12 px-3 py-1 text-xs font-semibold text-[#ffea9e] hover:bg-[#ffe28a]/25 cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5" />
          {isEn ? 'Back to Stairs' : '返回双天梯'}
        </button>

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
          aria-label="Scroll left"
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
          className="shrine-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto pb-1 pt-0.5"
        >
          {(selectedShrine.ladder === 'special'
            ? [...SPECIAL_SHRINES, ...getSortedConferenceShrines(CONFERENCE_SHRINES, ccfddlMap).slice(0, 12)]
            : selectedShrine.ladder === 'conference'
              ? getSortedConferenceShrines(CONFERENCE_SHRINES, ccfddlMap)
              : [...currentLadderList].sort((a, b) => b.tier - a.tier)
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
                className={`font-venue inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#c8382d] to-[#962018] text-[#fff8e8] shadow'
                    : 'text-[#ead7b7] hover:bg-[#ffe28a]/14 hover:text-[#ffea9e]'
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
                    className={`rounded px-1 text-[10px] font-bold ${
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
          aria-label="Scroll right"
          className="shrink-0 rounded-lg border border-[#ffe28a]/25 bg-black/25 p-1 text-[#ffe699] hover:bg-[#ffe28a]/15 cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Main Two-Column Divination Sanctuary */}
      <div className="grid items-stretch gap-4 lg:grid-cols-12">
        {/* LEFT ALTAR: 3D Bagua-Pedestal Rosewood & Gold Fortune Cylinder */}
        <div className="glass-hud relative flex flex-col justify-between overflow-hidden rounded-3xl p-4 sm:p-5 lg:col-span-5">
          <div className="pointer-events-none absolute -top-14 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full bg-radial from-[#ffd86e]/25 via-transparent to-transparent blur-2xl" />

          <div className="relative z-10 text-center">
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#ffe28a]/40 bg-[#ffe28a]/12 px-3 py-0.5 text-[11px] font-semibold text-[#ffe89e]">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {selectedShrine.ladder === 'special'
                  ? isEn
                    ? `Supreme Sanctuary · ${shrineShortName}`
                    : `镇寺主殿 · ${selectedShrine.name} · 问卜灵签`
                  : isEn
                    ? `Tier ${selectedShrine.tier} · ${shrineShortName} · Oracle Hall`
                    : `第 ${selectedShrine.tier} 重 · ${selectedShrine.name} · 问卜灵签殿`}
              </span>
            </div>
            <h2
              className={
                isEn
                  ? 'font-venue-display mt-1.5 text-2xl font-extrabold tracking-wider text-[#fff4d6]'
                  : 'font-calligraphy mt-1.5 text-2xl tracking-[0.18em] text-[#fff4d6] sm:text-3xl'
              }
            >
              {isEn ? '3D FORTUNE CYLINDER' : '紫檀鎏金签筒'}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[#d6be96]">
              {isEn
                ? `${shrineMeta.deity} · Pick your question & shake gently`
                : `供奉：${selectedShrine.deity} · 择定所问之事，执筒诚心摇签`}
            </p>
          </div>

          {/* 4 Ceremonial Divination Intentions */}
          <div className="relative z-10 mt-2.5 grid grid-cols-2 gap-1.5">
            {intentions.map((item) => {
              const active = item.id === intention.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={phase === 'shaking' || phase === 'dropping'}
                  onClick={() => setIntentionId(item.id)}
                  className={`rounded-xl border px-2.5 py-1.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#ffe696] bg-gradient-to-br from-[#8f2117]/90 to-[#5c120b]/90 shadow-[0_0_12px_rgba(255,212,96,0.28)]'
                      : 'border-[#ffe28a]/20 bg-black/25 hover:border-[#ffe28a]/45'
                  }`}
                >
                  <p className="text-xs font-extrabold text-[#fff6e2]">
                    {isEn ? item.labelEn : item.labelZh}
                  </p>
                  <p className="truncate text-[10px] text-[#d9c096]">
                    {isEn ? item.descEn : item.descZh}
                  </p>
                </button>
              );
            })}
          </div>

          {/* 3D Interactive Rosewood & Cloisonné-Gold Cylinder (Lazy-loaded async Three.js chunk!) */}
          <div className="relative w-full">
            <Suspense
              fallback={
                <div className="flex h-[265px] w-full flex-col items-center justify-center sm:h-[295px]">
                  <div className="h-12 w-12 animate-spin rounded-full border-2 border-[#ffe899]/30 border-t-[#ffe899]" />
                  <p className="mt-2.5 text-xs text-[#e6cfa5]">
                    {isEn ? 'Summoning 3D Rosewood Cylinder...' : '正在请出紫檀鎏金 3D 签筒...'}
                  </p>
                </div>
              }
            >
              <LazyFortuneTube3D
                phase={phase}
                stickGradeLabel={stickGradeZh}
                stickCodeLabel={shortSlipCodeZh}
                onClickTube={drawFortune}
              />
            </Suspense>

            <div className="pointer-events-none -mt-2.5 flex justify-center">
              <span
                className={`rounded-full border px-3 py-0.5 text-[10.5px] font-bold tracking-wider transition ${
                  phase === 'shaking'
                    ? 'border-[#ffe899] bg-[#9e2318]/90 text-[#fff8e6] shadow-[0_0_14px_rgba(255,210,85,0.5)]'
                    : phase === 'dropping'
                      ? 'border-[#fff2b8] bg-[#c97d12]/92 text-[#fffdf5] shadow-[0_0_18px_rgba(255,224,110,0.75)]'
                      : 'border-[#ffe28a]/25 bg-black/35 text-[#e6cfa5]'
                }`}
              >
                {phase === 'shaking'
                  ? isEn
                    ? '✦ Tilting 38° · Shaking Bamboo Bundle Gently... ✦'
                    : '✦ 稳倾签筒 · 顺轴轻抖竹签哗啦渐出一签... ✦'
                  : phase === 'dropping'
                    ? isEn
                      ? `✦ One Slip Dropped onto the Altar! [${displayGradeText}] ✦`
                      : `✦ 一签自然滑脱落案！【${shortSlipCodeZh} · ${stickGradeZh}】 ✦`
                    : phase === 'revealed'
                      ? isEn
                        ? '✦ Destiny Slip Drawn · Drag 360° to Inspect Cylinder ✦'
                        : '✦ 已得天命灵签 · 拖拽可 360° 赏玩签筒 ✦'
                      : isEn
                        ? '✦ Click 3D Cylinder or Button Below to Draw Fortune ✦'
                        : '✦ 点击 3D 签筒或下方圣令按钮 · 诚心求签 ✦'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={drawFortune}
            disabled={phase === 'shaking' || phase === 'dropping'}
            className="relative z-10 mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border-[1.5px] border-[#ffe899] bg-gradient-to-r from-[#8f1c13] via-[#c72e20] to-[#8f1c13] px-5 py-2.5 text-sm font-extrabold tracking-[0.12em] text-[#fff9eb] shadow-[0_8px_24px_rgba(145,28,18,0.55)] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-65 sm:text-base cursor-pointer"
          >
            <Flame className="h-4 w-4 text-[#ffe899]" />
            <span>
              {phase === 'shaking'
                ? isEn
                  ? 'Tilting & Shaking...'
                  : '微倾签筒 · 诚心抖签中...'
                : phase === 'dropping'
                  ? isEn
                    ? 'Slip Landing on Altar...'
                    : '灵签滑落香案...'
                  : phase === 'revealed'
                    ? isEn
                      ? 'Shake Cylinder Again · Draw New Slip'
                      : '再执金筒 · 重求一签'
                    : isEn
                      ? `Shake Cylinder · ${intentionLabel}`
                      : `诚心摇签 · ${intentionLabel}`}
            </span>
          </button>
        </div>

        {/* RIGHT SANCTUM */}
        <div className="flex flex-col justify-center lg:col-span-7">
          {phase !== 'revealed' || !fortune ? (
            <div className="glass-hud relative flex h-full min-h-[455px] flex-col items-center justify-between overflow-hidden rounded-3xl p-5 text-center sm:p-6">
              <div className="w-full max-w-xl pt-1">
                <ImperialScrollRoller top />
                <div className="mx-3 rounded-b-xl border-x border-b border-[#ffe28a]/35 bg-gradient-to-r from-[#6b1a12]/90 via-[#96251a]/90 to-[#6b1a12]/90 py-1.5 text-xs font-bold tracking-[0.2em] text-[#ffe8a3] shadow-lg">
                  {phase === 'dropping'
                    ? isEn
                      ? 'UNROLLING IMPERIAL ORACLE SCROLL...'
                      : '灵签已落香案 · 锦轴即将启封'
                    : phase === 'shaking'
                      ? isEn
                        ? 'DIVINING SUBMISSION DESTINY...'
                        : '乾坤运转 · 灵签感应中'
                      : isEn
                        ? 'IMPERIAL ORACLE SCROLL · AWAITING DRAW'
                        : '凌霄天命锦轴 · 候君启封'}
                </div>
              </div>

              <div className="relative my-2 flex h-56 w-56 items-center justify-center">
                <div
                  className={`pointer-events-none absolute inset-0 rounded-full bg-radial from-[#ffd86b]/30 via-[#e08b19]/10 to-transparent blur-xl transition duration-500 ${
                    phase !== 'idle' ? 'scale-125 opacity-100' : 'scale-100 opacity-75'
                  }`}
                />
                <svg
                  viewBox="0 0 260 260"
                  className={`h-full w-full ${
                    phase === 'shaking' || phase === 'dropping'
                      ? '[animation:dharmaCw_4s_linear_infinite]'
                      : 'animate-dharma-cw'
                  }`}
                >
                  <circle
                    cx="130"
                    cy="130"
                    r="120"
                    fill="none"
                    stroke="rgba(255, 226, 138, 0.55)"
                    strokeWidth="1.8"
                  />
                  <circle
                    cx="130"
                    cy="130"
                    r="104"
                    fill="none"
                    stroke="rgba(255, 226, 138, 0.38)"
                    strokeWidth="1.2"
                    strokeDasharray="5 5"
                  />
                  <circle
                    cx="130"
                    cy="130"
                    r="74"
                    fill="none"
                    stroke="rgba(255, 226, 138, 0.5)"
                    strokeWidth="1.5"
                  />
                  {['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'].map((gua, i) => {
                    const a = (i * 45 * Math.PI) / 180 - Math.PI / 2;
                    return (
                      <text
                        key={gua}
                        x={130 + Math.cos(a) * 89}
                        y={130 + Math.sin(a) * 89 + 5}
                        textAnchor="middle"
                        fill="#ffe89e"
                        fontSize="15"
                        fontWeight="700"
                        fontFamily="Noto Serif SC, serif"
                      >
                        {gua}
                      </text>
                    );
                  })}
                </svg>

                <div
                  onClick={drawFortune}
                  className="absolute flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-[#ffe89c] bg-gradient-to-b from-[#9e2217] to-[#5e1009] shadow-[0_0_24px_rgba(255,204,78,0.45)] transition hover:scale-105 cursor-pointer"
                >
                  <span className={isEn ? 'font-venue-display text-lg font-extrabold text-[#fff7e2]' : 'font-brush text-2xl text-[#fff7e2]'}>
                    {phase === 'shaking'
                      ? isEn
                        ? 'SHAKE'
                        : '抖签'
                      : phase === 'dropping'
                        ? isEn
                          ? 'DROP'
                          : '落签'
                        : isEn
                          ? 'DRAW'
                          : '诚则灵'}
                  </span>
                  <span className="mt-0.5 text-[10px] tracking-widest text-[#ffe294]">
                    {phase === 'idle' ? (isEn ? 'Click Here' : '点击摇签') : isEn ? 'Divining' : '天机已动'}
                  </span>
                </div>
              </div>

              <div className="w-full max-w-xl space-y-2.5">
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    {
                      step: isEn ? 'I · Focus' : '壹 · 凝神',
                      detail: isEn ? shrineDisplayName : `锁定 ${selectedShrine.name}`,
                    },
                    {
                      step: isEn ? 'II · Shake' : '贰 · 摇筒',
                      detail: intentionLabel,
                    },
                    {
                      step: isEn ? 'III · Unroll' : '叁 · 启轴',
                      detail: isEn ? 'Seal & Save Poster' : '朱印落纸 · 导出海报',
                    },
                  ].map((s, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#ffe28a]/25 bg-black/25 px-2.5 py-1.5"
                    >
                      <p className="font-venue text-xs font-bold text-[#ffe89e]">{s.step}</p>
                      <p className="font-venue mt-0.5 truncate text-[10.5px] text-[#dec8a2]">
                        {s.detail}
                      </p>
                    </div>
                  ))}
                </div>
                <ImperialScrollRoller />
              </div>
            </div>
          ) : (
            <div key={drawKey} className="mx-auto w-full max-w-2xl pt-1">
              <ImperialScrollRoller top />

              <div className="animate-scroll-unroll mx-2.5 sm:mx-3.5">
                <div className="xuan-scroll-paper relative border-x-4 border-[#9c271d] px-5 py-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:px-7 sm:py-5">
                  <div className="pointer-events-none absolute inset-2 border-2 border-[#b5372a]/55" />
                  <div className="pointer-events-none absolute inset-3 border border-[#b78938]/45" />

                  <div className="relative z-10">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#b5372a]/30 pb-2">
                      <div>
                        <p className="font-venue text-[11px] font-bold tracking-wider text-[#8c3226]">
                          {isEn
                            ? `ACCEPT TEMPLE · TIER ${selectedShrine.tier} ORACLE · [${intentionLabel}]`
                            : `ACCEPT 寺 · 第 ${selectedShrine.tier} 重殿钦定灵签 · 所求【${intentionLabel}】`}
                        </p>
                        <p className="font-venue text-sm font-extrabold text-[#4a2e16]">
                          {fortune.code}
                        </p>
                      </div>

                      <div
                        className={`rounded-xl border border-[#ffe89e]/80 px-3.5 py-1 text-sm font-black tracking-wider text-[#fff9eb] shadow ${
                          isCleansed ||
                          fortune.grade === '上上签' ||
                          fortune.grade === '上吉签'
                            ? 'bg-gradient-to-b from-[#c92e22] to-[#8f1810]'
                            : fortune.grade === '化煞签'
                              ? 'bg-gradient-to-b from-[#8f4e1c] to-[#5e300d]'
                              : 'bg-gradient-to-b from-[#9c7224] to-[#6e4e12]'
                        }`}
                      >
                        {displayGradeText}
                      </div>
                    </div>

                    <h3
                      className={
                        isEn
                          ? 'font-venue mt-2.5 text-center text-lg font-black tracking-tight text-[#26160c] sm:text-xl'
                          : 'font-calligraphy mt-2.5 text-center text-xl font-black tracking-[0.12em] text-[#26160c] sm:text-2xl'
                      }
                    >
                      {fortune.title}
                    </h3>

                    <div className="relative my-3 overflow-hidden rounded-2xl border-2 border-[#b5372a]/40 bg-[#f6ead0]/90 px-4 py-3 text-center shadow-inner">
                      <span className="pointer-events-none absolute left-2.5 top-1.5 text-[10px] font-bold tracking-widest text-[#a6362a]/60">
                        {isEn ? 'VERSE' : '签诗'}
                      </span>
                      <div className="space-y-0.5">
                        {fortune.poem.map((line, i) => (
                          <p
                            key={i}
                            style={{ animationDelay: `${0.15 + i * 0.11}s` }}
                            className={
                              isEn
                                ? 'animate-ink-line font-serif text-base font-bold italic leading-relaxed text-[#1f130a] sm:text-lg'
                                : 'animate-ink-line font-brush text-[22px] leading-snug tracking-[0.18em] text-[#1f130a] sm:text-[25px]'
                            }
                          >
                            {line}
                          </p>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 text-[13px] leading-relaxed text-[#362315]">
                      <div className="rounded-xl border border-[#b78938]/35 bg-white/45 px-3 py-2">
                        <strong className="text-[#a3271d]">
                          {isEn ? '[Oracle Reading] ' : '【天机解签】'}
                        </strong>
                        <span>
                          {isCleansed && fortune.cleansedHint
                            ? fortune.cleansedHint
                            : fortune.interpretation}
                        </span>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="rounded-xl border border-[#2d6b45]/30 bg-[#2d6b45]/10 px-3 py-2 text-xs leading-relaxed text-[#1b472c]">
                          <strong className="mr-1 rounded bg-[#2d6b45] px-1.5 py-0.5 text-[10px] text-white">
                            {isEn ? 'DO' : '宜'}
                          </strong>
                          {fortune.yi}
                        </div>
                        <div className="rounded-xl border border-[#a82c22]/30 bg-[#a82c22]/10 px-3 py-2 text-xs leading-relaxed text-[#781b14]">
                          <strong className="mr-1 rounded bg-[#a82c22] px-1.5 py-0.5 text-[10px] text-white">
                            {isEn ? 'AVOID' : '忌'}
                          </strong>
                          {fortune.ji}
                        </div>
                      </div>
                    </div>

                    {fortune.needsCleansing && !isCleansed && (
                      <div className="mt-3 rounded-2xl border-2 border-[#b52f28]/45 bg-gradient-to-r from-[#b52f28]/12 via-[#d4af37]/15 to-[#b52f28]/12 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-1">
                            <p className="text-xs font-extrabold text-[#8d2018]">
                              {isEn
                                ? '✦ 9-Lotus Karma Cleansing: Knock Muyu 9x to upgrade into [Great Luck]!'
                                : '✦ 九转金莲化煞：连敲 9 下木鱼当场逆转升为【上吉签】！'}
                            </p>
                            <div className="flex items-center gap-1.5">
                              {Array.from({ length: 9 }).map((_, idx) => {
                                const lit = idx < cleanseCount;
                                return (
                                  <span
                                    key={idx}
                                    className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold transition-all ${
                                      lit
                                        ? 'scale-110 border-[#9e2217] bg-gradient-to-b from-[#ffe27a] to-[#d99316] text-[#4a1206] shadow'
                                        : 'border-[#b78938]/50 bg-[#efe2c4] text-[#8c6c3a]'
                                    }`}
                                  >
                                    {idx + 1}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleCleanseKnock}
                            className="rounded-xl bg-gradient-to-b from-[#c92f23] to-[#8f1a12] px-3.5 py-2 text-xs font-extrabold text-[#fff8eb] shadow transition hover:brightness-110 active:scale-95 cursor-pointer"
                          >
                            {isEn
                              ? `Knock Muyu (${9 - cleanseCount} left)`
                              : `敲木鱼化煞 (${9 - cleanseCount})`}
                          </button>
                        </div>
                      </div>
                    )}

                    {isCleansed && (
                      <div className="mt-3 flex items-center gap-2 rounded-2xl border border-[#2d6b45]/45 bg-[#2d6b45]/14 px-3 py-2 text-xs font-bold text-[#1b472c]">
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        <span>
                          {isEn
                            ? 'Karma cleansed! Slip upgraded to [Great · Cleansed]!'
                            : '九转功德圆满，签运已逆转为【上吉签 · 已化煞】！'}
                        </span>
                      </div>
                    )}

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#b5372a]/25 pt-3">
                      <div className="relative flex items-center gap-3">
                        <div className="relative flex h-13 w-13 items-center justify-center">
                          {sealStamped && (
                            <>
                              <span className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 rounded-md border-2 border-[#c93429] animate-seal-shockwave" />
                              <SquareCinnabarSeal
                                text={
                                  isCleansed
                                    ? isEn
                                      ? 'PURE'
                                      : '化煞呈祥'
                                    : fortune.sealText
                                }
                                isEn={isEn}
                              />
                            </>
                          )}
                        </div>
                        <div className="text-xs text-[#6b4f28]">
                          <p className="font-bold text-[#4a2e14]">
                            {isEn
                              ? `${shrineDisplayName} · Temple Decree`
                              : `${selectedShrine.name} · 护法敕令`}
                          </p>
                          <p className="text-[11px]">
                            {isEn ? 'Sincerity Brings Acceptance' : '心诚则灵 · 诸恶退散'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={drawFortune}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#8b6525]/55 bg-[#f5e7c9] px-3 py-1.5 text-xs font-bold text-[#4f3618] transition hover:bg-[#ead6ad] cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {isEn ? 'Draw Again' : '再求一签'}
                        </button>
                        {onShareToForum && (
                          <button
                            type="button"
                            onClick={() =>
                              onShareToForum({
                                type: 'fortune',
                                shrineId: selectedShrine.id,
                                shrineName: selectedShrine.name,
                                title: fortune.title,
                                subtitle: `${fortune.code}（${displayGradeText} · ${intentionLabel}）`,
                                badge: isEn ? 'Oracle Slip' : '天命灵签',
                                body: fortune.poem.join(' '),
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#9e2217]/50 bg-[#9e2217]/12 px-3 py-1.5 text-xs font-extrabold text-[#7d1910] transition hover:bg-[#9e2217]/20 cursor-pointer"
                          >
                            <MessageSquarePlus className="h-3.5 w-3.5" />
                            {isEn ? 'Share to Forum' : '晒签到论道广场'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDownloadPoster()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2e1c10] via-[#452a17] to-[#2e1c10] px-3.5 py-1.5 text-xs font-extrabold text-[#ffe696] shadow transition hover:brightness-115 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {isEn ? 'Save Oracle Poster' : '保存宣纸灵签海报'}
                        </button>
                      </div>
                    </div>

                    {posterUrl && (
                      <p className="mt-1.5 text-right text-[11px] font-semibold text-[#7c4e1d]">
                        {isEn
                          ? '✦ High-res rice-paper poster ready (760×1080 PNG)!'
                          : '✦ 已生成高清洒金宣纸海报（760×1080 PNG，手机可预览长按保存）！'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <ImperialScrollRoller />
            </div>
          )}
        </div>
      </div>

      {/* Mobile / iOS Safari Friendly Poster Preview & Share Modal */}
      {showPosterModal && posterUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setShowPosterModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="glass-hud relative flex max-h-[92vh] w-full max-w-md flex-col items-center rounded-3xl p-4 sm:p-5">
            <div className="mb-3 flex w-full items-center justify-between">
              <span className="font-venue text-sm font-bold text-[#ffe8a3]">
                {isEn ? 'Rice-Paper Oracle Poster (760×1080)' : '洒金宣纸灵签海报（手机可长按图片保存）'}
              </span>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setShowPosterModal(false)}
                className="rounded-lg p-1 text-[#d4bc94] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto rounded-xl border border-[#ffe28a]/35 bg-black/30 p-1.5">
              <img
                src={posterUrl}
                alt={fortune?.title ?? 'Oracle Poster'}
                className="max-h-[66vh] w-auto rounded-lg object-contain"
              />
            </div>

            <div className="mt-3 flex w-full items-center justify-end gap-2">
              {typeof navigator !== 'undefined' && 'share' in navigator && posterBlob && (
                <button
                  type="button"
                  onClick={() => void handleNativeSharePoster()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#ffe28a]/40 bg-[#ffe28a]/15 px-3.5 py-2 text-xs font-bold text-[#ffe8a3] hover:bg-[#ffe28a]/25 cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  {isEn ? 'System Share' : '系统分享 / 存相册'}
                </button>
              )}
              <a
                href={posterUrl}
                download={`AcceptTemple-${shrineShortName}-Oracle.png`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f5d77f] px-4 py-2 text-xs font-extrabold text-[#1c1208] shadow hover:brightness-105"
              >
                <Download className="h-3.5 w-3.5" />
                {isEn ? 'Download PNG' : '下载高清 PNG'}
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
