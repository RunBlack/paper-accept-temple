import { useEffect, useRef } from 'react';

interface CelestialBackdropProps {
  dimmed?: boolean;
}

export function CelestialBackdrop({ dimmed = false }: CelestialBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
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

    const motes = Array.from({ length: 76 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.0 + Math.random() * 2.4,
      vy: 0.25 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.3 + Math.random() * 0.6,
    }));

    let tick = 0;
    const render = () => {
      tick += 0.02;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const m of motes) {
        m.y -= m.vy;
        m.x += Math.sin(tick + m.phase) * 0.28;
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
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#3b210c]">
      {/* AI Xianxia Short-Drama Twin 3D White-Jade & Molten-Gold Heaven Staircase Panorama */}
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 ${
          dimmed ? 'scale-105 opacity-42 blur-[2px]' : 'scale-100 opacity-100'
        }`}
        style={{ backgroundImage: `url("${import.meta.env.BASE_URL}heaven-staircase-bg.jpg")` }}
      />

      {/* Pure Radiant Golden Buddha-Light Bloom (NO muddy dark vignette on courtyard!) */}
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

      {/* Rising Golden Ascension Light Particles */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
