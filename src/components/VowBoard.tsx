import { useState } from 'react';
import { Award, Heart, MessageSquarePlus, PlusCircle, X } from 'lucide-react';
import { SHRINES } from '../data/shrines';
import { getBlessedVowIds, markVowBlessed } from '../lib/api';
import { localizeVenueName, localizeVowRecord, useLang } from '../lib/i18n';
import { soundEngine } from '../lib/sound';
import type { ForumAttachmentCard, VowRecord } from '../types';

interface VowBoardProps {
  vows: VowRecord[];
  onSubmitVow: (payload: {
    shrineId?: string;
    shrineName: string;
    paperCode: string;
    scorePath: string;
    message: string;
    authorTag: string;
  }) => Promise<void>;
  onBlessVow: (id: string) => Promise<void>;
  onShareToForum?: (card: ForumAttachmentCard) => void;
}

export function VowBoard({ vows, onSubmitVow, onBlessVow, onShareToForum }: VowBoardProps) {
  const { lang } = useLang();
  const isEn = lang === 'en';
  const [openModal, setOpenModal] = useState(false);
  const [selectedShrineId, setSelectedShrineId] = useState(SHRINES[0].id);
  const [paperCode, setPaperCode] = useState('');
  const [scorePath, setScorePath] = useState('');
  const [authorTag, setAuthorTag] = useState('');
  const [message, setMessage] = useState('');
  const [syncToForum, setSyncToForum] = useState(false);
  const [blessedIds, setBlessedIds] = useState<Record<string, boolean>>(() => getBlessedVowIds());
  const [submitting, setSubmitting] = useState(false);

  const chosenShrine = SHRINES.find((s) => s.id === selectedShrineId) ?? SHRINES[0];
  const isGrad = chosenShrine.id === 'special-grad';
  const isNsfc = chosenShrine.id === 'special-nsfc';

  const handleSubmit = async () => {
    if (submitting || !message.trim()) return;
    setSubmitting(true);
    soundEngine.playTempleBell();
    const resolvedCode =
      paperCode.trim() ||
      (isGrad
        ? isEn
          ? 'Dissertation-2026'
          : '学位大论文'
        : isNsfc
          ? isEn
            ? 'NSFC-Proposal'
            : '国自然本子'
          : isEn
            ? 'Accepted Paper'
            : '已录用论文');
    const resolvedScore =
      scorePath.trim() ||
      (isGrad ? 'Blind Review AAA' : isNsfc ? 'All-A Funded' : 'Accept');
    const resolvedAuthor =
      authorTag.trim() || (isEn ? 'Accepted Scholar' : '上岸信众');
    const cleanMsg = message.trim();

    try {
      await onSubmitVow({
        shrineId: chosenShrine.id,
        shrineName: chosenShrine.name,
        paperCode: resolvedCode,
        scorePath: resolvedScore,
        message: cleanMsg,
        authorTag: resolvedAuthor,
      });

      if (syncToForum && onShareToForum) {
        onShareToForum({
          type: 'vow',
          shrineId: chosenShrine.id,
          shrineName: chosenShrine.name,
          title: `${chosenShrine.name} · ${resolvedScore}`,
          subtitle: `${resolvedCode} · ${resolvedAuthor}`,
          badge: isEn ? 'Vow Fulfilled' : '还愿金榜',
          body: cleanMsg,
        });
      }

      setPaperCode('');
      setScorePath('');
      setAuthorTag('');
      setMessage('');
      setSyncToForum(false);
      setOpenModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBless = async (id: string) => {
    if (blessedIds[id]) return;
    soundEngine.playWoodenFish();
    markVowBlessed(id);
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
            <span>{isEn ? 'HALL OF ACCEPTED VOWS' : '上岸还愿金榜'}</span>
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
          const isDemoSeed = Boolean(rawVow.isSeed || rawVow.id.startsWith('v-seed-'));
          return (
            <article
              key={vow.id}
              className="zen-card flex flex-col justify-between rounded-2xl border-[#d4af37]/35 p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-[#d4af37]/20 px-2 py-0.5 text-xs font-bold text-[#f5d77f]">
                      {vow.shrineName}
                    </span>
                    {isDemoSeed && (
                      <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-[#cbb793]">
                        {isEn ? 'Featured' : '精选案例'}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-[#f38b82]">{vow.scorePath}</span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#efe5d1]">{vow.message}</p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#d4af37]/15 pt-3">
                <div className="min-w-0 truncate text-xs text-[#9e8f77]">
                  <span className="text-[#e5c46a]">{vow.authorTag}</span> · {vow.paperCode}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {onShareToForum && !isDemoSeed && (
                    <button
                      type="button"
                      onClick={() =>
                        onShareToForum({
                          type: 'vow',
                          shrineId: rawVow.shrineId || 'conf-cvpr',
                          shrineName: rawVow.shrineName,
                          title: `${vow.shrineName} · ${vow.scorePath}`,
                          subtitle: `${vow.paperCode} · ${vow.authorTag}`,
                          badge: isEn ? 'Vow Fulfilled' : '还愿金榜',
                          body: vow.message,
                        })
                      }
                      title={isEn ? 'Discuss in Forum' : '发帖到论道广场交流经验'}
                      className="rounded-full border border-[#ffe28a]/30 bg-black/25 p-1.5 text-[#ffe699] hover:bg-[#ffe28a]/15 cursor-pointer"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                    </button>
                  )}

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
                        ? 'Claimed'
                        : '已沾喜气'
                      : isEn
                        ? 'Claim Karma'
                        : '沾喜气'}{' '}
                    ({vow.blessings})
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {openModal && (
        <div
          role="dialog"
          aria-modal="true"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpenModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="zen-card w-full max-w-md rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
              <h3
                className={
                  isEn
                    ? 'font-venue-display text-xl font-extrabold tracking-wider text-[#f5d77f]'
                    : 'font-calligraphy text-2xl text-[#f5d77f]'
                }
              >
                {isEn ? 'FULFILL VOW · GOLDEN PLAQUE' : '镀金身 · 写上岸还愿匾'}
              </h3>
              <button
                type="button"
                aria-label="Close"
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
                    {isEn ? 'Sanctuary / Venue' : '上岸殿堂（顶会/顶刊/毕业/基金）'}
                  </label>
                  <select
                    value={selectedShrineId}
                    onChange={(e) => setSelectedShrineId(e.target.value)}
                    className="w-full rounded-lg border border-[#d4af37]/25 bg-[#100d0b] px-3 py-2 text-sm text-[#f6e8cc]"
                  >
                    {SHRINES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {localizeVenueName(s.name, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#b5a489]">
                    {isGrad
                      ? isEn
                        ? 'Review & Defense Result'
                        : '盲审 / 答辩结果'
                      : isNsfc
                        ? isEn
                          ? 'Grant Category & Outcome'
                          : '立项类别 / 评审结果'
                        : isEn
                          ? 'Score Trajectory / Decision'
                          : '分数轨迹 / 录用结果'}
                  </label>
                  <input
                    type="text"
                    value={scorePath}
                    onChange={(e) => setScorePath(e.target.value)}
                    placeholder={
                      isGrad
                        ? isEn
                          ? 'e.g. Blind Review AAA'
                          : '如 盲审三优 AAA'
                        : isNsfc
                          ? isEn
                            ? 'e.g. Youth Grant Funded'
                            : '如 青基五审全A立项'
                          : isEn
                            ? 'e.g. 5/6/8 -> Oral'
                            : '如 5/6/8 Oral'
                    }
                    className="w-full rounded-lg border border-[#d4af37]/25 bg-[#100d0b] px-3 py-2 text-sm text-[#f6e8cc]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#b5a489]">
                    {isGrad
                      ? isEn
                        ? 'Thesis Alias'
                        : '大论文代号'
                      : isNsfc
                        ? isEn
                          ? 'Grant Alias'
                          : '基金本子代号'
                        : isEn
                          ? 'Paper Alias'
                          : '论文代号'}
                  </label>
                  <input
                    type="text"
                    value={paperCode}
                    onChange={(e) => setPaperCode(e.target.value)}
                    placeholder={
                      isGrad
                        ? 'Thesis-2026'
                        : isNsfc
                          ? 'NSFC-Youth'
                          : isEn
                            ? 'e.g. Paper #1024'
                            : '如 Paper #1024'
                    }
                    className="w-full rounded-lg border border-[#d4af37]/25 bg-[#100d0b] px-3 py-2 text-sm text-[#f6e8cc]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#b5a489]">
                    {isEn ? 'Scholar Alias' : '道号 / 署名'}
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
                  {isEn ? 'Milestone Story & Blessing' : '上岸喜报与经验传福'}
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Share your milestone joy & pass good luck to fellow researchers!'
                      : '分享你的中稿/立项/毕业喜悦，把好运传给正在冲刺的同门！'
                  }
                  maxLength={180}
                  className="w-full resize-none rounded-lg border border-[#d4af37]/25 bg-[#100d0b] px-3 py-2 text-sm text-[#f6e8cc]"
                />
              </div>

              {onShareToForum && (
                <label className="flex items-center gap-2 rounded-xl border border-[#ffe28a]/20 bg-black/25 px-3 py-2 text-xs text-[#ebd8b5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncToForum}
                    onChange={(e) => setSyncToForum(e.target.checked)}
                    className="accent-[#d4af37]"
                  />
                  <span>
                    {isEn
                      ? 'Also open in Forum composer as a structured Vow Card'
                      : '同时带此【还愿喜报卡】跳转至论道广场发帖分享经验'}
                  </span>
                </label>
              )}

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
