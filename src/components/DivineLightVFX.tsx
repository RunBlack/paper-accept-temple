import { useEffect, useRef } from 'react';
import { useLang } from '../lib/i18n';

interface DivineLightVFXProps {
  activeVenueName: string;
  activeTier: number;
  activeShrineId?: string;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  twinkleSpeed: number;
  kind: 'star8' | 'star4' | 'ember';
}

interface AscensionRing {
  progress: number; // 0 (censer mouth) -> 1 (33rd heaven summit)
  speed: number;
}

/**
 * High-Contrast 60fps Xianxia Divine Golden Light Ascension VFX Engine:
 * - Uses dual-pass Rich Imperial Amber-Cinnabar Sheath + Blazing White-Hot 24K Gold Core
 *   so golden ribbons, 3D halo rings, and 8-point star flares pop vividly against bright sunlit clouds!
 * - Concise, borderless Crimson-Stroked 24K Gold Sacred Mantras foreshortening in 3D perspective
 *   as they ascend cleanly inside the central corridor.
 */
export function DivineLightVFX({
  activeVenueName,
  activeTier,
  activeShrineId,
}: DivineLightVFXProps) {
  const { lang } = useLang();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseBoostRef = useRef<number>(1.35);

  // Energetic golden ascension surge whenever user hovers/switches a shrine!
  useEffect(() => {
    pulseBoostRef.current = 2.35;
  }, [activeVenueName, activeTier]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 380;
    const H = 520;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const cx = W / 2;
    const yTop = 14;
    const yBot = H - 14;

    const particles: SparkParticle[] = Array.from({ length: 92 }, (_, i) => {
      const progress = Math.random();
      const spread = 14 + (1 - progress) * 48;
      return {
        x: cx + (Math.random() - 0.5) * spread * 2,
        y: yBot - progress * (yBot - yTop),
        vx: (Math.random() - 0.5) * 0.34,
        vy: 0.78 + Math.random() * 1.48,
        size: i % 6 === 0 ? 5.6 + Math.random() * 3.8 : 2.0 + Math.random() * 3.2,
        alpha: 0.55 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.055 + Math.random() * 0.075,
        kind: i % 6 === 0 ? 'star8' : i % 3 === 0 ? 'star4' : 'ember',
      };
    });

    const rings: AscensionRing[] = [
      { progress: 0.02, speed: 0.0046 },
      { progress: 0.27, speed: 0.0046 },
      { progress: 0.52, speed: 0.0046 },
      { progress: 0.77, speed: 0.0046 },
    ];

    const drawRichGoldenStar = (
      x: number,
      y: number,
      r: number,
      alpha: number,
      eightPoint: boolean,
      rot: number,
    ) => {
      if (alpha <= 0.03) return;
      ctx.save();
      ctx.translate(x, y);

      // Pass 1 (source-over): Warm Cinnabar-Amber Halo for rich saturation on bright backgrounds
      ctx.globalCompositeOperation = 'source-over';
      const warmHalo = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.1);
      warmHalo.addColorStop(0, `rgba(245, 148, 16, ${alpha * 0.72})`);
      warmHalo.addColorStop(0.45, `rgba(214, 102, 10, ${alpha * 0.34})`);
      warmHalo.addColorStop(1, 'rgba(195, 78, 8, 0)');
      ctx.fillStyle = warmHalo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Pass 2: Crisp 24K Gold & White-Hot Diamond Star Rays
      ctx.rotate(rot);
      const rx = r * 2.55;
      const ry = r * 2.15;

      // Golden outer star body
      ctx.fillStyle = `rgba(255, 206, 58, ${Math.min(1, alpha * 0.95)})`;
      ctx.beginPath();
      ctx.moveTo(0, -ry * 1.12);
      ctx.quadraticCurveTo(r * 0.28, -r * 0.28, rx * 1.12, 0);
      ctx.quadraticCurveTo(r * 0.28, r * 0.28, 0, ry * 1.12);
      ctx.quadraticCurveTo(-r * 0.28, r * 0.28, -rx * 1.12, 0);
      ctx.quadraticCurveTo(-r * 0.28, -r * 0.28, 0, -ry * 1.12);
      ctx.closePath();
      ctx.fill();

      // Pure white-gold hot needle core
      ctx.fillStyle = `rgba(255, 255, 246, ${Math.min(1, alpha * 1.2)})`;
      ctx.beginPath();
      ctx.moveTo(0, -ry * 0.88);
      ctx.quadraticCurveTo(r * 0.15, -r * 0.15, rx * 0.88, 0);
      ctx.quadraticCurveTo(r * 0.15, r * 0.15, 0, ry * 0.88);
      ctx.quadraticCurveTo(-r * 0.15, r * 0.15, -rx * 0.88, 0);
      ctx.quadraticCurveTo(-r * 0.15, -r * 0.15, 0, -ry * 0.88);
      ctx.closePath();
      ctx.fill();

      if (eightPoint) {
        ctx.rotate(Math.PI / 4);
        const d = r * 1.48;
        ctx.fillStyle = `rgba(255, 236, 148, ${alpha * 0.92})`;
        ctx.beginPath();
        ctx.moveTo(0, -d);
        ctx.quadraticCurveTo(r * 0.14, -r * 0.14, d, 0);
        ctx.quadraticCurveTo(r * 0.14, r * 0.14, 0, d);
        ctx.quadraticCurveTo(-r * 0.14, r * 0.14, -d, 0);
        ctx.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -d);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    };

    let animId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      pulseBoostRef.current = 1 + (pulseBoostRef.current - 1) * 0.94;
      const boost = pulseBoostRef.current;

      ctx.clearRect(0, 0, W, H);

      // =======================================================================
      // 1. VOLUMETRIC GOLDEN SUNBEAMS & BREATHING CENTRAL LIGHT SHAFT
      // =======================================================================
      const breathe = 0.84 + 0.16 * Math.sin(tick * 0.05);
      ctx.globalCompositeOperation = 'source-over';

      // Rich warm amber-gold core shaft for depth & contrast
      const warmShaft = ctx.createLinearGradient(cx, yTop, cx, yBot);
      warmShaft.addColorStop(0, `rgba(232, 146, 18, ${0.22 * breathe})`);
      warmShaft.addColorStop(0.5, `rgba(225, 134, 14, ${0.15 * breathe})`);
      warmShaft.addColorStop(0.92, `rgba(235, 142, 16, ${0.26 * breathe})`);
      warmShaft.addColorStop(1, 'rgba(215, 110, 10, 0)');
      ctx.fillStyle = warmShaft;
      ctx.beginPath();
      ctx.moveTo(cx - 24, yTop);
      ctx.lineTo(cx + 24, yTop);
      ctx.lineTo(cx + 62, yBot);
      ctx.lineTo(cx - 62, yBot);
      ctx.closePath();
      ctx.fill();

      // Sweeping golden god-rays fanning down from the 33rd-Heaven Lotus Sun
      ctx.globalCompositeOperation = 'lighter';
      for (let r = -3; r <= 3; r++) {
        const rayWave = Math.sin(tick * 0.026 + r * 1.1);
        const angle = r * 0.075 + rayWave * 0.024;
        const rayAlpha = (0.11 + 0.08 * Math.sin(tick * 0.042 + r * 1.6)) * Math.min(1.35, boost);
        const len = 340;
        const endX = cx + Math.sin(angle) * len;
        const endY = Math.cos(angle) * len;
        const spread = 12 + Math.abs(r) * 3.5;

        const rg = ctx.createLinearGradient(cx, 0, endX, endY);
        rg.addColorStop(0, `rgba(255, 240, 168, ${rayAlpha * 1.35})`);
        rg.addColorStop(0.55, `rgba(255, 198, 64, ${rayAlpha * 0.6})`);
        rg.addColorStop(1, 'rgba(255, 180, 40, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(cx - 5, 0);
        ctx.lineTo(cx + 5, 0);
        ctx.lineTo(endX + spread, endY);
        ctx.lineTo(endX - spread, endY);
        ctx.closePath();
        ctx.fill();
      }

      // =======================================================================
      // 2. 3D FORESHORTENED ASCENDING GOLDEN HALO RINGS (飞升金光法阵光环)
      // =======================================================================
      ctx.globalCompositeOperation = 'source-over';
      for (const ring of rings) {
        ring.progress += ring.speed * boost;
        if (ring.progress >= 1) ring.progress -= 1;

        const p = ring.progress;
        const easedP = 1 - Math.pow(1 - p, 1.35);
        const ryPos = yBot - 10 - easedP * (yBot - yTop - 22);
        const rx = 58 * (1 - easedP * 0.72);
        const ry = 13 * (1 - easedP * 0.74);
        const ringAlpha = Math.sin(p * Math.PI) * 0.88;

        if (ringAlpha > 0.03) {
          ctx.save();
          ctx.translate(cx, ryPos);

          // Rich burnished-amber outer ring shadow/sheath (gives 3D contrast on bright clouds!)
          ctx.strokeStyle = `rgba(208, 102, 10, ${ringAlpha * 0.68})`;
          ctx.lineWidth = 6.2 * (1 - easedP * 0.42);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          // 24K molten gold mid-ring
          ctx.strokeStyle = `rgba(255, 208, 56, ${ringAlpha * 0.95})`;
          ctx.lineWidth = 3.4 * (1 - easedP * 0.4);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          // White-hot specular ring filament
          ctx.strokeStyle = `rgba(255, 254, 240, ${Math.min(1, ringAlpha * 1.1)})`;
          ctx.lineWidth = 1.4 * (1 - easedP * 0.35);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.restore();
        }
      }

      // =======================================================================
      // 3. TRIPLE 3D HELICAL SPIRALING GOLDEN SILK-FLAME RIBBONS (盘旋飞升金焰绸带)
      // =======================================================================
      const ribbonConfigs = [
        { phaseOffset: 0, freq: 4.2, speed: 0.068, width: 3.5 },
        { phaseOffset: (Math.PI * 2) / 3, freq: 4.2, speed: 0.068, width: 2.9 },
        { phaseOffset: (Math.PI * 4) / 3, freq: 4.2, speed: 0.068, width: 2.4 },
      ];

      const steps = 66;
      for (const rc of ribbonConfigs) {
        for (let s = 0; s < steps; s++) {
          const u0 = s / steps;
          const u1 = (s + 1) / steps;

          const y0 = yBot - u0 * (yBot - yTop);
          const y1 = yBot - u1 * (yBot - yTop);

          const amp0 = 46 * (1 - u0 * 0.78) * (0.92 + 0.08 * Math.sin(tick * 0.035));
          const amp1 = 46 * (1 - u1 * 0.78) * (0.92 + 0.08 * Math.sin(tick * 0.035));

          const theta0 = u0 * Math.PI * rc.freq - tick * rc.speed + rc.phaseOffset;
          const theta1 = u1 * Math.PI * rc.freq - tick * rc.speed + rc.phaseOffset;

          const x0 = cx + Math.sin(theta0) * amp0;
          const x1 = cx + Math.sin(theta1) * amp1;

          const zDepth = 0.5 + 0.5 * Math.cos(theta0);
          const edgeFade = Math.sin(u0 * Math.PI);
          const segAlpha = edgeFade * (0.32 + 0.68 * zDepth);

          ctx.lineCap = 'round';

          // Pass 1: Fiery Cinnabar-Amber Outer Sheath (high contrast against pale sky!)
          ctx.strokeStyle = `rgba(212, 98, 8, ${segAlpha * 0.62})`;
          ctx.lineWidth = rc.width * 3.2 * (1 - u0 * 0.42) * (0.72 + 0.48 * zDepth);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();

          // Pass 2: Pure 24K Molten Gold Body
          ctx.strokeStyle = `rgba(255, 206, 52, ${Math.min(1, segAlpha * 0.96)})`;
          ctx.lineWidth = rc.width * 1.85 * (1 - u0 * 0.4) * (0.72 + 0.48 * zDepth);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();

          // Pass 3: White-Hot Filament Core
          ctx.strokeStyle = `rgba(255, 254, 242, ${Math.min(1, segAlpha * 1.12)})`;
          ctx.lineWidth = rc.width * 0.78 * (1 - u0 * 0.36) * (0.72 + 0.45 * zDepth);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }

      // =======================================================================
      // 4. ERUPTING GOLDEN STARDUST & 8-POINT ANAMORPHIC STAR-FLARES
      // =======================================================================
      for (const p of particles) {
        p.y -= p.vy * boost;
        const normU = Math.max(0, Math.min(1, (yBot - p.y) / (yBot - yTop)));
        const pullToCenter = (cx - p.x) * 0.015;
        p.x += p.vx + pullToCenter + Math.sin(tick * 0.045 + p.phase) * 0.4;

        if (p.y < yTop + 6) {
          p.y = yBot - Math.random() * 16;
          p.x = cx + (Math.random() - 0.5) * 84;
        }

        const lifeFade = Math.sin(normU * Math.PI);
        const flash = Math.pow(0.5 + 0.5 * Math.sin(tick * p.twinkleSpeed + p.phase), 2.0);
        const a = lifeFade * p.alpha * (0.3 + 0.85 * flash);

        if (p.kind === 'star8') {
          drawRichGoldenStar(p.x, p.y, p.size * (1 - normU * 0.32), a, true, tick * 0.014 + p.phase);
        } else if (p.kind === 'star4') {
          drawRichGoldenStar(p.x, p.y, p.size * 0.85, a * 0.92, false, 0);
        } else {
          const r = p.size * (1.12 - normU * 0.35);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.4);
          g.addColorStop(0, `rgba(255, 255, 242, ${Math.min(1, a * 1.25)})`);
          g.addColorStop(0.38, `rgba(255, 204, 52, ${a * 0.9})`);
          g.addColorStop(0.75, `rgba(218, 102, 10, ${a * 0.4})`);
          g.addColorStop(1, 'rgba(205, 85, 8, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Base Censer Golden Lotus Eruption Glow
      const baseBloom = ctx.createRadialGradient(cx, yBot - 6, 2, cx, yBot - 6, 66);
      baseBloom.addColorStop(0, `rgba(255, 253, 232, ${0.65 * breathe})`);
      baseBloom.addColorStop(0.4, `rgba(255, 198, 52, ${0.42 * breathe})`);
      baseBloom.addColorStop(1, 'rgba(225, 118, 12, 0)');
      ctx.fillStyle = baseBloom;
      ctx.beginPath();
      ctx.arc(cx, yBot - 6, 66, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Top-conference / top-journal ACCEPTANCE focused golden mantras (plus Graduation / NSFC when those sanctuaries are active; NO "金榜题名"!)
  const compactVenue =
    activeVenueName.length > 10 ? activeVenueName.slice(0, 9) : activeVenueName;
  const sacredMantras =
    activeShrineId === 'special-grad'
      ? lang === 'en'
        ? [
            { main: 'Thesis Passed!', sway: '8px', delay: '0s' },
            { main: 'Blind Review AAA', sway: '-9px', delay: '-1.8s' },
            { main: 'Smooth Defense!', sway: '7px', delay: '-3.6s' },
            { main: 'Degree Awarded!', sway: '-8px', delay: '-5.4s' },
            { main: 'Zero Delay!', sway: '8px', delay: '-7.2s' },
          ]
        : [
            { main: '顺利毕业', sway: '8px', delay: '0s' },
            { main: '盲审全优 AAA', sway: '-9px', delay: '-1.8s' },
            { main: '答辩全票通过', sway: '7px', delay: '-3.6s' },
            { main: '双证到手', sway: '-8px', delay: '-5.4s' },
            { main: '绝不延毕', sway: '8px', delay: '-7.2s' },
          ]
      : activeShrineId === 'special-nsfc'
        ? lang === 'en'
          ? [
              { main: 'NSFC Funded!', sway: '8px', delay: '0s' },
              { main: 'All-A Reviews!', sway: '-9px', delay: '-1.8s' },
              { main: 'Grant Approved!', sway: '7px', delay: '-3.6s' },
              { main: 'Youth Grant Win', sway: '-8px', delay: '-5.4s' },
              { main: 'Panel Unanimous!', sway: '8px', delay: '-7.2s' },
            ]
          : [
              { main: '国自然高中', sway: '8px', delay: '0s' },
              { main: '函评全A上会', sway: '-9px', delay: '-1.8s' },
              { main: '青基一击必中', sway: '7px', delay: '-3.6s' },
              { main: '面上顺利立项', sway: '-8px', delay: '-5.4s' },
              { main: '经费落袋', sway: '8px', delay: '-7.2s' },
            ]
        : lang === 'en'
          ? [
              { main: `${compactVenue} Accept!`, sway: '8px', delay: '0s' },
              { main: 'Paper Accepted!', sway: '-9px', delay: '-1.8s' },
              { main: 'Strong Accept', sway: '7px', delay: '-3.6s' },
              { main: 'Direct to Oral', sway: '-8px', delay: '-5.4s' },
              { main: 'Spotlight!', sway: '8px', delay: '-7.2s' },
            ]
          : [
              { main: `${compactVenue} 接收`, sway: '8px', delay: '0s' },
              { main: '顶会接收', sway: '-9px', delay: '-1.8s' },
              { main: 'Strong Accept', sway: '7px', delay: '-3.6s' },
              { main: '直通 Oral', sway: '-8px', delay: '-5.4s' },
              { main: '一投必中', sway: '8px', delay: '-7.2s' },
            ];

  return (
    <div className="pointer-events-none absolute top-0 bottom-[188px] left-1/2 z-10 w-[380px] -translate-x-1/2 select-none overflow-visible">
      {/* High-Contrast Dual Counter-Rotating Golden Dharma Mandalas at the Summit */}
      <div className="absolute -top-7 left-1/2 h-32 w-32 -translate-x-1/2">
        <svg
          viewBox="0 0 160 160"
          className="h-full w-full animate-dharma-cw drop-shadow-[0_0_8px_rgba(218,108,10,0.75)]"
        >
          <circle
            cx="80"
            cy="80"
            r="68"
            fill="none"
            stroke="#e89412"
            strokeWidth="2.4"
            strokeDasharray="4 7 14 7"
            opacity="0.82"
          />
          <circle
            cx="80"
            cy="80"
            r="68"
            fill="none"
            stroke="#fff7d1"
            strokeWidth="1.1"
            strokeDasharray="4 7 14 7"
          />
          <circle
            cx="80"
            cy="80"
            r="52"
            fill="none"
            stroke="#f5a618"
            strokeWidth="1.8"
            strokeDasharray="2 6"
          />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * 30 * Math.PI) / 180;
            return (
              <line
                key={i}
                x1={80 + Math.cos(a) * 42}
                y1={80 + Math.sin(a) * 42}
                x2={80 + Math.cos(a) * 65}
                y2={80 + Math.sin(a) * 65}
                stroke="#fff5c0"
                strokeWidth="1.6"
              />
            );
          })}
        </svg>
        <svg
          viewBox="0 0 160 160"
          className="absolute inset-0 h-full w-full animate-dharma-ccw drop-shadow-[0_0_6px_rgba(214,96,8,0.7)]"
        >
          <polygon
            points="80,20 96,64 140,80 96,96 80,140 64,96 20,80 64,64"
            fill="none"
            stroke="#ffdf70"
            strokeWidth="1.7"
          />
        </svg>
      </div>

      {/* 60fps Helical Golden Flame Ribbons, 3D Halo Rings & Anamorphic Starburst Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Borderless Crimson-Edged 24K Pure-Gold Sacred Calligraphy Runes (with 3D perspective scale foreshortening!) */}
      {sacredMantras.map((m, idx) => (
        <div
          key={idx}
          style={
            {
              animationDelay: m.delay,
              '--sway': m.sway,
            } as React.CSSProperties
          }
          className="absolute bottom-4 left-1/2 whitespace-nowrap animate-mantra-ascend"
        >
          <span className="sacred-gold-rune font-calligraphy text-[15px] font-black tracking-[0.12em]">
            {m.main}
          </span>
        </div>
      ))}
    </div>
  );
}
