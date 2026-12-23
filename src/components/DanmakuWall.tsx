import type { WishRecord } from '../types';

interface DanmakuWallProps {
  wishes: WishRecord[];
}

export function DanmakuWall({ wishes }: DanmakuWallProps) {
  const items = wishes.slice(0, 12);
  if (items.length === 0) return null;

  const row1Base = items.filter((_, i) => i % 2 === 0);
  const row2Base = items.filter((_, i) => i % 2 === 1);
  const row1 = row1Base.length > 0 ? row1Base : items;
  const row2 = row2Base.length > 0 ? row2Base : [...items].reverse();

  const renderPill = (w: WishRecord, key: string) => (
    <div
      key={key}
      className="inline-flex items-center gap-2 rounded-full border border-[#ffe494]/55 bg-[#4a230d]/82 px-3 py-0.5 text-[11.5px] text-[#fff7e6] shadow-[0_3px_10px_rgba(65,28,6,0.32)] backdrop-blur-sm"
    >
      <span className="font-venue rounded bg-[#c93429] px-1.5 py-0.5 text-[10.5px] font-bold text-[#fff8eb]">
        {w.shrineName}
      </span>
      <span className="font-semibold text-[#ffe89e]">{w.authorTag}</span>
      <span className="text-[#eed6ac]">[{w.paperCode}]</span>
      <span className="max-w-[260px] truncate text-[#fffaf0]">{w.wish}</span>
    </div>
  );

  return (
    <div className="relative space-y-1 overflow-hidden py-1.5">
      {/* Row 1: Slow serene scroll */}
      <div
        className="flex w-max gap-6 whitespace-nowrap animate-danmaku hover:[animation-play-state:paused]"
        style={{ animationDuration: '96s' }}
      >
        {[...row1, ...row1, ...row1].map((w, idx) => renderPill(w, `r1-${w.id}-${idx}`))}
      </div>

      {/* Row 2: Slightly slower staggered scroll */}
      <div
        className="flex w-max gap-6 whitespace-nowrap animate-danmaku hover:[animation-play-state:paused]"
        style={{ animationDuration: '112s', animationDelay: '-28s' }}
      >
        {[...row2, ...row2, ...row2].map((w, idx) => renderPill(w, `r2-${w.id}-${idx}`))}
      </div>
    </div>
  );
}
