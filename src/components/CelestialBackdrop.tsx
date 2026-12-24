import { useEffect, useRef } from 'react';

interface CelestialBackdropProps {
  dimmed?: boolean;
  lowPower?: boolean;
}

export function CelestialBackdrop({ dimmed = false, lowPower = false }: CelestialBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (lowPower) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const motes = Array.from({ length: 64 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.0 + Math.random() * 2.3,
      vy: 0.25 + Math.random() * 0.46,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.3 + Math.random() * 0.58,
    }));

    let tick = 0;
    let lastTime = performance.now();
    const onVisibility = () => {
      lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const render = (now: number) => {
      const dt60 = Math.min(2.5, Math.max(0.2, (now - lastTime) / (1000 / 60)));
      lastTime = now;
      tick += 0.02 * dt60;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const m of motes) {
        m.y -= m.vy * dt60;
        m.x += Math.sin(tick + m.phase) * 0.28 * dt60;
        if (m.y < -12) {
          m.y = canvas.height + 12;
          m.x = Math.random() * canvas.width;
        }
        const glow = m.alpha * (0.65 + 0.35 * Math.sin(tick * 2.2 + m.phase));
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.8);
        g.addColorStop(0, `rgba(255, 250, 220, ${glow})`);
        g.addColorStop(0.45, `rgba(255, 208, 96, ${glow * 0.5})`);
        g.addColorStop(1, 'rgba(255, 208, 96, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [lowPower]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#3b210c]">
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 ${
          dimmed ? 'scale-105 opacity-42 blur-[2px]' : 'scale-100 opacity-100'
        }`}
        style={{ backgroundImage: `url("${import.meta.env.BASE_URL}heaven-staircase-bg.jpg")` }}
      />

      {dimmed ? (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 70% at 50% 25%, rgba(255, 218, 120, 0.12) 0%, rgba(28, 14, 6, 0.68) 70%, rgba(18, 9, 3, 0.88) 100%)',
          }}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(64, 32, 8, 0.18) 0%, rgba(255, 232, 158, 0.04) 24%, rgba(255, 224, 130, 0.02) 76%, rgba(34, 16, 5, 0.42) 100%)',
          }}
        />
      )}

      {!lowPower && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />}
    </div>
  );
}
