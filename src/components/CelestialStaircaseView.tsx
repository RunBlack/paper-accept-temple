import { useEffect, useMemo, useState } from 'react';
import { Flame, Crown, Clock, Layers, GraduationCap, Landmark } from 'lucide-react';
import { CONFERENCE_SHRINES, JOURNAL_SHRINES, SPECIAL_SHRINES } from '../data/shrines';
import {
  formatCcfddlCountdown,
  getConferenceRankTag,
  getShortDdlBadge,
  getSortedConferenceShrines,
  type CcfddlConference,
} from '../lib/ccfddl';
import { localizeShrineMeta, localizeShortVenueName, useLang } from '../lib/i18n';
import { DivineLightVFX } from './DivineLightVFX';
import { TempleCharactersLayer } from './TempleCharactersLayer';
import type { Shrine, WishRecord } from '../types';

interface CelestialStaircaseViewProps {
  selectedShrine: Shrine;
  shrineCounts: Record<string, number>;
  ccfddlMap?: Record<string, CcfddlConference>;
  wishes?: WishRecord[];
  onMeritEarned?: (delta: number) => void;
  onSelectShrine: (shrine: Shrine) => void;
  onEnterShrine: (shrine: Shrine) => void;
}

type ConfSortMode = 'ddl' | 'classic';

interface StairFlightSpec {
  tiers: number[];
  outerPct: number;
  widthPct: number;
  topPct: number;
  riserPx: number;
  realm: 'apex' | 'gold' | 'jade-gold' | 'jade';
}

/**
 * 11 Harmonic 3D Linear-Perspective Flights:
 * - Flight 0 (1 slot):   Tier 33 Summit (`凌霄金榜 · Best Paper 殿` / `Nature · Science · Cell`)
 * - Flights 1..7 (2+2+3+3+3+3+4 = 20 slots): Exact 20 CCF-A Conferences!
 * - Flights 8..10 (4+4+4 = 12 slots):        Exact 11 CCF-B Conferences + 1 CCF-C Hall!
 */
const PERSPECTIVE_FLIGHTS: StairFlightSpec[] = [
  { tiers: [33],             outerPct: 24.8, widthPct: 20.6, topPct: 18.2, riserPx: 8,  realm: 'apex' },
  { tiers: [31, 32],         outerPct: 22.1, widthPct: 22.2, topPct: 24.4, riserPx: 7,  realm: 'gold' },
  { tiers: [29, 30],         outerPct: 19.4, widthPct: 23.8, topPct: 30.7, riserPx: 8,  realm: 'gold' },
  { tiers: [26, 27, 28],     outerPct: 16.8, widthPct: 25.4, topPct: 37.1, riserPx: 8,  realm: 'gold' },
  { tiers: [23, 24, 25],     outerPct: 14.2, widthPct: 27.0, topPct: 43.6, riserPx: 9,  realm: 'jade-gold' },
  { tiers: [20, 21, 22],     outerPct: 11.7, widthPct: 28.5, topPct: 50.2, riserPx: 9,  realm: 'jade-gold' },
  { tiers: [17, 18, 19],     outerPct: 9.3,  widthPct: 30.0, topPct: 56.9, riserPx: 10, realm: 'jade' },
  { tiers: [13, 14, 15, 16], outerPct: 7.0,  widthPct: 31.4, topPct: 63.7, riserPx: 10, realm: 'jade' },
  { tiers: [9, 10, 11, 12],  outerPct: 4.8,  widthPct: 32.8, topPct: 70.6, riserPx: 11, realm: 'jade' },
  { tiers: [5, 6, 7, 8],     outerPct: 2.7,  widthPct: 34.1, topPct: 77.6, riserPx: 11, realm: 'jade' },
  { tiers: [1, 2, 3, 4],     outerPct: 0.8,  widthPct: 34.8, topPct: 84.6, riserPx: 12, realm: 'jade' },
];

