import { useEffect, useState } from 'react';

interface WoodenFish3DProps {
  strikeTrigger: number;
  onStrikeClick: () => void;
  compact?: boolean;
  skin?: 'deepseek' | 'classic';
}

interface ShockRing {
  id: number;
}

export function WoodenFish3D({
  strikeTrigger,
  onStrikeClick,
  compact = false,
  skin = 'deepseek',
}: WoodenFish3DProps) {
  const [rings, setRings] = useState<ShockRing[]>([]);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    if (strikeTrigger <= 0) return;
    const id = Date.now() + Math.random();
    setRings((prev) => [...prev.slice(-4), { id }]);

    const ringTimer = setTimeout(() => {
      setRings((prev) => prev.filter((r) => r.id !== id));
    }, 600);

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

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      onClick={onStrikeClick}
      className={`relative mx-auto flex w-full max-w-[440px] cursor-pointer items-center justify-center select-none ${
        compact ? 'h-[250px]' : 'h-[330px] sm:h-[360px]'
      }`}
      style={{ perspective: '900px' }}
      title="点击敲击传统紫檀木鱼"
    >
      {/* Warm radiant Buddha-light halo behind the wooden fish */}
      <div className="pointer-events-none absolute h-64 w-64 rounded-full bg-radial from-[#ffe58f]/32 via-[#d4af37]/14 to-transparent blur-2xl" />

      {/* 3D Perspective Stage */}
      <div
        className="relative flex items-center justify-center transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Golden impact flash & concentric ripple centered right on the middle crown of the wooden fish */}
        {rings.map((ring) => (
          <div key={ring.id} className="pointer-events-none absolute left-[48%] top-[28%] z-20">
            <span className="animate-impact-flash absolute left-0 top-0 h-20 w-20 rounded-full bg-radial from-[#fff5cc] via-[#ffd86b]/60 to-transparent blur-md" />
            <span className="animate-shockwave absolute left-0 top-0 h-32 w-32 rounded-full border-2 border-[#ffe899]/90 shadow-[0_0_20px_rgba(255,220,115,0.85)]" />
          </div>
        ))}

        {/* Sculpted DeepSeek Blue Whale or Classic Rosewood Wooden Fish */}
        <img
          key={`fish-${skin}-${strikeTrigger}`}
          src={`${import.meta.env.BASE_URL}${skin === 'deepseek' ? 'muyu-deepseek.png' : 'muyu-fish.png'}`}
          alt={skin === 'deepseek' ? 'DeepSeek 灵鲸功德木鱼' : '传统紫檀双鱼衔珠木鱼'}
          draggable={false}
          className={`relative z-10 object-contain ${
            strikeTrigger > 0 ? 'animate-muyu-bounce' : 'drop-shadow-[0_22px_28px_rgba(0,0,0,0.65)]'
          } ${
            compact ? 'h-[215px] w-[215px]' : 'h-[285px] w-[285px] sm:h-[310px] sm:w-[310px]'
          }`}
        />

        {/* Photorealistic Mallet positioned so the crimson head strikes dead-center on the wooden fish crown */}
        <img
          key={`mallet-${strikeTrigger}`}
          src={`${import.meta.env.BASE_URL}muyu-mallet.png`}
          alt="红布包头木鱼槌"
          draggable={false}
          className={`pointer-events-none absolute z-30 object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.58)] ${
            strikeTrigger > 0 ? 'animate-mallet-strike' : ''
          } ${
            compact
              ? '-right-1 -top-3 w-[160px]'
              : '-right-2 -top-4 w-[205px] sm:-right-3 sm:-top-5 sm:w-[228px]'
          }`}
          style={{
            transformOrigin: '92% 65%',
            transform: strikeTrigger === 0 ? 'rotate(16deg)' : undefined,
          }}
        />
      </div>
    </div>
  );
}
