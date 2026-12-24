import { useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/i18n';
import { soundEngine } from '../lib/sound';
import { DynamicPilgrimCrowd } from './DynamicPilgrimCrowd';
import type { WishRecord } from '../types';

interface TempleCharactersLayerProps {
  activeVenueName: string;
  activeShrineId?: string;
  wishes: WishRecord[];
  onMeritEarned?: (delta: number) => void;
}

const DEITY_QUOTES_ZH = [
  (v: string, id?: string) =>
    id === 'special-grad'
      ? '准奏！赐尔盲审全优 AAA，答辩全票通过！'
      : id === 'special-nsfc'
        ? '敕令：五审全 A 强推上会，八月基金必中！'
        : `准奏！赐尔 ${v} 一投接收！`,
  (v: string, id?: string) =>
    id === 'special-grad'
      ? '查重一次达标，今年夏天准时拨穗领双证！'
      : id === 'special-nsfc'
        ? '立项依据精妙，青基面上稳稳获批立项！'
        : `敕令：${v} 三审全绿，直通 Oral！`,
  () => '道心稳固，实验一次收敛出 SOTA！',
  () => '香火已达三十三重天，赐 Strong Accept！',
];

const DEITY_QUOTES_EN = [
  (v: string, id?: string) =>
    id === 'special-grad'
      ? 'Granted: Blind Review AAA & Unanimous Defense!'
      : id === 'special-nsfc'
        ? 'Decree: 5x Grade-A Reviews — NSFC Grant Funded!'
        : `Granted: Direct Accept at ${v}!`,
  (v: string, id?: string) =>
    id === 'special-grad'
      ? 'Zero delay — graduating on time with honors!'
      : id === 'special-nsfc'
        ? 'Panel unanimous approval — full grant awarded!'
        : `Decree: All-green scores & Oral at ${v}!`,
  () => 'Clean SOTA convergence on your next run!',
  () => 'Incense reached 33rd Heaven: Strong Accept!',
];

const AC_QUOTES_ZH = [
  '动机清晰、消融扎实，老夫力荐 Strong Accept！',
  '虽有一审保守，本 AC 拍板直接捞进主会！',
  '图表赏心悦目，推荐升级为 Oral / Spotlight！',
  '核心贡献一目了然，稳稳拿下录用名额！',
];

const AC_QUOTES_EN = [
  'Clear motivation & solid ablations — Strong Accept!',
  'As Area Chair, I am championing your paper in!',
  'Crisp Figure 1 & strong gains — Spotlight!',
  'Novelty stands out clearly — smooth Accept!',
];

const R2_QUOTES_ZH = [
  '看在你诚心上香份上，消融免补，直接提分到 8！',
  '罢了罢了，受此香火感化，Reject 划掉改 Accept！',
  'Rebuttal 态度诚恳，本判官今日慈悲放行！',
  '原本想挑十条毛病，闻此檀香只留一句 Good Work！',
];

const R2_QUOTES_EN = [
  'Pacified by your incense... raising score to 8!',
  'Crossing out Reject -> writing Accept today!',
  'Earnest rebuttal! Reviewer #2 votes Accept!',
  'Skipping nitpicks — leaving a warm Good Work!',
];

/**
 * Brings ACCEPT 寺 to life with 3 interactive character layers:
 * 1. Top-Center 33rd-Heaven Throne (cleanly below DanmakuWall!): Supreme Academic Acceptance Deity (文曲录用天尊)
 * 2. Left & Right Celestial Cloud Terraces: Benevolent AC / Reviewer #1 & Pacified Reviewer #2
 * 3. Foreground White-Jade Altar Courtyard: Continuous dynamic stream of diverse academic pilgrims!
 */
export function TempleCharactersLayer({
  activeVenueName,
  activeShrineId,
  wishes,
  onMeritEarned,
}: TempleCharactersLayerProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';

  const [deityIdx, setDeityIdx] = useState(0);
  const [acIdx, setAcIdx] = useState(0);
  const [r2Idx, setR2Idx] = useState(0);
  const [showDeityBubble, setShowDeityBubble] = useState(true);
  const [activeReviewerBubble, setActiveReviewerBubble] = useState<'ac' | 'r2'>('r2');
  const [meritPop, setMeritPop] = useState<{ key: number; target: string; text: string } | null>(
    null,
  );

  const popTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setActiveReviewerBubble((prev) => (prev === 'ac' ? 'r2' : 'ac'));
      setAcIdx((i) => i + 1);
      setR2Idx((i) => i + 1);
    }, 4800);
    return () => {
      clearInterval(timer);
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    };
  }, []);

  const spawnPop = (target: string, text: string, meritDelta: number, bell = false) => {
    if (bell) {
      soundEngine.playTempleBell();
    } else {
      soundEngine.playWoodenFish();
    }
    onMeritEarned?.(meritDelta);
    const key = Date.now();
    setMeritPop({ key, target, text });
    if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    popTimerRef.current = window.setTimeout(() => {
      setMeritPop((curr) => (curr?.key === key ? null : curr));
    }, 1300);
  };

  const deityQuotes = isEn ? DEITY_QUOTES_EN : DEITY_QUOTES_ZH;
  const deityText = deityQuotes[deityIdx % deityQuotes.length](activeVenueName, activeShrineId);

  const acQuotes = isEn ? AC_QUOTES_EN : AC_QUOTES_ZH;
  const r2Quotes = isEn ? R2_QUOTES_EN : R2_QUOTES_ZH;
  const acText = acQuotes[acIdx % acQuotes.length];
  const r2Text = r2Quotes[r2Idx % r2Quotes.length];

  return (
    <>
      {/* =====================================================================
          1. TOP-CENTER 33RD HEAVEN: SUPREME ACADEMIC ACCEPTANCE DEITY (文曲录用天尊)
             Positioned at `top-1.5` cleanly below DanmakuWall (zero overlap!)
          ===================================================================== */}
      <div className="absolute top-1.5 left-1/2 z-25 flex w-[200px] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={() => {
            setDeityIdx((i) => i + 1);
            setShowDeityBubble(true);
            spawnPop('deity', isEn ? 'Divine Blessing +3' : '天尊赐福 · 功德 +3', 3, true);
          }}
          title={
            isEn
              ? 'Click the Acceptance Deity to receive an imperial blessing'
              : '点击参拜【文曲录用天尊】，求赐一投接收圣旨'
          }
          className="group relative flex flex-col items-center rounded-2xl focus-visible:outline-2 focus-visible:outline-[#ffe899] cursor-pointer"
        >
          {/* Radiant Buddha-Light Back Halo */}
          <div className="pointer-events-none absolute top-1 h-26 w-26 rounded-full bg-radial from-[#fffbe0]/92 via-[#ffd55e]/48 to-transparent blur-md transition group-hover:scale-115" />

          <img
            src={`${import.meta.env.BASE_URL}deity-accept.png`}
            alt={isEn ? 'Academic Acceptance Deity' : '文曲录用天尊'}
            draggable={false}
            className="animate-deity-levitate relative z-10 h-[106px] w-auto object-contain drop-shadow-[0_8px_18px_rgba(145,68,8,0.58)] transition group-hover:brightness-110"
          />

          <span className="-mt-2 relative z-20 whitespace-nowrap rounded-full border border-[#ffe899] bg-gradient-to-r from-[#8f1b12]/95 via-[#bd291d]/95 to-[#8f1b12]/95 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#fff8e6] shadow-md">
            {isEn ? 'Wenqu Acceptance Deity' : '文曲录用天尊'}
          </span>
        </button>

        {/* Divine Decree Speech Pill (clean wrap, zero ellipsis clipping!) */}
        {showDeityBubble && (
          <div className="pointer-events-none mt-1 w-max max-w-[208px] rounded-xl border border-[#ffe89c]/90 bg-[#5c190c]/90 px-2.5 py-0.5 text-center text-[10px] font-bold leading-tight text-[#fff5d6] shadow-[0_4px_14px_rgba(120,45,6,0.45)] backdrop-blur-xs">
            “{deityText}”
          </div>
        )}

        {meritPop?.target === 'deity' && (
          <span className="animate-float-up pointer-events-none absolute top-6 left-1/2 z-40 whitespace-nowrap font-venue text-xs font-extrabold text-[#fff4b8] drop-shadow-[0_2px_8px_rgba(140,35,8,0.95)]">
            ✦ {meritPop.text}
          </span>
        )}
      </div>

      {/* =====================================================================
          2. LEFT CLOUD TERRACE: BENEVOLENT AREA CHAIR / REVIEWER #1 (慈悲主审仙官)
          ===================================================================== */}
      <div className="absolute left-[0.8%] top-[28%] z-20 flex w-[158px] flex-col items-center">
        {activeReviewerBubble === 'ac' && (
          <div className="animate-scroll-fade pointer-events-none mb-1 w-[158px] rounded-2xl border border-[#ffe696]/85 bg-gradient-to-b from-[#fffdf5]/96 to-[#f6e4b8]/96 px-2.5 py-1.5 text-center text-[10px] font-bold leading-snug text-[#3b1506] shadow-[0_6px_18px_rgba(78,38,6,0.32)]">
            “{acText}”
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setAcIdx((i) => i + 1);
            setActiveReviewerBubble('ac');
            spawnPop('ac', isEn ? 'AC Endorsement +2' : '主审力荐 · 功德 +2', 2);
          }}
          title={
            isEn
              ? 'Click Kind Area Chair / Reviewer #1 for Strong Accept endorsement'
              : '点击拜会【慈悲主审星君 (AC / Reviewer #1)】，祈求强推捞稿'
          }
          className="group relative flex flex-col items-center rounded-2xl focus-visible:outline-2 focus-visible:outline-[#ffe899] cursor-pointer"
        >
          <img
            src={`${import.meta.env.BASE_URL}reviewer-ac.png`}
            alt={isEn ? 'Benevolent Area Chair' : '慈悲主审星君'}
            draggable={false}
            className="animate-reviewer-bob h-[126px] w-auto object-contain drop-shadow-[0_10px_16px_rgba(78,38,6,0.45)] transition group-hover:scale-105"
          />
          <span className="-mt-2 whitespace-nowrap rounded-full border border-[#ffe494] bg-gradient-to-r from-[#6e350d]/95 to-[#994c14]/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#fff7e2] shadow">
            {isEn ? 'Kind AC · R1 (+8)' : '慈悲主审 · AC'}
          </span>
        </button>

        {meritPop?.target === 'ac' && (
          <span className="animate-float-up pointer-events-none absolute top-4 left-1/2 z-40 whitespace-nowrap font-venue text-xs font-extrabold text-[#fff3b0] drop-shadow-[0_2px_8px_rgba(120,32,6,0.95)]">
            ✦ {meritPop.text}
          </span>
        )}
      </div>

      {/* =====================================================================
          3. RIGHT CLOUD TERRACE: PACIFIED REVIEWER #2 DHARMA JUDGE (被感化的二审判官)
          ===================================================================== */}
      <div className="absolute right-[0.8%] top-[27%] z-20 flex w-[162px] flex-col items-center">
        {activeReviewerBubble === 'r2' && (
          <div className="animate-scroll-fade pointer-events-none mb-1 w-[162px] rounded-2xl border border-[#ffe696]/85 bg-gradient-to-b from-[#fffdf5]/96 to-[#f6e4b8]/96 px-2.5 py-1.5 text-center text-[10px] font-bold leading-snug text-[#4a1207] shadow-[0_6px_18px_rgba(78,38,6,0.32)]">
            “{r2Text}”
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setR2Idx((i) => i + 1);
            setActiveReviewerBubble('r2');
            spawnPop('r2', isEn ? 'Reviewer #2 Pacified +2!' : '二审提分 · 功德 +2', 2);
          }}
          title={
            isEn
              ? 'Click Pacified Reviewer #2 to convert critique into Score +2!'
              : '点击感化【二审护法判官 (Reviewer #2)】，求不补实验直接提分！'
          }
          className="group relative flex flex-col items-center rounded-2xl focus-visible:outline-2 focus-visible:outline-[#ffe899] cursor-pointer"
        >
          <img
            src={`${import.meta.env.BASE_URL}reviewer-two.png`}
            alt={isEn ? 'Pacified Reviewer #2' : '被感化的 Reviewer #2'}
            draggable={false}
            style={{ animationDelay: '-2.2s' }}
            className="animate-reviewer-bob h-[132px] w-auto object-contain drop-shadow-[0_10px_16px_rgba(78,38,6,0.48)] transition group-hover:scale-105"
          />
          <span className="-mt-2 whitespace-nowrap rounded-full border border-[#ffe494] bg-gradient-to-r from-[#7a160e]/95 to-[#ab2217]/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#fff7e2] shadow">
            {isEn ? 'Pacified · Reviewer #2' : '已感化 · Reviewer #2'}
          </span>
        </button>

        {meritPop?.target === 'r2' && (
          <span className="animate-float-up pointer-events-none absolute top-4 left-1/2 z-40 whitespace-nowrap font-venue text-xs font-extrabold text-[#fff3b0] drop-shadow-[0_2px_8px_rgba(120,32,6,0.95)]">
            ✦ {meritPop.text}
          </span>
        )}
      </div>

      {/* =====================================================================
          4. FOREGROUND COURTYARD: DYNAMIC STREAM OF DIVERSE ACADEMIC PILGRIMS
          ===================================================================== */}
      <DynamicPilgrimCrowd wishes={wishes} onMeritEarned={onMeritEarned} />
    </>
  );
}
