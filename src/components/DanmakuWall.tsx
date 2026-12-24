import { localizeWishRecord, useLang } from '../lib/i18n';
import type { WishRecord } from '../types';

interface DanmakuWallProps {
  wishes: WishRecord[];
  hidden?: boolean;
}

export function DanmakuWall({ wishes, hidden = false }: DanmakuWallProps) {
  const { lang } = useLang();
  if (hidden) return null;

  const items = wishes.slice(0, 24).map((w) => localizeWishRecord(w, lang));
  if (items.length === 0) return null;

  const row1Base = items.filter((_, i) => i % 2 === 0);
  const row2Base = items.filter((_, i) => i % 2 === 1);
  const row1 = row1Base.length > 0 ? row1Base : items;
  const row2 = row2Base.length > 0 ? row2Base : [...items].reverse();

  const renderPill = (w: WishRecord, key: string) => {
    const isMilestone =
      w.shrineId === 'special-grad' ||
      w.shrineId === 'special-nsfc' ||
      w.shrineName.includes('毕业') ||
      w.shrineName.includes('国自然') ||
      w.shrineName.includes('Graduation') ||
      w.shrineName.includes('NSFC');

    return (
      <div
        key={key}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] text-[#fff7e6] shadow-[0_2px_8px_rgba(65,28,6,0.28)] backdrop-blur-xs ${
          isMilestone
            ? 'border-[#ffe899]/80 bg-gradient-to-r from-[#6e170e]/88 to-[#4d1808]/88'
            : 'border-[#ffe494]/50 bg-[#47210c]/80'
        }`}
      >
        <span
          className={`font-venue rounded px-1.5 py-[1px] text-[10px] font-extrabold ${
            isMilestone ? 'bg-[#ffe696] text-[#5c1207]' : 'bg-[#c93429] text-[#fff8eb]'
          }`}
        >
          {w.shrineName}
        </span>
        <span className="font-semibold text-[#ffe89e]">{w.authorTag}</span>
        <span className="text-[#e8cea2]">[{w.paperCode}]</span>
        <span className="max-w-[290px] truncate text-[#fffaf0]">{w.wish}</span>
      </div>
    );
  };

  return (
    <div
      aria-label="祈福功德飘屏"
      className="relative space-y-1 overflow-hidden border-b border-[#ffe28a]/15 bg-[#241006]/28 py-1.5"
    >
      <div
        className="flex w-max gap-3.5 whitespace-nowrap animate-danmaku-seamless hover:[animation-play-state:paused] motion-reduce:[animation-play-state:paused]"
        style={{ animationDuration: '108s' }}
      >
        {[...row1, ...row1].map((w, idx) => renderPill(w, `r1-${w.id}-${idx}`))}
      </div>

      <div
        className="flex w-max gap-3.5 whitespace-nowrap animate-danmaku-seamless hover:[animation-play-state:paused] motion-reduce:[animation-play-state:paused]"
        style={{ animationDuration: '124s', animationDelay: '-42s' }}
      >
        {[...row2, ...row2].map((w, idx) => renderPill(w, `r2-${w.id}-${idx}`))}
      </div>
    </div>
  );
}
