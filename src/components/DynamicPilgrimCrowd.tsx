import { useEffect, useRef, useState } from 'react';
import { localizeWishRecord, useLang } from '../lib/i18n';
import { soundEngine } from '../lib/sound';
import type { WishRecord } from '../types';

interface DynamicPilgrimCrowdProps {
  wishes: WishRecord[];
  onMeritEarned?: (delta: number) => void;
  /** Compact mode for inside ShrineHall beside the 3D censer */
  compact?: boolean;
}

type OutfitKind =
  | 'phd-gown'
  | 'ms-gown'
  | 'hoodie'
  | 'hanfu-red'
  | 'hanfu-jade'
  | 'lab-coat'
  | 'pi-blazer'
  | 'cardigan';

type HatKind = 'mortarboard' | 'scholar-cap' | 'bun' | 'ponytail' | 'short' | 'bob' | 'beret';

interface PersonaSpec {
  roleZh: string;
  roleEn: string;
  outfit: OutfitKind;
  hat: HatKind;
  glasses: boolean;
  primaryColor: string;
  trimColor: string;
  skinColor: string;
  wishZh: string;
  wishEn: string;
}

const PERSONA_CATALOG: PersonaSpec[] = [
  {
    roleZh: '应届博士 · 李同学',
    roleEn: 'Graduating PhD',
    outfit: 'phd-gown',
    hat: 'mortarboard',
    glasses: true,
    primaryColor: '#1f2333',
    trimColor: '#c92a1f',
    skinColor: '#fce0c8',
    wishZh: '大论文双盲外审求全优 AAA，六月准时毕业！',
    wishEn: 'Praying for All-A blind thesis reviews & June graduation!',
  },
  {
    roleZh: '申基青椒 · 陈老师',
    roleEn: 'Junior PI (NSFC)',
    outfit: 'pi-blazer',
    hat: 'short',
    glasses: true,
    primaryColor: '#37475e',
    trimColor: '#e6b84c',
    skinColor: '#f7d5b9',
    wishZh: '青基本子求五审全 A 强推上会，八月必中！',
    wishEn: 'May all 5 NSFC mail reviewers score Grade-A!',
  },
  {
    roleZh: '海淀炼丹师',
    roleEn: 'GPU Alchemist',
    outfit: 'hoodie',
    hat: 'short',
    glasses: true,
    primaryColor: '#2c4a70',
    trimColor: '#ffe082',
    skinColor: '#fae0ca',
    wishZh: '八卡 H100 彻夜不 OOM，CVPR 直通 Oral！',
    wishEn: 'Zero CUDA OOM tonight — straight to CVPR Oral!',
  },
  {
    roleZh: '汉服祈福师姐',
    roleEn: 'Hanfu Scholar',
    outfit: 'hanfu-red',
    hat: 'bun',
    glasses: false,
    primaryColor: '#b52b21',
    trimColor: '#ffe699',
    skinColor: '#ffe5d0',
    wishZh: '敬奉赛博金香，求 ACL 主会一投即中！',
    wishEn: 'Offering golden incense for direct ACL Main Track!',
  },
  {
    roleZh: '实验组博后',
    roleEn: 'Lab Postdoc',
    outfit: 'lab-coat',
    hat: 'ponytail',
    glasses: true,
    primaryColor: '#f5f7fa',
    trimColor: '#3b82f6',
    skinColor: '#fce2cc',
    wishZh: '补充实验一次收敛，Nature 子刊小修直录！',
    wishEn: 'Clean extra experiments & Minor Revision Accept!',
  },
  {
    roleZh: '硕士毕业生 · 林同学',
    roleEn: 'Master Candidate',
    outfit: 'ms-gown',
    hat: 'mortarboard',
    glasses: false,
    primaryColor: '#1e3a6e',
    trimColor: '#60a5fa',
    skinColor: '#fbdcc4',
    wishZh: '查重 1.5% 已过，求下周答辩全票通过！',
    wishEn: '1.5% check passed — praying for unanimous defense!',
  },
  {
    roleZh: 'Rebuttal 逆袭人',
    roleEn: 'ICLR Author',
    outfit: 'cardigan',
    hat: 'beret',
    glasses: false,
    primaryColor: '#8c4a27',
    trimColor: '#f7d88b',
    skinColor: '#ffe4ce',
    wishZh: '诚心三拜，求 Reviewer #2 回心转意提 2 分！',
    wishEn: 'Three sincere bows — Reviewer #2 please raise +2!',
  },
  {
    roleZh: '国风书生 · 周博',
    roleEn: 'Classical Theorist',
    outfit: 'hanfu-jade',
    hat: 'scholar-cap',
    glasses: false,
    primaryColor: '#1e6b58',
    trimColor: '#f0cf7b',
    skinColor: '#f9d9be',
    wishZh: '十八页定理无懈可击，NeurIPS 稳拿 Spotlight！',
    wishEn: 'Airtight proofs — praying for NeurIPS Spotlight!',
  },
  {
    roleZh: '面上冲刺王教授',
    roleEn: 'Senior Grant PI',
    outfit: 'pi-blazer',
    hat: 'short',
    glasses: true,
    primaryColor: '#4a3525',
    trimColor: '#f0c456',
    skinColor: '#f5cfa8',
    wishZh: '面上项目二战冲刺，愿今年会评全票立项！',
    wishEn: 'General Grant Round 2 — praying for full funding!',
  },
  {
    roleZh: '顶刊催审学子',
    roleEn: 'TPAMI Submitter',
    outfit: 'hoodie',
    hat: 'bob',
    glasses: true,
    primaryColor: '#6b2d5c',
    trimColor: '#fbd38d',
    skinColor: '#ffe3cc',
    wishZh: 'TPAMI Under Review 四个月，求 AE 速发小修！',
    wishEn: '4 months Under Review at TPAMI — Minor Rev soon!',
  },
  {
    roleZh: '具身机器人博士',
    roleEn: 'Robotics PhD',
    outfit: 'hoodie',
    hat: 'ponytail',
    glasses: false,
    primaryColor: '#23574b',
    trimColor: '#9ef0d2',
    skinColor: '#fbdcc2',
    wishZh: '真机 Demo 零炸机，ICRA / T-RO 双双上岸！',
    wishEn: 'Zero hardware failures — smooth ICRA & T-RO Accept!',
  },
  {
    roleZh: '系统组大师兄',
    roleEn: 'Systems Hacker',
    outfit: 'cardigan',
    hat: 'short',
    glasses: true,
    primaryColor: '#5c2620',
    trimColor: '#ffd97d',
    skinColor: '#f7d4b6',
    wishZh: '三万行代码吞吐翻十倍，求 OSDI 稳稳录用！',
    wishEn: '10x throughput gain — praying for OSDI Acceptance!',
  },
];