/** 3D Perspective Monumental White-Jade & Molten-Gold Staircase SVG Architecture */
function MonumentalStaircaseSVG({
  activeSide,
  activeFlightIdx,
}: {
  activeSide: 'conference' | 'journal' | 'special';
  activeFlightIdx: number;
}) {
  const renderRampGeometry = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const isCurrentSide =
      activeSide === 'special' ||
      (isLeft && activeSide === 'conference') ||
      (!isLeft && activeSide === 'journal');

    const getXBounds = (f: StairFlightSpec) => {
      if (isLeft) {
        return { xOuter: f.outerPct * 16, xInner: (f.outerPct + f.widthPct) * 16 };
      }
      return {
        xInner: (100 - f.outerPct - f.widthPct) * 16,
        xOuter: (100 - f.outerPct) * 16,
      };
    };

    const topF = PERSPECTIVE_FLIGHTS[0];
    const botF = PERSPECTIVE_FLIGHTS[PERSPECTIVE_FLIGHTS.length - 1];
    const topB = getXBounds(topF);
    const botB = getXBounds(botF);
    const yTop = topF.topPct * 7.85 + 14;
    const yBot = botF.topPct * 7.85 + 50;

    const outerRailXTop = isLeft ? topB.xOuter - 9 : topB.xOuter + 9;
    const outerRailXBot = isLeft ? botB.xOuter - 16 : botB.xOuter + 16;
    const innerRailXTop = isLeft ? topB.xInner + 8 : topB.xInner - 8;
    const innerRailXBot = isLeft ? botB.xInner + 14 : botB.xInner - 14;

    return (
      <g key={side}>
        <polygon
          points={`${topB.xOuter},${yTop} ${topB.xInner},${yTop} ${botB.xInner},${yBot} ${botB.xOuter},${yBot}`}
          fill="url(#whiteJadeBody)"
          opacity="0.34"
        />

        {/* Central Imperial Vermilion-and-Gold Ascension Carpet */}
        {(() => {
          const topMid = (topB.xOuter + topB.xInner) / 2;
          const botMid = (botB.xOuter + botB.xInner) / 2;
          const topHalf = Math.abs(topB.xInner - topB.xOuter) * 0.18;
          const botHalf = Math.abs(botB.xInner - botB.xOuter) * 0.18;
          return (
            <g>
              <polygon
                points={`${topMid - topHalf},${yTop - 8} ${topMid + topHalf},${yTop - 8} ${
                  botMid + botHalf
                },${yBot} ${botMid - botHalf},${yBot}`}
                fill="url(#imperialCarpet)"
                opacity="0.86"
              />
              <line
                x1={topMid - topHalf}
                y1={yTop - 8}
                x2={botMid - botHalf}
                y2={yBot}
                stroke="#ffe99e"
                strokeWidth="2"
              />
              <line
                x1={topMid + topHalf}
                y1={yTop - 8}
                x2={botMid + botHalf}
                y2={yBot}
                stroke="#ffe99e"
                strokeWidth="2"
              />
            </g>
          );
        })()}

        {/* 11 Foreshortened 3D Trapezoidal Stair Treads & Chiseled 24K Gold Risers */}
        {PERSPECTIVE_FLIGHTS.map((flight, idx) => {
          const curr = getXBounds(flight);
          const prev = idx > 0 ? getXBounds(PERSPECTIVE_FLIGHTS[idx - 1]) : curr;
          const yStepFront = flight.topPct * 7.85 + 36;
          const yStepBack =
            idx > 0 ? PERSPECTIVE_FLIGHTS[idx - 1].topPct * 7.85 + 44 : yStepFront - 16;
          // idx 10 is bottom step, idx 0 is summit: light all steps from bottom up to activeFlightIdx!
          const litByAscension = isCurrentSide && idx >= activeFlightIdx;

          const xLFront = isLeft ? curr.xOuter : curr.xInner;
          const xRFront = isLeft ? curr.xInner : curr.xOuter;
          const xLBack = isLeft ? prev.xOuter : prev.xInner;
          const xRBack = isLeft ? prev.xInner : prev.xOuter;
          const riserH = flight.riserPx;

          return (
            <g key={`${side}-step-${idx}`}>
              <polygon
                points={`${xLBack},${yStepBack} ${xRBack},${yStepBack} ${xRFront},${yStepFront} ${xLFront},${yStepFront}`}
                fill={litByAscension ? 'url(#litGoldTread)' : 'url(#jadeTread)'}
                opacity={litByAscension ? 0.88 : 0.66}
              />

              <line
                x1={xLFront}
                y1={yStepFront}
                x2={xRFront}
                y2={yStepFront}
                stroke="#ffffff"
                strokeWidth="2.4"
              />

              <rect
                x={xLFront}
                y={yStepFront}
                width={Math.max(10, xRFront - xLFront)}
                height={riserH}
                rx={2}
                fill={litByAscension ? 'url(#activeGoldRiser)' : 'url(#goldRiser)'}
                stroke="#9c640c"
                strokeWidth="0.8"
              />

              <rect
                x={xLFront + 3}
                y={yStepFront + riserH}
                width={Math.max(10, xRFront - xLFront - 6)}
                height={Math.round(riserH * 0.62)}
                fill="rgba(68, 30, 3, 0.44)"
              />
            </g>
          );
        })}

        <polygon
          points={`${topB.xOuter},${yTop - 6} ${outerRailXTop},${yTop - 6} ${outerRailXBot},${yBot + 6} ${botB.xOuter},${yBot + 6}`}
          fill="url(#balustradeJade)"
          stroke="#c98e1e"
          strokeWidth="1.4"
        />

        <polygon
          points={`${topB.xInner},${yTop - 6} ${innerRailXTop},${yTop - 6} ${innerRailXBot},${yBot + 6} ${botB.xInner},${yBot + 6}`}
          fill="url(#balustradeJade)"
          stroke="#c98e1e"
          strokeWidth="1.4"
        />

        {PERSPECTIVE_FLIGHTS.map((flight, idx) => {
          const b = getXBounds(flight);
          const yPost = flight.topPct * 7.85 + 36;
          const postScale = 0.68 + (idx / 10) * 0.62;
          const hasLantern = idx === 0 || idx === 3 || idx === 7 || idx === 8 || idx === 10;

          return [b.xOuter, b.xInner].map((px, pIdx) => (
            <g
              key={`${side}-post-${idx}-${pIdx}`}
              transform={`translate(${px}, ${yPost}) scale(${postScale})`}
            >
              <rect
                x={-4.5}
                y={-17}
                width={9}
                height={21}
                rx={2}
                fill="#fffdf6"
                stroke="#b87e19"
                strokeWidth="1.2"
              />
              <circle
                cx={0}
                cy={-19}
                r={4.4}
                fill="url(#lanternFlame)"
                stroke="#965e07"
                strokeWidth="1"
              />
              {hasLantern && (
                <circle
                  cx={0}
                  cy={-20}
                  r={12}
                  fill="url(#lanternHalo)"
                  className="animate-ascend-pulse"
                />
              )}
            </g>
          ));
        })}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 1600 785"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
    >
      <defs>
        <linearGradient id="whiteJadeBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff7df" />
          <stop offset="50%" stopColor="#f7e3b5" />
          <stop offset="100%" stopColor="#ebcd8d" />
        </linearGradient>

        <linearGradient id="jadeTread" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fffef9" />
          <stop offset="100%" stopColor="#f0d69e" />
        </linearGradient>

        <linearGradient id="litGoldTread" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ffd460" />
        </linearGradient>

        <linearGradient id="goldRiser" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#a66c0e" />
          <stop offset="22%" stopColor="#ffe58f" />
          <stop offset="50%" stopColor="#fff7d4" />
          <stop offset="78%" stopColor="#ffe58f" />
          <stop offset="100%" stopColor="#a66c0e" />
        </linearGradient>

        <linearGradient id="activeGoldRiser" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#cf7e0a" />
          <stop offset="28%" stopColor="#fff2b0" />
          <stop offset="50%" stopColor="#ffffff" />
          <stop offset="72%" stopColor="#fff2b0" />
          <stop offset="100%" stopColor="#cf7e0a" />
        </linearGradient>

        <linearGradient id="imperialCarpet" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d93223" />
          <stop offset="50%" stopColor="#ab1d12" />
          <stop offset="100%" stopColor="#85130b" />
        </linearGradient>

        <linearGradient id="balustradeJade" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#f5e6c4" />
          <stop offset="100%" stopColor="#d9bd86" />
        </linearGradient>

        <radialGradient id="lanternFlame" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#ffe47a" />
          <stop offset="100%" stopColor="#cf8512" />
        </radialGradient>

        <radialGradient id="lanternHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(255, 238, 160, 0.9)" />
          <stop offset="55%" stopColor="rgba(255, 190, 62, 0.38)" />
          <stop offset="100%" stopColor="rgba(255, 190, 62, 0)" />
        </radialGradient>
      </defs>

      {renderRampGeometry('left')}
      {renderRampGeometry('right')}
    </svg>
  );
}

