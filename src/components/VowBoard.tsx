import { useState } from 'react';
import { Award, Heart, PlusCircle, X } from 'lucide-react';
import { SHRINES } from '../data/shrines';
import { localizeVenueName, localizeVowRecord, useLang } from '../lib/i18n';
import { soundEngine } from '../lib/sound';
import type { VowRecord } from '../types';

interface VowBoardProps {
  vows: VowRecord[];
  onSubmitVow: (payload: {
    shrineName: string;
    paperCode: string;
    scorePath: string;
    message: string;
    authorTag: string;
  }) => Promise<void>;
  onBlessVow: (id: string) => Promise<void>;
}

export function VowBoard({ vows, onSubmitVow, onBlessVow }: VowBoardProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';
  const [openModal, setOpenModal] = useState(false);
  const [shrineName, setShrineName] = useState(SHRINES[0].name);
  const [paperCode, setPaperCode] = useState('');
  const [scorePath, setScorePath] = useState('');
  const [authorTag, setAuthorTag] = useState('');
  const [message, setMessage] = useState('');
  const [blessedIds, setBlessedIds] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (submitting || !message.trim()) return;
    setSubmitting(true);
    soundEngine.playTempleBell();
    try {
      await onSubmitVow({
        shrineName,
        paperCode: paperCode.trim() || (isEn ? 'Accepted Paper' : '已录用论文'),
        scorePath: scorePath.trim() || 'Accept',
        message: message.trim(),
        authorTag: authorTag.trim() || (isEn ? 'Accepted Scholar' : '上岸信众'),
      });
      setPaperCode('');
      setScorePath('');
      setAuthorTag('');
      setMessage('');
      setOpenModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBless = async (id: string) => {
    if (blessedIds[id]) return;
    soundEngine.playWoodenFish();
    setBlessedIds((prev) => ({ ...prev, [id]: true }));
    await onBlessVow(id);
  };

  return (
    <div className="space-y-5">
      <div className="zen-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <h2
            className={
              isEn
                ? 'font-venue-display flex items-center gap-2.5 text-2xl font-extrabold tracking-wider text-[#f5d77f]'
                : 'font-calligraphy flex items-center gap-2 text-3xl tracking-widest text-[#f5d77f]'
            }
          >
            <Award className="h-6 w-6 shrink-0 text-[#d4af37]" />
            <span>{isEn ? 'HALL OF ACCEPTED VOWS' : '中稿还愿金榜'}</span>
            <span className="font-venue rounded-full border border-[#ffe28a]/35 bg-[#ffe28a]/12 px-2.5 py-0.5 text-xs font-bold text-[#ffea9e]">
              {vows.length}
            </span>
          </h2>
          <p className="mt-1 text-xs text-[#cbb99b]">
            {isEn
              ? 'Accepted authors, funded PIs & newly minted graduates fulfill their vows here — click [Claim Karma] to share their luck!'
              : '顶会顶刊录用、国自然获批与顺利毕业的同门在此镀金身还愿，点击【沾喜气】可吸纳同款好运！'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpenModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f5d77f] px-4 py-2.5 text-sm font-bold text-[#17110a] shadow-lg transition hover:brightness-105 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          {isEn ? 'Fulfill Vow · Post Good News' : '喜报上岸 · 我要还愿'}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {vows.map((rawVow) => {
          const vow = localizeVowRecord(rawVow, lang);
          const blessed = Boolean(blessedIds[vow.id]);
          return (
            <article
              key={vow.id}
              className="zen-card flex flex-col justify-between rounded-2xl border-[#d4af37]/35 p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#d4af37]/20 px-2 py-0.5 text-xs font-bold text-[#f5d77f]">
                    {vow.shrineName}
                  </span>
                  <span className="text-[11px] font-semibold text-[#f38b82]">{vow.scorePath}</span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#efe5d1]">{vow.message}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#d4af37]/15 pt-3">
                <div className="text-xs text-[#9e8f77]">
                  <span className="text-[#e5c46a]">{vow.authorTag}</span> · {vow.paperCode}
                </div>

                <button
                  type="button"
                  onClick={() => handleBless(vow.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    blessed
                      ? 'bg-[#c83e37]/25 text-[#f7a8a2]'
                      : 'border border-[#d4af37]/35 bg-[#d4af37]/10 text-[#f5d77f] hover:bg-[#d4af37]/25'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${blessed ? 'fill-[#f38b82]' : ''}`} />
                  {blessed
                    ? isEn
                      ? 'Karma Claimed'
                      : '已沾喜气'
                    : isEn
                      ? 'Claim Karma'
                      : '沾喜气'}{' '}
                  ({vow.blessings})
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Submit Vow Modal */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="zen-card w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
              <h3
                className={
                  isEn
                    ? 'font-venue-display text-xl font-extrabold tracking-wider text-[#f5d77f]'
                    : 'font-calligraphy text-2xl text-[#f5d77f]'
                }
              >
                {isEn ? 'FULFILL VOW · GOLDEN PLAQUE' : '镀金身 · 写还愿匾额'}
              </h3>
              <button
                type="button"
                onClick={() => setOpenModal(false)}
                className="text-[#9e8f77] hover:text-[#f7e7c4] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#b5a489]">
                    {isEn ? 'Accepted Venue' : '中稿顶会 / 顶刊'}
                  </label>
                  <select
                    value={shrineName}
                    onChange={(e) => setShrineName(e.target.value)}
                    className="w-full rounded-lg border border-[#d4af37]/25 bg-[#100d0b] px-3 py-2 text-sm text-[#f6e8cc]"
                  >
                    {SHRINES.map((s) => (
                      <option key={s.id} value={s.name}>
                        {localizeVenueName(s.name, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#b5a489]">
                    {isEn ? 'Score Trajectory / Decision' : '分数轨迹 / 结果'}
                  </label>
                  <input
                    type="text"
                    value={scorePath}
                    onChange={(e) => setScorePath(e.target.value)}
                    placeholder={isEn ? 'e.g. 5/6/8 -> Oral' : '如 5/6/8 Oral'}
                    className="w-full rounded-lg border border-[#d4af37]/25 bg-[#100d0b] px-3 py-2 text-sm text-[#f6e8cc]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#b5a489]">
                    {isEn ? 'Paper Alias' : '论文代号'}
                  </label>
                  <input
                    type="text"
                    value={paperCode}
                    onChange={(e) => setPaperCode(e.target.value)}
                    placeholder={isEn ? 'e.g. Paper #1024' : '如 Paper #1024'}
                    className="w-full rounded-lg border border-[#d4af37]/25 bg-[#100d0b] px-3 py-2 text-sm text-[#f6e8cc]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#b5a489]">
                    {isEn ? 'Author Alias' : '道号 / 署名'}
                  </label>
                  <input
                    type="text"
                    value={authorTag}
                    onChange={(e) => setAuthorTag(e.target.value)}
                    placeholder={isEn ? 'e.g. Graduating PhD' : '如 顺利毕业人'}
                    className="w-full rounded-lg border border-[#d4af37]/25 bg-[#100d0b] px-3 py-2 text-sm text-[#f6e8cc]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#b5a489]">
                  {isEn ? 'Acceptance Story & Blessing' : '还愿喜报与经验传福'}
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Share your acceptance joy & pass good luck to fellow researchers!'
                      : '分享你的中稿喜悦，把好运传给正在赶 DDL 的同门！'
                  }
                  maxLength={180}
                  className="w-full resize-none rounded-lg border border-[#d4af37]/25 bg-[#100d0b] px-3 py-2 text-sm text-[#f6e8cc]"
                />
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || !message.trim()}
                className="w-full rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f5d77f] py-2.5 text-sm font-bold text-[#17110a] disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? isEn
                    ? 'Engraving Golden Plaque...'
                    : '正在镌刻金榜...'
                  : isEn
                    ? 'Engrave on Hall of Vows (+66 Merit)'
                    : '挂上还愿金榜 (+66 功德)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