interface PilgrimAgent {
  id: number;
  side: 'left' | 'right';
  lane: 0 | 1; // 0 = inner prayer cushion, 1 = outer prayer cushion
  persona: PersonaSpec;
  customWishZh?: string;
  customWishEn?: string;
  x: number;
  targetX: number;
  spawnX: number;
  y: number;
  scale: number;
  state: 'walking-in' | 'bowing' | 'blessed' | 'walking-out';
  timer: number;
  bowDuration: number;
  walkPhase: number;
  speed: number;
}

interface IncenseSpark {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  t: number;
  speed: number;
}

/**
 * 60fps Living Academic Pilgrim Stream (`川流不息的百变科研香客朝圣流`):
 * - Replaces static rigid PNG cutouts with an organic, continuously rotating stream of 12+ diverse
 *   researcher archetypes (PhDs in mortarboards & gowns, Junior PIs with grant scrolls, Hoodie GPU
 *   alchemists, Lab-coat postdocs, Hanfu scholars, Master's graduates) who:
 *   1. Stroll naturally onto the white-jade altar terrace from left & right courtyards
 *   2. Stop at embroidered crimson prayer cushions (`蒲团`)
 *   3. Lift 3 burning incense sticks and bow deeply 3 times (`虔诚三拜`)
 *   4. Release golden incense prayer sparks that arc smoothly into the central Grand Paper Censer
 *   5. Glow with golden acceptance karma, smile, and walk off as fresh visitors arrive!
 */