/** Floating Imperial Cloud Crest Banner beside the Outer Twin Heaven Stairways (strictly bounded so it never collides with the Grand Milestone Palaces in ZH or EN!) */
function HeavenStairwayCrest({
  title,
  subtitle,
  align,
  isEn,
  confSortMode,
  onToggleConfSort,
}: {
  title: string;
  subtitle: string;
  align: 'left' | 'right';
  isEn?: boolean;
  confSortMode?: ConfSortMode;
  onToggleConfSort?: (mode: ConfSortMode) => void;
}) {
  return (
    <div
      className={`absolute top-2.5 z-30 flex max-w-[17.4%] flex-col gap-1.5 ${
        align === 'left' ? 'left-[1.0%] items-start' : 'right-[1.0%] items-end pointer-events-none'
      }`}
    >
      <div className="relative flex flex-col gap-0.5 rounded-2xl border-2 border-[#ffe799] bg-gradient-to-r from-[#8c1b12]/95 via-[#b8281c]/95 to-[#8c1b12]/95 px-3.5 py-1.5 shadow-[0_8px_24px_rgba(95,30,8,0.45),0_0_20px_rgba(255,216,110,0.45)]">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 shrink-0 text-[#ffe89c]" />
          <span
            className={
              isEn
                ? 'font-venue-display truncate text-sm font-extrabold tracking-wider text-[#fff8e6] drop-shadow'
                : 'font-calligraphy truncate text-lg tracking-[0.18em] text-[#fff8e6] drop-shadow'
            }
          >
            {title}
          </span>
        </div>
        <span className="font-venue truncate rounded-full bg-[#ffe89c]/18 px-2 py-0.2 text-center text-[10px] font-bold text-[#ffe9a6]">
          {subtitle}
        </span>
      </div>

      {/* Interactive Conference Sort Toggle */}
      {align === 'left' && confSortMode && onToggleConfSort && (
        <div className="flex flex-col items-start gap-1">
          <div className="inline-flex rounded-xl border border-[#ffe494]/70 bg-[#421809]/92 p-0.5 text-[10.5px] shadow-lg backdrop-blur-md">
            <button
              type="button"
              onClick={() => onToggleConfSort('ddl')}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-bold transition cursor-pointer ${
                confSortMode === 'ddl'
                  ? 'bg-gradient-to-r from-[#c92f22] to-[#9c1d13] text-[#fff9eb] shadow'
                  : 'text-[#e3c89b] hover:text-white'
              }`}
            >
              <Clock className="h-3 w-3 shrink-0" />
              <span>{isEn ? 'By DDL↓' : 'A/B·急投序'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleConfSort('classic')}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-bold transition cursor-pointer ${
                confSortMode === 'classic'
                  ? 'bg-gradient-to-r from-[#c92f22] to-[#9c1d13] text-[#fff9eb] shadow'
                  : 'text-[#e3c89b] hover:text-white'
              }`}
            >
              <Layers className="h-3 w-3 shrink-0" />
              <span>{isEn ? 'Classic' : '经典重天'}</span>
            </button>
          </div>
          {confSortMode === 'ddl' && (
            <span className="rounded-lg border border-[#ffe494]/55 bg-[#4d1b0a]/85 px-2 py-0.5 text-[9.5px] font-semibold text-[#ffeab0] shadow">
              {isEn ? 'Red ≤30d · Rev=In Review' : '红标≤30天 · 审=审稿中'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function CelestialStaircaseView({
  selectedShrine,
  shrineCounts,
  ccfddlMap = {},
  wishes = [],
  onMeritEarned,
  onSelectShrine,
  onEnterShrine,
}: CelestialStaircaseViewProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';
  const [hovered, setHovered] = useState<Shrine | null>(null);
  const [confSortMode, setConfSortMode] = useState<ConfSortMode>('ddl');

  const activeInfo = hovered ?? selectedShrine;
  const activeMeta = localizeShrineMeta(activeInfo, lang);
  const activeCount = shrineCounts[activeInfo.id] ?? activeInfo.baseIncense;

  /**
   * Build exact 11-flight arrays (`Shrine[][]`) for Left (Conferences) and Right (Journals):
   * - In `'ddl'` mode on Left:
   *   Flight 0:  `Best Paper 凌霄殿`
   *   Flights 1..7 (20 slots): All 20 CCF-A conferences sorted with SOONEST upcoming DDL at Top-Left!
   *   Flights 8..10 (12 slots): All 11 CCF-B conferences sorted with SOONEST upcoming DDL at Top-Left + `CCF-C 总殿` at bottom anchor!
   */
  const leftFlightShrines = useMemo(() => {
    if (confSortMode === 'classic') {
      const byTier = new Map(CONFERENCE_SHRINES.map((s) => [s.tier, s]));
      return PERSPECTIVE_FLIGHTS.map((f) =>
        f.tiers.map((t) => byTier.get(t)).filter((s): s is Shrine => Boolean(s)),
      );
    }
    const sorted33 = getSortedConferenceShrines(CONFERENCE_SHRINES, ccfddlMap);
    let cursor = 0;
    return PERSPECTIVE_FLIGHTS.map((f) => {
      const slice = sorted33.slice(cursor, cursor + f.tiers.length);
      cursor += f.tiers.length;
      return slice;
    });
  }, [confSortMode, ccfddlMap]);

  const rightFlightShrines = useMemo(() => {
    const byTier = new Map(JOURNAL_SHRINES.map((s) => [s.tier, s]));
    return PERSPECTIVE_FLIGHTS.map((f) =>
      f.tiers.map((t) => byTier.get(t)).filter((s): s is Shrine => Boolean(s)),
    );
  }, []);

  // Determine which flight index (0..10) holds `activeInfo` so golden ascension step illumination matches exact visual position!
  const activeFlightIdx = useMemo(() => {
    if (activeInfo.ladder === 'special') return 0;
    const pool = activeInfo.ladder === 'conference' ? leftFlightShrines : rightFlightShrines;
    const found = pool.findIndex((row) => row.some((s) => s.id === activeInfo.id));
    return found >= 0 ? found : 1;
  }, [activeInfo, leftFlightShrines, rightFlightShrines]);

  const gradShrine = SPECIAL_SHRINES.find((s) => s.id === 'special-grad') ?? SPECIAL_SHRINES[0];
  const nsfcShrine = SPECIAL_SHRINES.find((s) => s.id === 'special-nsfc') ?? SPECIAL_SHRINES[1];

  const [mobileDomain, setMobileDomain] = useState<string>('all');
  const [isDesktopStage, setIsDesktopStage] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktopStage(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const matchesMobileDomain = (s: Shrine): boolean => {
    if (mobileDomain === 'all') return true;
    const hay = `${s.id} ${s.name} ${s.badge} ${s.blessing}`.toLowerCase();
    switch (mobileDomain) {
      case 'ai':
        return /neurips|icml|iclr|aaai|ijcai|ecml|jmlr|tnnls|neural|eswa|kbs|cyber|tpami/.test(hay);
      case 'cv':
        return /cvpr|iccv|eccv|acmmm|icme|siggraph|tog|tvcg|tip|ijcv|tcsvt|tmm|pattern|icassp|c-hall/.test(hay);
      case 'nlp':
        return /acl|emnlp|coling|kdd|sigir|www|cikm|wsdm|icdm|sigmod|vldb|tkde|information|csur/.test(hay);
      case 'sys':
        return /osdi|sosp|sigcomm|nsdi|mobicom|usenix|sp-ccs|tifs|tosem|tse|icra|t-ro/.test(hay);
      case 'med':
        return /miccai|tmi|media|cns|nature|science|urge|apex/.test(hay);
      default:
        return true;
    }
  };

  /** Monumental Double-Eave Imperial Golden Palace (`重檐歇山鎏金镇寺大殿`) flanking the Acceptance Deity */
  const renderSpecialSanctuaryPavilion = (shrine: Shrine, side: 'left' | 'right') => {
    const isGrad = shrine.id === 'special-grad';
    const active = activeInfo.id === shrine.id;
    const count = shrineCounts[shrine.id] ?? shrine.baseIncense;
    const Icon = isGrad ? GraduationCap : Landmark;
    const titleText = isGrad
      ? isEn
        ? 'GRADUATION SANCTUARY'
        : '毕业神殿'
      : isEn
        ? 'NSFC GRANT SANCTUARY'
        : '国自然神殿';
    const tags = isGrad
      ? isEn
        ? ['Check <2%', 'Blind AAA', 'Defense Pass']
        : ['查重秒过', '盲审全优 AAA', '答辩全票过']
      : isEn
        ? ['Youth Grant', 'General Grant', 'All-A Funded']
        : ['青基一击必中', '面上获批', '函评全A上会'];

    return (
      <div
        key={shrine.id}
        style={
          side === 'left'
            ? { left: '19.0%', width: '24.2%', top: '4px' }
            : { right: '19.0%', width: '24.2%', top: '4px' }
        }
        className="absolute z-30 flex flex-col items-center"
      >
        <button
          type="button"
          onMouseEnter={() => {
            setHovered(shrine);
            onSelectShrine(shrine);
          }}
          onMouseLeave={() => setHovered(null)}
          onClick={() => onEnterShrine(shrine)}
          title={
            isEn
              ? `Enter [${titleText}] to offer incense & draw fortunes`
              : `点击步入镇寺主殿【${shrine.name}】上香求签`
          }
          className="group relative flex w-full flex-col items-center focus:outline-none cursor-pointer"
        >
          {/* Blazing Imperial Golden Halo Behind the Grand Palace */}
          <div
            className={`pointer-events-none absolute -inset-3 rounded-3xl bg-radial from-[#fff5b5]/80 via-[#ffc642]/32 to-transparent blur-lg transition duration-200 ${
              active ? 'scale-110 opacity-100' : 'opacity-85 group-hover:scale-105 group-hover:opacity-100'
            }`}
          />

          {/* Monumental Double-Eave Tang/Song Golden Palace Roof (重檐歇山鎏金大殿顶 + 左右鎏金红宫灯) */}
          <svg
            viewBox="0 0 380 42"
            className="relative z-20 -mb-2 h-[33px] w-[105%] drop-shadow-[0_4px_10px_rgba(92,28,4,0.6)]"
          >
            <defs>
              <linearGradient id={`grandRoofGold-${shrine.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9e6008" />
                <stop offset="22%" stopColor="#ffdf73" />
                <stop offset="50%" stopColor="#fffbe0" />
                <stop offset="78%" stopColor="#ffdf73" />
                <stop offset="100%" stopColor="#9e6008" />
              </linearGradient>
            </defs>

            {/* Upper Imperial Flying Eave */}
            <path
              d="M52 21 Q78 15 104 7 L276 7 Q302 15 328 21 L310 24 L70 24 Z"
              fill={`url(#grandRoofGold-${shrine.id})`}
              stroke="#783d04"
              strokeWidth="1.2"
            />
            {/* Ridge Dragon-Owl Finials (左右鸱吻) */}
            <path d="M100 7 Q93 2 88 8 L104 9 Z" fill="#ffe896" stroke="#854606" strokeWidth="0.9" />
            <path d="M280 7 Q287 2 292 8 L276 9 Z" fill="#ffe896" stroke="#854606" strokeWidth="0.9" />

            {/* Lower Wide Double Flying Eave */}
            <path
              d="M8 36 Q38 29 74 20 L306 20 Q342 29 372 36 L354 39 L26 39 Z"
              fill={`url(#grandRoofGold-${shrine.id})`}
              stroke="#783d04"
              strokeWidth="1.3"
            />
            {/* Crimson Palace Frieze Beam */}
            <rect x="64" y="21" width="252" height="5.5" rx="1.5" fill="#9c1910" stroke="#ffe799" strokeWidth="0.9" />

            {/* Hanging Golden-Trimmed Crimson Palace Lanterns under Left & Right Eaves */}
            <g>
              <line x1="25" y1="36" x2="25" y2="41" stroke="#ffe899" strokeWidth="1.2" />
              <circle cx="25" cy="40" r="3.6" fill="#e03124" stroke="#ffe899" strokeWidth="1" />
              <line x1="355" y1="36" x2="355" y2="41" stroke="#ffe899" strokeWidth="1.2" />
              <circle cx="355" cy="40" r="3.6" fill="#e03124" stroke="#ffe899" strokeWidth="1" />
            </g>

            {/* Center Flaming Cintamani Pearl Spire (宝顶火焰金珠) */}
            <circle cx="190" cy="5.5" r="4.8" fill="#fff9d6" stroke="#b56c0c" strokeWidth="1.3" />
          </svg>

          {/* Grand Imperial Vermilion-and-Gold Sanctuary Facade */}
          <div
            className={`relative z-10 flex w-full flex-col justify-between overflow-hidden rounded-2xl border-2 px-3.5 pt-2.5 pb-2 transition-all duration-150 ${
              active
                ? 'border-[#fff7c2] bg-gradient-to-b from-[#d92f20] via-[#ab1c11] to-[#751008] shadow-[0_5px_0_#4d0803,0_0_32px_rgba(255,222,108,0.98)] -translate-y-0.5'
                : 'border-[#ffe694] bg-gradient-to-b from-[#b52317]/97 via-[#8c160d]/97 to-[#610d06]/98 shadow-[0_4.5px_0_#470803,0_12px_28px_rgba(88,22,6,0.55)] group-hover:border-[#fff4bd] group-hover:brightness-108 group-hover:-translate-y-0.5'
            }`}
          >
            {/* Left & Right Carved Gold Palace Pillar Trim */}
            <span className="pointer-events-none absolute bottom-0 left-1.5 top-0 w-[3px] bg-gradient-to-b from-[#ffe899]/75 via-[#d99b26]/45 to-[#ffe899]/75" />
            <span className="pointer-events-none absolute bottom-0 right-1.5 top-0 w-[3px] bg-gradient-to-b from-[#ffe899]/75 via-[#d99b26]/45 to-[#ffe899]/75" />
            <span className="pointer-events-none absolute inset-x-3 top-0.5 h-[1px] bg-[#fff4bf]/85" />

            {/* Top Row: Supreme Imperial Seal + Live Incense Counter */}
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-[#fff3b0] via-[#f0be48] to-[#fff3b0] px-2 py-[1.5px] text-[10px] font-black tracking-wider text-[#591105] shadow-xs">
                <Crown className="h-2.5 w-2.5" />
                <span>{isEn ? 'SUPREME HALL' : '镇寺主殿'}</span>
              </span>

              <span className="font-venue inline-flex items-center gap-1 rounded-full border border-[#ffe89c]/40 bg-black/32 px-2 py-[1px] text-[10px] font-extrabold text-[#fff3bd]">
                <span>🔥 {isEn ? 'Incense' : '香火'}</span>
                <span>{count.toLocaleString()}</span>
              </span>
            </div>

            {/* Center Row: Monumental Golden Plaque Title */}
            <div className="my-1 flex items-center justify-center gap-2 px-1">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#ffe99e]/70 bg-[#ffe694]/20 shadow-inner">
                <Icon className="h-4.5 w-4.5 text-[#fff2b2]" />
              </div>
              <span
                className={
                  isEn
                    ? 'font-venue-display truncate text-[16.5px] font-black tracking-wider text-[#fffaf0] drop-shadow-[0_2px_8px_rgba(255,214,94,0.55)] 2xl:text-[18px]'
                    : 'font-calligraphy truncate text-[25px] leading-none tracking-[0.18em] text-[#fffaf0] drop-shadow-[0_2px_10px_rgba(255,214,94,0.65)] 2xl:text-[27px]'
                }
              >
                {titleText}
              </span>
            </div>

            {/* Bottom Row: 3 Sacred Blessing Tags + Enter Seal */}
            <div className="mt-0.5 flex items-center justify-between gap-1 border-t border-[#ffe699]/28 pt-1.5 px-1">
              <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-venue truncate rounded border border-[#ffe699]/40 bg-[#420b05]/55 px-1.5 py-[1px] text-[9.5px] font-bold text-[#ffeaad]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <span className="font-venue shrink-0 rounded-md bg-[#ffe89c] px-1.5 py-[1.5px] text-[9.5px] font-black text-[#611106] shadow-xs transition group-hover:bg-white">
                {isEn ? 'Pray →' : '入殿 →'}
              </span>
            </div>
          </div>
        </button>
      </div>
    );
  };

  const renderDiagonalFlights = (flightRows: Shrine[][], side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const isDdlConf = isLeft && confSortMode === 'ddl';

    return PERSPECTIVE_FLIGHTS.map((flight, flightIdx) => {
      const rowShrines = flightRows[flightIdx] ?? [];
      const posStyle: React.CSSProperties = isLeft
        ? {
            left: `${flight.outerPct}%`,
            width: `${flight.widthPct}%`,
            top: `${flight.topPct}%`,
          }
        : {
            right: `${flight.outerPct}%`,
            width: `${flight.widthPct}%`,
            top: `${flight.topPct}%`,
          };

      const isApex = flightIdx === 0;
      // In DDL mode on Left: Flights 1..7 are CCF-A (warm imperial gold-jade), Flights 8..10 are CCF-B (pearl white-jade)
      const isCcfAZone = isLeft && flightIdx >= 1 && flightIdx <= 7;
      const isGoldRealm = isDdlConf ? flightIdx >= 1 && flightIdx <= 4 : flight.realm === 'gold';
      const isJadeGold = isDdlConf ? isCcfAZone && flightIdx >= 5 : flight.realm === 'jade-gold';

      return (
        <div
          key={`${side}-flight-${flightIdx}`}
          style={posStyle}
          className="absolute z-20 flex items-center"
        >
          {/* Floating CCF-A / CCF-B Zone Seal Markers outside the Left Outer Balustrade */}
          {isDdlConf && flightIdx === 1 && (
            <div className="pointer-events-none absolute -left-[84px] top-1/2 -translate-y-1/2">
              <div className="flex items-center gap-1 rounded-full border border-[#ffe899] bg-gradient-to-r from-[#9e1d13] to-[#c72d20] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#fff8eb] shadow-[0_4px_12px_rgba(120,22,12,0.5)]">
                <span>CCF-A</span>
                <span className="text-[#ffe696]">{isEn ? 'DDL↓' : '急↓'}</span>
              </div>
            </div>
          )}

          {isDdlConf && flightIdx === 8 && (
            <div className="pointer-events-none absolute -left-[74px] top-1/2 -translate-y-1/2">
              <div className="flex items-center gap-1 rounded-full border border-[#9ef0d2] bg-gradient-to-r from-[#125e49] to-[#1a7d62] px-2 py-0.5 text-[10px] font-extrabold text-[#f2fff9] shadow-[0_4px_12px_rgba(12,72,54,0.5)]">
                <span>CCF-B</span>
                <span className="text-[#ffe899]">{isEn ? 'DDL↓' : '急↓'}</span>
              </div>
            </div>
          )}

          <div
            className={`grid w-full gap-1.5 px-1.5 ${
              flight.tiers.length === 1
                ? 'grid-cols-1'
                : flight.tiers.length === 2
                  ? 'grid-cols-2'
                  : flight.tiers.length === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-4'
            }`}
          >
            {rowShrines.map((shrine) => {
              const active = shrine.id === activeInfo.id;
              const rankTag = getConferenceRankTag(shrine);
              const ddlBadge = isDdlConf ? getShortDdlBadge(ccfddlMap[shrine.id], lang) : null;

              let cardStyle = '';
              let badgeStyle = '';

              if (active || isApex) {
                cardStyle =
                  'border-[#fff0a8] bg-gradient-to-b from-[#cf2d1f] via-[#a31d12] to-[#7a120a] text-[#fffdf5] shadow-[0_3px_0_#590b05,0_0_22px_rgba(255,216,102,0.88)] -translate-y-0.5';
                badgeStyle = 'bg-[#ffe899] text-[#5c1208] shadow-sm';
              } else if (isGoldRealm) {
                cardStyle =
                  'border-[#fff5c4] bg-gradient-to-b from-[#fff8db] via-[#f7d377] to-[#e3ab36] text-[#380e04] shadow-[0_3px_0_#a66d0e,0_6px_14px_rgba(110,60,6,0.34)] hover:brightness-105 hover:-translate-y-0.5';
                badgeStyle = 'bg-[#9e1f15] text-[#fff8eb]';
              } else if (isJadeGold) {
                cardStyle =
                  'border-[#f0c35e] bg-gradient-to-b from-[#fffdf4] via-[#fae7b9] to-[#edd08e] text-[#2e1005] shadow-[0_3px_0_#b57e1d,0_5px_12px_rgba(95,52,8,0.28)] hover:from-[#ffffff] hover:to-[#f7dc9c] hover:-translate-y-0.5';
                badgeStyle = isLeft
                  ? 'bg-[#9e1f15] text-[#fff7e8]'
                  : 'bg-[#146952] text-[#f2fff9]';
              } else {
                cardStyle =
                  'border-[#e3b859] bg-gradient-to-b from-[#ffffff] via-[#fbf0d4] to-[#eedaa4] text-[#291005] shadow-[0_3.5px_0_#b37e22,0_6px_14px_rgba(82,44,6,0.28)] hover:from-[#ffffff] hover:to-[#fae6b6] hover:-translate-y-0.5';
                badgeStyle = isDdlConf
                  ? rankTag === 'B'
                    ? 'bg-[#176953] text-[#f2fff9]'
                    : 'bg-[#6e4818] text-[#fff7e8]'
                  : isLeft
                    ? 'bg-[#7d2818]/92 text-[#fff6e6]'
                    : 'bg-[#176650]/92 text-[#f2fff9]';
              }

              return (
                <button
                  key={shrine.id}
                  type="button"
                  onMouseEnter={() => {
                    setHovered(shrine);
                    onSelectShrine(shrine);
                  }}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => onEnterShrine(shrine)}
                  className={`group relative flex items-center justify-center gap-1 rounded-lg border-[1.5px] px-1 transition-all duration-150 cursor-pointer ${
                    isApex ? 'py-1.5' : 'py-1'
                  } ${cardStyle}`}
                >
                  <span className="pointer-events-none absolute inset-x-1.5 top-0 h-[1px] bg-white/85" />

                  {/* Left Badge: CCF Rank ('A' / 'B' / 'C') in DDL mode, or Tier Number (1..33) in Classic/Journal mode */}
                  <span
                    className={`font-venue shrink-0 rounded px-1 py-[0.5px] text-[9.5px] font-extrabold leading-tight ${badgeStyle}`}
                  >
                    {isDdlConf && !isApex ? rankTag : shrine.tier}
                  </span>

                  {/* Crisp Upright Venue Name Facing Viewer */}
                  <span
                    className={`font-venue truncate font-extrabold tracking-tight ${
                      isApex
                        ? 'text-[14px] sm:text-[14.5px]'
                        : flight.tiers.length === 2
                          ? 'text-[12px] sm:text-[12.5px]'
                          : flight.tiers.length === 3
                            ? 'text-[11px] sm:text-[11.5px]'
                            : 'text-[10.5px] sm:text-[11px]'
                    }`}
                  >
                    {localizeShortVenueName(shrine.name, lang)}
                  </span>

                  {/* Right Compact Live CCFDDL Countdown Tag (e.g. '今日', '9d', '42d', '审') */}
                  {ddlBadge && !isApex && (
                    <span
                      className={`font-venue shrink-0 rounded px-1 py-[0.5px] text-[9px] font-extrabold leading-tight ${
                        ddlBadge.status === 'urgent'
                          ? active
                            ? 'bg-[#ffe896] text-[#6e1107]'
                            : 'bg-[#c9281d] text-[#fffdf5] shadow-xs'
                          : ddlBadge.status === 'open'
                            ? active
                              ? 'bg-white/25 text-[#fff9eb]'
                              : 'bg-[#7d4908]/16 text-[#592f04]'
                            : active
                              ? 'bg-black/25 text-[#f2d6b3]'
                              : 'bg-black/8 text-[#785732]'
                      }`}
                    >
                      {ddlBadge.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    });
  };

  return (
    <div className="relative z-10 mx-auto mt-1.5 w-full max-w-[1740px] px-2 pb-8 sm:px-4">
      {/* Desktop & Scaled-Laptop (1024px+ `lg:block`) 3D Linear-Perspective Heaven-Ascension Stage!
          Only mounts heavy Canvas/Characters when viewport >= 1024px (eliminates hidden mobile Canvas drain!) */}
      {isDesktopStage && (
        <div className="relative hidden h-[735px] w-full origin-top lg:block xl:h-[795px]">
          <HeavenStairwayCrest
            title={isEn ? 'CONFERENCES' : '顶会天梯'}
            subtitle={
              isEn
                ? confSortMode === 'ddl'
                  ? 'CCF-A/B · Soonest DDL'
                  : '33 Heavens'
                : confSortMode === 'ddl'
                  ? 'A/B分级 · 截稿时间序'
                  : '三十三重登天金阶'
            }
            align="left"
            isEn={isEn}
            confSortMode={confSortMode}
            onToggleConfSort={setConfSortMode}
          />
          <HeavenStairwayCrest
            title={isEn ? 'JOURNALS' : '顶刊天梯'}
            subtitle={isEn ? '33 Celestial Tiers' : '三十三重登天金阶'}
            align="right"
            isEn={isEn}
          />

          <MonumentalStaircaseSVG
            activeSide={activeInfo.ladder}
            activeFlightIdx={activeFlightIdx}
          />

          <DivineLightVFX
            activeVenueName={localizeShortVenueName(activeInfo.name, lang)}
            activeTier={activeInfo.tier}
            activeShrineId={activeInfo.id}
          />

          <TempleCharactersLayer
            activeVenueName={localizeShortVenueName(activeInfo.name, lang)}
            activeShrineId={activeInfo.id}
            wishes={wishes}
            onMeritEarned={onMeritEarned}
          />

          {gradShrine && renderSpecialSanctuaryPavilion(gradShrine, 'left')}
          {nsfcShrine && renderSpecialSanctuaryPavilion(nsfcShrine, 'right')}

          {renderDiagonalFlights(leftFlightShrines, 'left')}
          {renderDiagonalFlights(rightFlightShrines, 'right')}

          <div className="absolute -bottom-6 left-1/2 z-30 flex w-[300px] -translate-x-1/2 flex-col items-center xl:w-[328px]">
            <button
              type="button"
              onClick={() => onEnterShrine(activeInfo)}
              className="group relative flex flex-col items-center rounded-2xl focus-visible:outline-2 focus-visible:outline-[#ffe899] cursor-pointer"
              title={`点击万卷论文大香炉，立即步入【${activeInfo.name}】上香祈福`}
            >
              <div className="pointer-events-none absolute -top-10 h-44 w-44 rounded-full bg-radial from-[#fff2b2]/65 via-[#ffca58]/25 to-transparent blur-xl transition group-hover:scale-110" />

              <div className="pointer-events-none absolute -top-9 flex gap-3">
                <span
                  className="h-5 w-5 rounded-full bg-[#fff8dc]/55 blur-sm animate-smoke-drift"
                  style={{ animationDelay: '0s' }}
                />
                <span
                  className="h-6 w-6 rounded-full bg-[#fff4c8]/65 blur-sm animate-smoke-drift"
                  style={{ animationDelay: '1.1s' }}
                />
                <span
                  className="h-5 w-5 rounded-full bg-[#fff8dc]/55 blur-sm animate-smoke-drift"
                  style={{ animationDelay: '2.2s' }}
                />
              </div>

              <div className="relative z-10 -mb-8 flex items-end justify-center gap-2.5">
                <div className="flex flex-col items-center">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ff6a1a] shadow-[0_0_8px_#ff8c38]" />
                  <span className="h-8 w-[2.5px] bg-gradient-to-b from-[#fff0b3] to-[#9e221b]" />
                </div>
                <div className="flex flex-col items-center">
                  <span className="h-2 w-2 rounded-full bg-[#ff7b24] shadow-[0_0_10px_#ffa248]" />
                  <span className="h-11 w-[3px] bg-gradient-to-b from-[#fff7d1] to-[#9e221b]" />
                </div>
                <div className="flex flex-col items-center">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ff6a1a] shadow-[0_0_8px_#ff8c38]" />
                  <span className="h-8 w-[2.5px] bg-gradient-to-b from-[#fff0b3] to-[#9e221b]" />
                </div>
              </div>

              <img
                src={`${import.meta.env.BASE_URL}censer-bronze.png`}
                alt="万卷论文大香炉"
                width={144}
                height={144}
                draggable={false}
                className="relative z-20 h-32 w-32 object-contain drop-shadow-[0_14px_20px_rgba(52,24,4,0.65)] transition duration-200 group-hover:scale-105 xl:h-36 xl:w-36"
              />

              <div className="relative z-30 -mt-2.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-[#ffe899] bg-gradient-to-r from-[#8c1b12] via-[#bd281c] to-[#8c1b12] px-4 py-1 text-xs font-extrabold text-[#fff9e8] shadow-[0_6px_18px_rgba(95,22,12,0.55)] transition group-hover:brightness-110">
                <Flame className="h-3.5 w-3.5 shrink-0 text-[#ffe899]" />
                <span>{isEn ? 'Grand Paper Censer · Offer Incense' : '万卷论文大香炉 · 步入上香'}</span>
              </div>
            </button>

            <div className="mt-1.5 w-full rounded-xl border border-[#e8bc5a] bg-gradient-to-b from-[#fffdf7]/96 to-[#f5e3b8]/96 px-3 py-1.5 text-center shadow-[0_6px_18px_rgba(78,40,6,0.28)]">
              <div className="font-venue flex items-center justify-center gap-1.5 text-[11.5px] font-extrabold text-[#381205]">
                <span className="shrink-0 rounded bg-[#a82218] px-1.5 py-0.5 text-[10px] text-[#fff8eb]">
                  {activeInfo.ladder === 'special'
                    ? isEn
                      ? 'Supreme'
                      : '镇寺圣殿'
                    : activeInfo.ladder === 'conference'
                      ? activeInfo.tier === 33
                        ? isEn
                          ? 'Apex·33'
                          : '顶会·33重'
                        : `CCF-${getConferenceRankTag(activeInfo)}`
                      : isEn
                        ? `J·Tier ${activeInfo.tier}`
                        : `顶刊·第${activeInfo.tier}重`}
                </span>
                <span className="truncate">{localizeShortVenueName(activeInfo.name, lang)}</span>
                <span className="shrink-0 text-[#9e5810]">
                  · {isEn ? 'Incense' : '香火'} {activeCount.toLocaleString()}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10.5px] font-medium text-[#693610]">
                {formatCcfddlCountdown(ccfddlMap[activeInfo.id], lang) ?? activeMeta.blessing}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Responsive Mobile / Tablet Stacked Ascending Staircases (< 1024px `lg:hidden`) */}
      <div className="space-y-4 pt-2 pb-6 lg:hidden">
        {/* Domain Filter Pills for fast mobile discovery across 68 sanctuaries */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'all', zh: '全部 68 殿', en: 'All 68' },
            { id: 'ai', zh: 'AI · 机器学习', en: 'AI / ML' },
            { id: 'cv', zh: '视觉 · 多媒体', en: 'CV / Media' },
            { id: 'nlp', zh: 'NLP · 数据检索', en: 'NLP / Data' },
            { id: 'sys', zh: '系统 · 网络安全', en: 'Sys / Sec' },
            { id: 'med', zh: '医学 · 综合顶刊', en: 'Med / CNS' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileDomain(tab.id)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer ${
                mobileDomain === tab.id
                  ? 'border-[#ffe899] bg-[#b52519] text-[#fff9eb] shadow'
                  : 'border-[#ffe28a]/30 bg-black/35 text-[#e6cfa5]'
              }`}
            >
              {isEn ? tab.en : tab.zh}
            </button>
          ))}
        </div>
        {/* Supreme Twin Milestone Sanctuaries Banner on Mobile / Tablet */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SPECIAL_SHRINES.map((shrine) => {
            const isGrad = shrine.id === 'special-grad';
            const Icon = isGrad ? GraduationCap : Landmark;
            const count = shrineCounts[shrine.id] ?? shrine.baseIncense;
            return (
              <button
                key={shrine.id}
                type="button"
                onClick={() => onEnterShrine(shrine)}
                className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#ffe694] bg-gradient-to-r from-[#9e1d13] via-[#bd291c] to-[#87160d] px-4 py-2.5 text-left shadow-lg cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-[#ffe899] px-1.5 py-0.5 text-[10px] font-black text-[#5c1207]">
                      {isEn ? 'SUPREME' : '镇寺圣殿'}
                    </span>
                    <Icon className="h-4 w-4 text-[#ffe89c]" />
                    <span className="font-calligraphy truncate text-lg text-[#fff9e8]">
                      {isGrad
                        ? isEn
                          ? 'Graduation Sanctuary'
                          : '毕业神殿'
                        : isEn
                          ? 'NSFC Grant Sanctuary'
                          : '国自然神殿'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[#ffe5a3]">
                    {isGrad
                      ? isEn
                        ? 'Plagiarism · Blind Review AAA · Oral Defense'
                        : '查重一次过 · 盲审全优 AAA · 答辩全票通过'
                      : isEn
                        ? 'NSFC Youth / General Grants · All-A Funded'
                        : '青基 / 面上 / 博后 · 函评全 A 上会必中'}
                  </p>
                </div>
                <span className="font-venue shrink-0 rounded-xl bg-black/30 px-2.5 py-1 text-xs font-extrabold text-[#ffe89c]">
                  🔥 {count.toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        {[
          {
            title: isEn ? 'CONFERENCES' : '顶会天梯',
            subtitle: isEn
              ? confSortMode === 'ddl'
                ? 'CCF-A/B · Soonest DDL'
                : '33 Heavens'
              : confSortMode === 'ddl'
                ? 'A/B分级 · 急投置顶'
                : '三十三重登天金阶',
            rows: leftFlightShrines,
            isConf: true,
          },
          {
            title: isEn ? 'JOURNALS' : '顶刊天梯',
            subtitle: isEn ? '33 Celestial Tiers' : '三十三重登天金阶',
            rows: rightFlightShrines,
            isConf: false,
          },
        ].map(({ title, subtitle, rows, isConf }) => (
          <div
            key={title}
            className="rounded-2xl border border-[#ffe494]/60 bg-[#3d1f0b]/65 p-3 backdrop-blur-md"
          >
            <div className="mb-2.5 flex flex-wrap items-center justify-center gap-2">
              <Crown className="h-4 w-4 text-[#ffe89c]" />
              <span className="font-calligraphy text-lg text-[#fff6e0]">{title}</span>
              <span className="font-venue text-xs text-[#f2cf83]">{subtitle}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              {PERSPECTIVE_FLIGHTS.map((flight, idx) => (
                <div
                  key={`${title}-m-${idx}`}
                  style={{ width: `${54 + idx * 4.6}%` }}
                  className={`grid gap-1 ${
                    flight.tiers.length === 1
                      ? 'grid-cols-1'
                      : flight.tiers.length === 2
                        ? 'grid-cols-2'
                        : flight.tiers.length === 3
                          ? 'grid-cols-3'
                          : 'grid-cols-4'
                  }`}
                >
                  {((rows[idx] ?? []).filter(matchesMobileDomain)).map((s) => {
                    const active = s.id === activeInfo.id;
                    const rank = getConferenceRankTag(s);
                    const ddl =
                      isConf && confSortMode === 'ddl'
                        ? getShortDdlBadge(ccfddlMap[s.id], lang)
                        : null;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onEnterShrine(s)}
                        className={`font-venue flex items-center justify-center gap-1 truncate rounded-md border px-1.5 py-1 text-[11px] font-extrabold ${
                          active || idx === 0
                            ? 'border-[#ffe899] bg-[#b52519] text-[#fff9eb]'
                            : 'border-[#e6bc5c] bg-[#fbf0d4] text-[#2c1005]'
                        }`}
                      >
                        <span>{isConf && confSortMode === 'ddl' && idx > 0 ? rank : s.tier}</span>
                        <span className="truncate">{localizeShortVenueName(s.name, lang)}</span>
                        {ddl && idx > 0 && (
                          <span className="text-[9.5px] opacity-85">{ddl.label}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
