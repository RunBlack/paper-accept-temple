import { useEffect, useRef } from 'react';

interface SmokeCanvasProps {
  intensity?: number; // 1 = ambient, 2.5 = freshly lit incense
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export function SmokeCanvas({ intensity = 1 }: SmokeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intensityRef = useRef(intensity);
  intensityRef.current = intensity;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const particles: Particle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const spawn = () => {
      const originX = canvas.width * 0.5 + (Math.random() - 0.5) * 260;
      const originY = canvas.height * 0.72 + (Math.random() - 0.5) * 60;
      particles.push({
        x: originX,
        y: originY,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -(0.35 + Math.random() * 0.65),
        size: 16 + Math.random() * 34,
        alpha: 0.03 + Math.random() * 0.05 * intensityRef.current,
        life: 0,
        maxLife: 240 + Math.random() * 180,
      });
    };

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const spawnChance = Math.min(0.45, 0.14 * intensityRef.current);
      if (Math.random() < spawnChance && particles.length < 75) {
        spawn();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        p.x += p.vx + Math.sin(p.life * 0.02 + i) * 0.28;
        p.y += p.vy;
        p.size += 0.18;

        const progress = p.life / p.maxLife;
        const fade = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;
        const currentAlpha = Math.max(0, p.alpha * fade);

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        grad.addColorStop(0, `rgba(230, 206, 160, ${currentAlpha})`);
        grad.addColorStop(0.5, `rgba(190, 165, 130, ${currentAlpha * 0.45})`);
        grad.addColorStop(1, 'rgba(190, 165, 130, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 opacity-80"
      aria-hidden="true"
    />
  );
}