export function DynamicPilgrimCrowd({
  wishes,
  onMeritEarned,
  compact = false,
}: DynamicPilgrimCrowdProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wishesRef = useRef<WishRecord[]>(wishes);
  wishesRef.current = wishes;

  const [activeBubble, setActiveBubble] = useState<{
    side: 'left' | 'right';
    xPct: number;
    roleZh: string;
    roleEn: string;
    wishZh: string;
    wishEn: string;
  } | null>(null);

  const [clickPop, setClickPop] = useState<{ key: number; x: number; y: number; text: string } | null>(
    null,
  );

  const agentsRef = useRef<PilgrimAgent[]>([]);
  const nextPersonaIdxRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = compact ? 420 : 1080;
    const H = compact ? 96 : 112;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const centerX = W / 2;
    const censerMouthY = compact ? 22 : 14;

    // 4 Prayer Cushion Slots placed strictly in the lower foreground plaza below Flight 10!
    const slotConfigs: Array<{ side: 'left' | 'right'; lane: 0 | 1; targetX: number; y: number; scale: number }> =
      compact
        ? [
            { side: 'left', lane: 0, targetX: 62, y: 84, scale: 0.72 },
            { side: 'right', lane: 0, targetX: W - 62, y: 84, scale: 0.72 },
          ]
        : [
            { side: 'left', lane: 0, targetX: centerX - 205, y: 94, scale: 0.86 },
            { side: 'left', lane: 1, targetX: centerX - 300, y: 100, scale: 0.82 },
            { side: 'right', lane: 0, targetX: centerX + 205, y: 94, scale: 0.86 },
            { side: 'right', lane: 1, targetX: centerX + 300, y: 100, scale: 0.82 },
          ];

    let agentIdCounter = 1;
    const sparks: IncenseSpark[] = [];

    const createAgentForSlot = (
      slot: (typeof slotConfigs)[number],
      startMidCycle = false,
    ): PilgrimAgent => {
      const pIdx = nextPersonaIdxRef.current % PERSONA_CATALOG.length;
      nextPersonaIdxRef.current += 1;
      const persona = PERSONA_CATALOG[pIdx];

      // Mix in live community wishes 50% of the time for endless variety!
      const liveList = wishesRef.current;
      let customWishZh: string | undefined;
      let customWishEn: string | undefined;
      if (liveList.length > 0 && pIdx % 2 === 1) {
        const picked = liveList[pIdx % liveList.length];
        customWishZh = picked.wish;
        customWishEn = localizeWishRecord(picked, 'en').wish;
      }

      const spawnX = slot.side === 'left' ? -36 - slot.lane * 45 : W + 36 + slot.lane * 45;
      const bowDuration = 210 + (pIdx % 3) * 38; // ~3.5 - 4.8 seconds of bowing prayer

      if (startMidCycle) {
        const atAltar = slot.lane === 0;
        return {
          id: agentIdCounter++,
          side: slot.side,
          lane: slot.lane,
          persona,
          customWishZh,
          customWishEn,
          x: atAltar ? slot.targetX : (spawnX + slot.targetX) * 0.5,
          targetX: slot.targetX,
          spawnX,
          y: slot.y,
          scale: slot.scale,
          state: atAltar ? 'bowing' : 'walking-in',
          timer: atAltar ? (slot.side === 'left' ? 20 : 110) : 0,
          bowDuration,
          walkPhase: Math.random() * Math.PI * 2,
          speed: 1.05 + (pIdx % 3) * 0.16,
        };
      }

      return {
        id: agentIdCounter++,
        side: slot.side,
        lane: slot.lane,
        persona,
        customWishZh,
        customWishEn,
        x: spawnX,
        targetX: slot.targetX,
        spawnX,
        y: slot.y,
        scale: slot.scale,
        state: 'walking-in',
        timer: 0,
        bowDuration,
        walkPhase: Math.random() * Math.PI * 2,
        speed: 1.05 + (pIdx % 3) * 0.16,
      };
    };

    agentsRef.current = slotConfigs.map((slot) => createAgentForSlot(slot, true));

    let bubbleCooldown = 18;

    const drawPrayerCushion = (cx: number, cy: number, s: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      // Soft ground shadow
      ctx.fillStyle = 'rgba(42, 18, 4, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 3, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Imperial Crimson & Gold Embroidered Kneeling Cushion (拜垫蒲团)
      const grad = ctx.createLinearGradient(-18, -5, 18, 4);
      grad.addColorStop(0, '#8f1b12');
      grad.addColorStop(0.5, '#c93022');
      grad.addColorStop(1, '#75130b');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#f5ca63';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner gold lotus trim
      ctx.strokeStyle = 'rgba(255, 240, 182, 0.65)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(0, -0.6, 12, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const drawPilgrimCharacter = (agent: PilgrimAgent, tick: number) => {
      const { persona, state, timer, walkPhase } = agent;
      // Facing direction: +1 faces right (towards center censer from left), -1 faces left
      const facingCenter = agent.side === 'left' ? 1 : -1;
      const dir = state === 'walking-out' ? -facingCenter : facingCenter;

      const isWalking = state === 'walking-in' || state === 'walking-out';
      const stride = isWalking ? Math.sin(walkPhase) : 0;
      const walkBob = isWalking ? Math.abs(Math.cos(walkPhase)) * 2.2 : 0;

      // Smooth 3-bow cycle (`一拜 · 二拜 · 三拜`) when at the cushion!
      let bowAngle = 0; // radians forward
      let armRaise = 0; // 0..1 lifting incense to forehead
      if (state === 'bowing') {
        const progress = timer / agent.bowDuration;
        // 3 rhythmic deep bows over bowDuration
        const bowWave = Math.sin(progress * Math.PI * 3);
        bowAngle = Math.max(0, bowWave) * 0.42;
        armRaise = 0.45 + 0.55 * Math.max(0, bowWave);
      } else if (state === 'blessed') {
        bowAngle = 0.08;
        armRaise = 0.3;
      }

      ctx.save();
      ctx.translate(agent.x, agent.y - walkBob);
      ctx.scale(agent.scale * dir, agent.scale);

      // Golden Blessing Aura after offering incense!
      if (state === 'blessed' || (state === 'walking-out' && timer < 90)) {
        const auraGrad = ctx.createRadialGradient(0, -34, 4, 0, -34, 34);
        auraGrad.addColorStop(0, 'rgba(255, 244, 180, 0.58)');
        auraGrad.addColorStop(0.55, 'rgba(255, 198, 62, 0.24)');
        auraGrad.addColorStop(1, 'rgba(255, 180, 40, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, -34, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground contact shadow
      ctx.fillStyle = 'rgba(45, 20, 4, 0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 2 + walkBob * 0.5, 13, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // ---- 1. LEGS / FEET (articulated walking stride) ----
      const drawFoot = (offsetX: number, liftY: number, dark: boolean) => {
        ctx.fillStyle = dark ? '#1f1a18' : '#2e2623';
        ctx.beginPath();
        ctx.roundRect(offsetX - 4, -7 - liftY, 9, 7, 3);
        ctx.fill();
      };
      drawFoot(-3 - stride * 5.5, stride < 0 ? -stride * 2.2 : 0, true);
      drawFoot(3 + stride * 5.5, stride > 0 ? stride * 2.2 : 0, false);

      // ---- 2. PIVOTING UPPER BODY (bows smoothly from waist!) ----
      ctx.save();
      ctx.translate(0, -10);
      ctx.rotate(bowAngle);

      // Robe / Gown / Coat / Hoodie Torso
      ctx.fillStyle = persona.primaryColor;
      ctx.strokeStyle = 'rgba(30, 14, 4, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      if (
        persona.outfit === 'phd-gown' ||
        persona.outfit === 'ms-gown' ||
        persona.outfit === 'hanfu-red' ||
        persona.outfit === 'hanfu-jade' ||
        persona.outfit === 'lab-coat'
      ) {
        // Flowing gown/robe silhouette
        ctx.moveTo(-10, -24);
        ctx.quadraticCurveTo(-13, -8, -13.5, 4);
        ctx.lineTo(13.5, 4);
        ctx.quadraticCurveTo(13, -8, 10, -24);
        ctx.closePath();
      } else {
        // Neat jacket / hoodie + trousers
        ctx.roundRect(-10.5, -24, 21, 23, 6);
      }
      ctx.fill();
      ctx.stroke();

      // Outfit Trim / Stole / Lapels (Academic velvet stole, Hanfu collar, or Lab lanyard)
      ctx.fillStyle = persona.trimColor;
      if (persona.outfit === 'phd-gown' || persona.outfit === 'ms-gown') {
        // Academic V-stole drape
        ctx.beginPath();
        ctx.moveTo(-5, -24);
        ctx.lineTo(2, -11);
        ctx.lineTo(7, -24);
        ctx.lineTo(4, -24);
        ctx.lineTo(2, -16);
        ctx.lineTo(-2, -24);
        ctx.closePath();
        ctx.fill();
        // Front vertical trim ribbon
        ctx.fillRect(0.5, -12, 3, 15);
      } else if (persona.outfit === 'hanfu-red' || persona.outfit === 'hanfu-jade') {
        // Crossed Y-collar Hanfu trim & waist sash
        ctx.fillRect(-12, -9, 24, 3.5);
        ctx.strokeStyle = persona.trimColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-6, -24);
        ctx.lineTo(4, -10);
        ctx.moveTo(6, -24);
        ctx.lineTo(0, -16);
        ctx.stroke();
      } else if (persona.outfit === 'lab-coat') {
        // Blue lanyard & ID badge
        ctx.strokeStyle = persona.trimColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-3, -24);
        ctx.lineTo(2, -13);
        ctx.lineTo(5, -24);
        ctx.stroke();
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(0, -13, 5, 6);
      } else {
        // Hoodie / blazer collar accent
        ctx.beginPath();
        ctx.arc(2, -22, 4.5, 0, Math.PI);
        ctx.fill();
      }

      // ---- 3. HEAD, FACE & EXPRESSIONS ----
      ctx.save();
      ctx.translate(1, -34);
      ctx.rotate(bowAngle * 0.25);

      // Back hair (ponytail / bun / bob)
      ctx.fillStyle = '#241a16';
      if (persona.hat === 'ponytail') {
        ctx.beginPath();
        ctx.ellipse(-11, -2, 5.5, 3, -0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (persona.hat === 'bun') {
        ctx.beginPath();
        ctx.arc(-8, -10, 5, 0, Math.PI * 2);
        ctx.fill();
        // Golden hairpin
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-13, -12);
        ctx.lineTo(-4, -8);
        ctx.stroke();
      } else if (persona.hat === 'bob') {
        ctx.beginPath();
        ctx.arc(-1, -1, 11.5, Math.PI * 0.65, Math.PI * 1.95);
        ctx.fill();
      }

      // Warm chibi head
      ctx.fillStyle = persona.skinColor;
      ctx.strokeStyle = 'rgba(72, 36, 14, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 10.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rosy cheek blush
      ctx.fillStyle = 'rgba(235, 112, 98, 0.35)';
      ctx.beginPath();
      ctx.ellipse(5.2, 2.4, 2.4, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes: closed serene prayer arc when bowing/blessed, gentle blink when walking
      ctx.strokeStyle = '#2b1810';
      ctx.lineWidth = 1.4;
      if (state === 'bowing' || state === 'blessed') {
        ctx.beginPath();
        ctx.arc(5.2, -0.5, 2.3, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#24140e';
        ctx.beginPath();
        ctx.arc(5.4, -0.8, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Happy smile after offering incense!
      ctx.strokeStyle = '#6e3220';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      if (state === 'blessed' || state === 'walking-out') {
        ctx.arc(4.8, 3.2, 2.2, 0.1 * Math.PI, 0.85 * Math.PI);
      } else {
        ctx.moveTo(3.8, 3.8);
        ctx.lineTo(6.4, 3.6);
      }
      ctx.stroke();

      // Optional Round Scholar Glasses
      if (persona.glasses) {
        ctx.strokeStyle = '#4a3520';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(5.4, -0.8, 3.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(2.2, -1);
        ctx.lineTo(-1, -1.6);
        ctx.stroke();
      }

      // Front Hairline & Headgear (Mortarboard Cap / Tang Scholar Cap / Beret / Hair)
      ctx.fillStyle = '#241a16';
      ctx.beginPath();
      ctx.arc(-0.5, -1.5, 10.5, Math.PI * 0.92, Math.PI * 1.88);
      ctx.fill();

      if (persona.hat === 'mortarboard') {
        // Academic Mortarboard Graduation Cap + Golden Swaying Tassel!
        ctx.fillStyle = '#181a24';
        ctx.fillRect(-7, -12, 14, 4);
        ctx.beginPath();
        ctx.moveTo(-13, -12);
        ctx.lineTo(1, -16);
        ctx.lineTo(14, -11.5);
        ctx.lineTo(0, -8.5);
        ctx.closePath();
        ctx.fill();
        // Golden tassel swaying with bow!
        const tasselSway = Math.sin(tick * 0.08 + agent.id) * 1.8 + bowAngle * 8;
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(2, -12.5);
        ctx.quadraticCurveTo(9 + tasselSway * 0.5, -10, 9 + tasselSway, -4);
        ctx.stroke();
      } else if (persona.hat === 'scholar-cap') {
        // Tang/Song Scholar Cap (书生方巾)
        ctx.fillStyle = '#1b3b32';
        ctx.strokeStyle = '#e6c365';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-8, -16, 15, 8, 2);
        ctx.fill();
        ctx.stroke();
      } else if (persona.hat === 'beret') {
        ctx.fillStyle = '#9e2a22';
        ctx.beginPath();
        ctx.ellipse(-1, -10.5, 10, 4.2, -0.18, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore(); // end head

      // ---- 4. CLASPED HANDS & 3 GLOWING INCENSE STICKS (双手合十敬香) ----
      const handX = 9 + armRaise * 5;
      const handY = -14 - armRaise * 8;

      // Sleeve / Arm reaching forward
      ctx.strokeStyle = persona.primaryColor;
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(1, -17);
      ctx.quadraticCurveTo(6, -13, handX, handY);
      ctx.stroke();

      // Hands clasped
      ctx.fillStyle = persona.skinColor;
      ctx.beginPath();
      ctx.arc(handX + 1.5, handY, 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Holding 3 Burning Mountain-Shaped Incense Sticks while walking in or bowing!
      if (state === 'walking-in' || state === 'bowing') {
        const stickAngles = [-0.12, 0, 0.12];
        const stickLens = [14, 17, 14];
        stickAngles.forEach((ang, idx) => {
          const tipX = handX + 2 + Math.sin(ang) * stickLens[idx];
          const tipY = handY - Math.cos(ang) * stickLens[idx];
          ctx.strokeStyle = '#d9a441';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(handX + 2, handY - 1);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();

          // Glowing red-gold ember tip
          ctx.fillStyle = '#ff6d1c';
          ctx.beginPath();
          ctx.arc(tipX, tipY, 1.5, 0, Math.PI * 2);
          ctx.fill();

          // Tiny rising incense smoke curl
          const smokeY = tipY - 3 - ((tick * 0.35 + idx * 4) % 9);
          const smokeAlpha = Math.max(0, 0.55 - ((tick * 0.35 + idx * 4) % 9) * 0.06);
          ctx.fillStyle = `rgba(255, 248, 224, ${smokeAlpha})`;
          ctx.beginPath();
          ctx.arc(
            tipX + Math.sin(tick * 0.1 + idx) * 1.6,
            smokeY,
            1.6,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        });
      }

      ctx.restore(); // end waist pivot
      ctx.restore(); // end character transform
    };

    let animId = 0;
    let tick = 0;
    let lastTime = performance.now();
    const onVisibility = () => {
      lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const render = (now: number) => {
      const dt60 = Math.min(2.5, Math.max(0.2, (now - lastTime) / (1000 / 60)));
      lastTime = now;
      const reduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const stepScale = reduced ? 0 : dt60;

      tick += stepScale;
      ctx.clearRect(0, 0, W, H);

      // 1. Draw the embroidered crimson prayer cushions first
      for (const slot of slotConfigs) {
        drawPrayerCushion(slot.targetX, slot.y + 1, slot.scale);
      }

      // 2. Update each visiting pilgrim's lifecycle (dt-decoupled for 120Hz/144Hz/240Hz displays!)
      for (let i = 0; i < agentsRef.current.length; i++) {
        const agent = agentsRef.current[i];
        const slot = slotConfigs[i];

        if (agent.state === 'walking-in') {
          agent.walkPhase += 0.17 * agent.speed * stepScale;
          const step = (agent.side === 'left' ? 1 : -1) * agent.speed * stepScale;
          agent.x += step;
          const reached =
            agent.side === 'left' ? agent.x >= agent.targetX : agent.x <= agent.targetX;
          if (reached) {
            agent.x = agent.targetX;
            agent.state = 'bowing';
            agent.timer = 0;
          }
        } else if (agent.state === 'bowing') {
          agent.timer += stepScale;

          // Surface this pilgrim's live prayer bubble periodically!
          if (bubbleCooldown <= 0 && agent.timer > 18 && agent.timer < agent.bowDuration - 30) {
            bubbleCooldown = 195; // ~3.2s per bubble
            setActiveBubble({
              side: agent.side,
              xPct: (agent.x / W) * 100,
              roleZh: agent.persona.roleZh,
              roleEn: agent.persona.roleEn,
              wishZh: agent.customWishZh ?? agent.persona.wishZh,
              wishEn: agent.customWishEn ?? agent.persona.wishEn,
            });
          }

          if (agent.timer >= agent.bowDuration) {
            for (let k = 0; k < 3; k++) {
              sparks.push({
                x0: agent.x + (agent.side === 'left' ? 14 : -14),
                y0: agent.y - 36,
                cx: (agent.x + centerX) * 0.5,
                cy: Math.min(agent.y, censerMouthY) - 42 - k * 10,
                x1: centerX + (k - 1) * 8,
                y1: censerMouthY,
                t: -k * 0.12,
                speed: 0.032,
              });
            }
            agent.state = 'blessed';
            agent.timer = 0;
          }
        } else if (agent.state === 'blessed') {
          agent.timer += stepScale;
          if (agent.timer >= 46) {
            agent.state = 'walking-out';
            agent.timer = 0;
          }
        } else if (agent.state === 'walking-out') {
          agent.timer += stepScale;
          agent.walkPhase += 0.16 * agent.speed * stepScale;
          const step = (agent.side === 'left' ? -1 : 1) * agent.speed * 1.08 * stepScale;
          agent.x += step;
          const exited =
            agent.side === 'left' ? agent.x < agent.spawnX : agent.x > agent.spawnX;
          if (exited) {
            agentsRef.current[i] = createAgentForSlot(slot, false);
          }
        }
      }

      if (bubbleCooldown > 0) bubbleCooldown = Math.max(0, bubbleCooldown - stepScale);

      // Sort by Y so foreground pilgrims naturally occlude background lanes
      const drawOrder = [...agentsRef.current].sort((a, b) => a.y - b.y);
      for (const agent of drawOrder) {
        drawPilgrimCharacter(agent, tick);
      }

      // 3. Render Golden Prayer Sparks arcing from bowing pilgrims into the central Censer!
      for (let s = sparks.length - 1; s >= 0; s--) {
        const sp = sparks[s];
        sp.t += sp.speed * (stepScale || 0.5);
        if (sp.t >= 1) {
          sparks.splice(s, 1);
          continue;
        }
        if (sp.t < 0) continue;
        const u = sp.t;
        const inv = 1 - u;
        const px = inv * inv * sp.x0 + 2 * inv * u * sp.cx + u * u * sp.x1;
        const py = inv * inv * sp.y0 + 2 * inv * u * sp.cy + u * u * sp.y1;

        const g = ctx.createRadialGradient(px, py, 0, px, py, 8);
        g.addColorStop(0, 'rgba(255, 255, 240, 0.98)');
        g.addColorStop(0.45, 'rgba(255, 208, 64, 0.85)');
        g.addColorStop(1, 'rgba(225, 118, 12, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [compact]);

  const popTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    };
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const W = compact ? 420 : 1080;
    const H = compact ? 96 : 112;
    const logicalX = clickX * (W / rect.width);
    const logicalY = clickY * (H / rect.height);

    // Check BOTH X and Y bounding box so clicking empty plaza ground does not award merit!
    const nearest = agentsRef.current.find(
      (a) =>
        Math.abs(a.x - logicalX) < 34 &&
        logicalY >= a.y - 54 * a.scale &&
        logicalY <= a.y + 10,
    );
    if (!nearest) return;

    soundEngine.playWoodenFish();
    onMeritEarned?.(1);
    setActiveBubble({
      side: nearest.side,
      xPct: (nearest.x / W) * 100,
      roleZh: nearest.persona.roleZh,
      roleEn: nearest.persona.roleEn,
      wishZh: nearest.customWishZh ?? nearest.persona.wishZh,
      wishEn: nearest.customWishEn ?? nearest.persona.wishEn,
    });

    const key = Date.now();
    setClickPop({
      key,
      x: clickX,
      y: Math.max(16, clickY - 26),
      text: isEn ? 'Co-Prayed +1 Merit!' : '同拜共祈 · 功德 +1',
    });
    if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    popTimerRef.current = window.setTimeout(() => {
      setClickPop((curr) => (curr?.key === key ? null : curr));
    }, 1150);
  };

  return (
    <div
      className={
        compact
          ? 'pointer-events-none relative mx-auto -mt-2 h-[92px] w-full max-w-[420px] select-none'
          : 'pointer-events-none absolute -bottom-8 left-1/2 z-25 h-[112px] w-[1080px] max-w-full -translate-x-1/2 select-none'
      }
    >
      {/* Subtle White-Jade Courtyard Terrace Ground Apron behind the Pilgrims */}
      {!compact && (
        <div className="pointer-events-none absolute inset-x-16 bottom-1 h-9 rounded-full bg-gradient-to-r from-transparent via-[#fff3cf]/28 to-transparent blur-sm" />
      )}

      {/* Live Rotating Speech Bubble positioned low & inward so it NEVER overlaps any staircase shrine! */}
      {!compact && activeBubble && (
        <div
          key={`${activeBubble.roleZh}-${activeBubble.wishZh.slice(0, 10)}`}
          style={{
            left: `${
              activeBubble.side === 'left'
                ? Math.max(28, Math.min(35, activeBubble.xPct + 5))
                : Math.max(65, Math.min(72, activeBubble.xPct - 5))
            }%`,
          }}
          className="animate-scroll-fade pointer-events-none absolute bottom-[54px] z-30 w-[180px] -translate-x-1/2 rounded-xl border border-[#e8bc58] bg-gradient-to-b from-[#fffef8]/96 to-[#f7e7be]/96 px-2.5 py-1 shadow-[0_6px_16px_rgba(72,34,5,0.3)]"
        >
          <p className="font-venue truncate text-[9.5px] font-extrabold text-[#9c2318]">
            ✦ {isEn ? activeBubble.roleEn : activeBubble.roleZh}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[10px] font-semibold leading-tight text-[#361406]">
            “{isEn ? activeBubble.wishEn : activeBubble.wishZh}”
          </p>
        </div>
      )}

      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className={
          compact
            ? 'pointer-events-none h-full w-full'
            : 'pointer-events-auto h-full w-full cursor-pointer'
        }
        title={
          isEn
            ? 'Click any visiting scholar to bow & co-pray (+1 Merit)'
            : '点击任意前来上香的博士/青椒/同门一同祈福（+1 功德）'
        }
      />

      {clickPop && (
        <span
          style={{ left: `${clickPop.x}px`, top: `${clickPop.y}px` }}
          className="animate-float-up pointer-events-none absolute z-40 whitespace-nowrap font-venue text-xs font-extrabold text-[#fff4b8] drop-shadow-[0_2px_8px_rgba(110,28,6,0.95)]"
        >
          ✦ {clickPop.text}
        </span>
      )}
    </div>
  );
}
