import { useEffect, useRef, useState } from 'react';
import type { IncenseTierId } from '../types';

interface IncenseCenser3DProps {
  tier: IncenseTierId;
  burningRatio: number; // 0 = unlit, (0..1] = burning
}

interface SmokePuff {
  stickIdx: number;
  x: number;
  y: number;
  age: number;
  maxAge: number;
  phase: number;
  riseSpeed: number;
  drift: number;
}

interface AshFlake {
  x: number;
  y: number;
  vy: number;
  alpha: number;
}

export function IncenseCenser3D({ tier, burningRatio }: IncenseCenser3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const tierRef = useRef(tier);
  tierRef.current = tier;
  const burnRef = useRef(burningRatio);
  burnRef.current = burningRatio;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 380;
    const H = 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    // Ash bed insertion point aligns squarely inside the top rim of censer-bronze.png
    const ashBaseY = 206;
    const centerX = W / 2;

    // 3 sticks: Center Tall, Left & Right Lower (三柱山字香：中间高、两边低)
    const stickSpecs = [
      { ox: -28, maxH: 108, lean: -4 }, // Left (lower)
      { ox: 0, maxH: 138, lean: 0 },    // Center (tallest!)
      { ox: 28, maxH: 108, lean: 4 },   // Right (lower)
    ];

    const puffs: SmokePuff[] = [];
    for (let i = 0; i < 54; i++) {
      const stickIdx = i % 3;
      puffs.push({
        stickIdx,
        x: centerX + stickSpecs[stickIdx].ox,
        y: ashBaseY - stickSpecs[stickIdx].maxH,
        age: (i / 54) * 110,
        maxAge: 92 + (i % 5) * 12,
        phase: i * 0.7,
        riseSpeed: 0.72 + (i % 4) * 0.14,
        drift: (Math.random() - 0.5) * 0.18,
      });
    }

    const flakes: AshFlake[] = [];
    let animId = 0;
    let frame = 0;

    const render = () => {
      frame += 1;
      const t = frame * 0.032;
      ctx.clearRect(0, 0, W, H);

      const isLit = burnRef.current > 0;
      const burnProgress = isLit ? 1 - burnRef.current : 0;

      const palette =
        tierRef.current === 'jin'
          ? { body: '#f7d56c', hi: '#fff4be', shadow: '#9e6f18' }
          : tierRef.current === 'gao'
            ? { body: '#d9a443', hi: '#f7d98b', shadow: '#7d5214' }
            : { body: '#bc8e56', hi: '#e3bf8c', shadow: '#6b4922' };

      const tipCoords: { x: number; y: number }[] = [];

      // 1. Draw the 3 Incense Sticks planted in the pale ash bed
      stickSpecs.forEach((spec, idx) => {
        const currentLen = isLit
          ? Math.max(30, spec.maxH * (1 - burnProgress * 0.65))
          : spec.maxH;

        const footLen = 14;
        const baseX = centerX + spec.ox;
        const baseY = ashBaseY;
        const tipX = baseX + spec.lean * (currentLen / spec.maxH);
        const tipY = baseY - currentLen;

        // Subtle ash mound shadow around insertion point
        ctx.fillStyle = 'rgba(42, 30, 18, 0.35)';
        ctx.beginPath();
        ctx.ellipse(baseX, baseY + 1, 5.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Red bamboo foot
        const footTopX = baseX + (tipX - baseX) * (footLen / currentLen);
        const footTopY = baseY - footLen;
        ctx.strokeStyle = '#9e261f';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.lineTo(footTopX, footTopY);
        ctx.stroke();

        // Unburned incense shaft with 3D cylindrical gradient
        const grad = ctx.createLinearGradient(baseX - 3, 0, baseX + 3, 0);
        grad.addColorStop(0, palette.shadow);
        grad.addColorStop(0.45, palette.hi);
        grad.addColorStop(1, palette.body);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(footTopX, footTopY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        let smokeOriginY = tipY;

        if (isLit) {
          // Live pulsing orange-red charcoal ember ring
          const pulse = 0.5 + 0.5 * Math.sin(t * 4.5 + idx * 1.9);
          const ashLen = 6 + ((burnProgress * 5 + idx * 0.33) % 1) * 11;
          smokeOriginY = tipY - ashLen;

          // Pale grey burned ash cap above the ember
          ctx.strokeStyle = '#d4cdc3';
          ctx.lineWidth = 3.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tipX, tipY - 1);
          ctx.lineTo(tipX, tipY - ashLen);
          ctx.stroke();

          // Glowing charcoal ember core
          const emberGrad = ctx.createRadialGradient(tipX, tipY, 0.5, tipX, tipY, 13 + pulse * 5);
          emberGrad.addColorStop(0, `rgba(255, 240, 180, ${0.95})`);
          emberGrad.addColorStop(0.3, `rgba(255, 110, 32, ${0.8 + pulse * 0.2})`);
          emberGrad.addColorStop(1, 'rgba(255, 80, 20, 0)');
          ctx.fillStyle = emberGrad;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 14 + pulse * 5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ff6b24';
          ctx.beginPath();
          ctx.arc(tipX, tipY, 2.8, 0, Math.PI * 2);
          ctx.fill();

          // Occasional falling ash flake
          if (Math.random() < 0.012 && flakes.length < 10) {
            flakes.push({
              x: tipX + (Math.random() - 0.5) * 4,
              y: smokeOriginY,
              vy: 0.7 + Math.random() * 0.5,
              alpha: 0.85,
            });
          }
        }

        tipCoords.push({ x: tipX, y: smokeOriginY });
      });

      // 2. Draw falling ash micro-flakes
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.y += f.vy;
        f.x += Math.sin(t * 3 + i) * 0.22;
        if (f.y >= ashBaseY) {
          flakes.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(220, 212, 200, ${f.alpha})`;
        ctx.fillRect(f.x, f.y, 2, 2.5);
      }

      // 3. Draw silky continuous S-curve curling smoke plumes from all 3 tips
      puffs.forEach((p) => {
        p.age += 1;
        const origin = tipCoords[p.stickIdx];
        if (p.age >= p.maxAge) {
          p.age = 0;
          p.x = origin.x;
          p.y = origin.y;
        }

        const prog = p.age / p.maxAge;
        const sway = Math.sin(t * 1.4 + prog * 6.5 + p.phase) * (0.25 + prog * 0.95);
        p.x += p.drift + sway;
        p.y -= p.riseSpeed * (1 - prog * 0.25);

        const radius = 4 + Math.pow(prog, 0.9) * 24;
        const fadeIn = Math.min(1, prog / 0.14);
        const fadeOut = 1 - Math.pow(Math.max(0, (prog - 0.2) / 0.8), 1.4);
        const alpha = isLit ? fadeIn * fadeOut * 0.34 : fadeIn * fadeOut * 0.04;

        const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, radius);
        g.addColorStop(0, `rgba(255, 246, 224, ${alpha})`);
        g.addColorStop(0.5, `rgba(235, 216, 186, ${alpha * 0.45})`);
        g.addColorStop(1, 'rgba(235, 216, 186, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({ rx: -ny * 5, ry: nx * 7 });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="relative mx-auto flex h-[320px] w-full max-w-[380px] items-center justify-center select-none sm:h-[340px]"
      style={{ perspective: '900px' }}
    >
      {/* Warm golden aura behind the bronze censer */}
      <div
        className={`pointer-events-none absolute bottom-10 h-48 w-48 rounded-full bg-radial from-[#ffdf85]/35 via-[#d4af37]/15 to-transparent blur-2xl transition-opacity duration-500 ${
          burningRatio > 0 ? 'opacity-100' : 'opacity-60'
        }`}
      />

      <div
        className="relative flex h-[340px] w-[380px] items-end justify-center transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Museum-grade Imperial Bronze Dragon-Ear Tripod Censer */}
        <img
          src={`${import.meta.env.BASE_URL}censer-bronze.png`}
          alt="盛唐鎏金双龙耳三足青铜大香炉"
          draggable={false}
          className="pointer-events-none relative z-10 mb-1 h-[225px] w-[225px] object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.7)]"
        />

        {/* 3-Stick "Center Tall, Sides Lower" Burning Incense + Silky Smoke Canvas Overlay */}
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        />
      </div>
    </div>
  );
}
