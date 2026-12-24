import { useEffect, useRef, useState } from 'react';

interface WoodenFish3DProps {
  strikeTrigger: number;
  onStrikeClick: () => void;
  compact?: boolean;
  skin?: 'deepseek' | 'classic';
}

interface ShockRing {
  id: number;
}

/**
 * Stable-DOM Wooden Fish 3D stage:
 * Uses Web Animations API (`element.animate()`) on persistent `<img>` nodes instead of
 * mutating React `key` on every knock (eliminates DOM unmount/remount thrashing in Turbo mode).
 */
export function WoodenFish3D({
  strikeTrigger,
  onStrikeClick,
  compact = false,
  skin = 'deepseek',
}: WoodenFish3DProps) {
  const [rings, setRings] = useState<ShockRing[]>([]);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const fishImgRef = useRef<HTMLImageElement | null>(null);
  const malletImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (strikeTrigger <= 0) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!reducedMotion) {
      fishImgRef.current?.animate(
        [
          { transform: 'scale(1, 1) translateY(0)' },
          { transform: 'scale(1.035, 0.96) translateY(4px)', offset: 0.2 },
          { transform: 'scale(0.99, 1.012) translateY(-1px)', offset: 0.5 },
          { transform: 'scale(1, 1) translateY(0)' },
        ],
        { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );

      malletImgRef.current?.animate(
        [
          { transform: 'rotate(16deg)' },
          { transform: 'rotate(-14deg) translate(-8px, 14px)', offset: 0.2 },
          { transform: 'rotate(20deg)', offset: 0.48 },
          { transform: 'rotate(16deg)' },
        ],
        { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    }

    const id = Date.now() + Math.random();
    setRings((prev) => [...prev.slice(-3), { id }]);

    const ringTimer = setTimeout(() => {
      setRings((prev) => prev.filter((r) => r.id !== id));
    }, 560);

    return () => {
      clearTimeout(ringTimer);
    };
  }, [strikeTrigger]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({ rx: -ny * 6, ry: nx * 8 });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onStrikeClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={skin === 'deepseek' ? '敲击灵鲸赛博木鱼积攒功德' : '敲击传统紫檀木鱼积攒功德'}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      onClick={onStrikeClick}
      onKeyDown={handleKeyDown}
      className={`relative mx-auto flex w-full max-w-[440px] cursor-pointer items-center justify-center select-none focus-visible:rounded-3xl focus-visible:outline-2 focus-visible:outline-[#ffe899] ${
        compact ? 'h-[250px]' : 'h-[330px] sm:h-[360px]'
      }`}
      style={{ perspective: '900px' }}
      title="点击或按空格键敲击木鱼"
    >
      <div className="pointer-events-none absolute h-64 w-64 rounded-full bg-radial from-[#ffe58f]/32 via-[#d4af37]/14 to-transparent blur-2xl" />

      <div
        className="relative flex items-center justify-center transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {rings.map((ring) => (
          <div key={ring.id} className="pointer-events-none absolute left-[48%] top-[28%] z-20">
            <span className="animate-impact-flash absolute left-0 top-0 h-20 w-20 rounded-full bg-radial from-[#fff5cc] via-[#ffd86b]/60 to-transparent blur-md" />
            <span className="animate-shockwave absolute left-0 top-0 h-32 w-32 rounded-full border-2 border-[#ffe899]/90 shadow-[0_0_20px_rgba(255,220,115,0.85)]" />
          </div>
        ))}

        <img
          ref={fishImgRef}
          src={`${import.meta.env.BASE_URL}${skin === 'deepseek' ? 'muyu-deepseek.png' : 'muyu-fish.png'}`}
          alt={skin === 'deepseek' ? 'DeepSeek 灵鲸功德木鱼' : '传统紫檀双鱼衔珠木鱼'}
          width={310}
          height={310}
          draggable={false}
          className={`relative z-10 object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.65)] ${
            compact ? 'h-[215px] w-[215px]' : 'h-[285px] w-[285px] sm:h-[310px] sm:w-[310px]'
          }`}
        />

        <img
          ref={malletImgRef}
          src={`${import.meta.env.BASE_URL}muyu-mallet.png`}
          alt="红布包头木鱼槌"
          width={228}
          height={228}
          draggable={false}
          className={`pointer-events-none absolute z-30 object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.58)] ${
            compact
              ? '-right-1 -top-3 w-[160px]'
              : '-right-2 -top-4 w-[205px] sm:-right-3 sm:-top-5 sm:w-[228px]'
          }`}
          style={{
            transformOrigin: '92% 65%',
            transform: 'rotate(16deg)',
          }}
        />
      </div>
    </div>
  );
}
