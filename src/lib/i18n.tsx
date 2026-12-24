import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { SEED_VOWS, SEED_WISHES } from '../data/seedCommunity';
import type { Fortune, Shrine, VowRecord, WishRecord } from '../types';

export type Lang = 'zh' | 'en';

const LANG_STORAGE_KEY = 'accept_temple_lang_v1';

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

const LangContext = createContext<LangContextValue>({
  lang: 'zh',
  setLang: () => {},
  toggleLang: () => {},
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'zh') return saved;
    } catch {
      // ignore
    }
    return 'zh';
  });

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const toggleLang = () => setLang(lang === 'zh' ? 'en' : 'zh');

  useEffect(() => {
    document.title =
      lang === 'en'
        ? 'ACCEPT TEMPLE · 33 Heavens of Top Conferences & Journals'
        : 'Accept 寺 · 三十三重天 · 顶会顶刊祈福圣地';
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    }
  }, [lang]);

  return (
    <LangContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

/** Localize special Chinese venue names cleanly for English UI */
export function localizeVenueName(name: string, lang: Lang): string {
  if (lang === 'zh') return name;
  return name
    .replace('毕业神殿', 'Graduation & Defense Sanctuary')
    .replace('国自然神殿', 'NSFC & Research Grant Sanctuary')
    .replace('凌霄金榜 · Best Paper 殿', 'Best Paper Summit Hall')
    .replace('太清珠峰 · CNS 正刊殿', 'Nature · Science · Cell Summit')
    .replace('Nature / Science 顶级子刊', 'Nature / Science Flagship Sub-Journals')
    .replace('CCF-C 综合护法殿', 'CCF-C General Sanctuary')
    .replace('长明催审专殿', 'Fast-Review & Editorial Sanctuary');
}

/** Compact venue name for staircase plaques in zh / en */
export function localizeShortVenueName(name: string, lang: Lang): string {
  if (lang === 'en') {
    return name
      .replace('毕业神殿', 'Graduation Hall')
      .replace('国自然神殿', 'NSFC Grant Hall')
      .replace('凌霄金榜 · Best Paper 殿', 'Best Paper Summit')
      .replace('太清珠峰 · CNS 正刊殿', 'Nature · Science · Cell')
      .replace('Nature / Science 顶级子刊', 'Nature · Sci Sub')
      .replace('CCF-C 综合护法殿', 'CCF-C Hall')
      .replace('长明催审专殿', 'Fast-Review')
      .replace('USENIX Security / NDSS', 'USENIX')
      .replace('IEEE S&P / ACM CCS', 'S&P · CCS')
      .replace('MobiCom / INFOCOM', 'MobiCom')
      .replace('SIGCOMM / NSDI', 'SIGCOMM')
      .replace('ACM TOSEM / IEEE TSE', 'TOSEM · TSE')
      .replace('Pattern Recognition Letters', 'PR Letters')
      .replace('Information Sciences', 'Info. Sci.')
      .replace('Pattern Recognition', 'Pattern Rec.')
      .replace('Neural Networks', 'Neural Net.')
      .replace('Neurocomputing', 'Neurocomp.')
      .replace('ICDM / SDM', 'ICDM/SDM')
      .replace('OSDI / SOSP', 'OSDI/SOSP')
      .replace('ECML-PKDD', 'ECML')
      .replace('WWW (WebConf)', 'WWW');
  }
  return name
    .replace('凌霄金榜 · Best Paper 殿', 'Best Paper 凌霄殿')
    .replace('太清珠峰 · CNS 正刊殿', 'Nature · Science · Cell')
    .replace('Nature / Science 顶级子刊', 'Nature · Sci 子刊')
    .replace('CCF-C 综合护法殿', 'CCF-C 总殿')
    .replace('USENIX Security / NDSS', 'USENIX')
    .replace('IEEE S&P / ACM CCS', 'S&P · CCS')
    .replace('MobiCom / INFOCOM', 'MobiCom')
    .replace('SIGCOMM / NSDI', 'SIGCOMM')
    .replace('ACM TOSEM / IEEE TSE', 'TOSEM · TSE')
    .replace('Pattern Recognition Letters', 'PR Letters')
    .replace('Information Sciences', 'Info. Sci.')
    .replace('Pattern Recognition', 'Pattern Rec.')
    .replace('Neural Networks', 'Neural Net.')
    .replace('Neurocomputing', 'Neurocomp.')
    .replace('长明催审专殿', '催审护法殿')
    .replace('ICDM / SDM', 'ICDM/SDM')
    .replace('OSDI / SOSP', 'OSDI/SOSP')
    .replace('ECML-PKDD', 'ECML')
    .replace('WWW (WebConf)', 'WWW');
}

/** Localize shrine badge, deity, and blessing for English mode */
export function localizeShrineMeta(shrine: Shrine, lang: Lang) {
  if (lang === 'zh') {
    return {
      name: shrine.name,
      badge: shrine.badge,
      deity: shrine.deity,
      blessing: shrine.blessing,
      deadlineLabel: shrine.deadlineLabel,
    };
  }

  if (shrine.id === 'special-grad') {
    return {
      name: 'Graduation & Defense Sanctuary',
      badge: 'Supreme Sanctuary · Thesis & Defense Pass',
      deity: 'Celestial Guardian of Degrees & Theses',
      blessing:
        'Blesses your dissertation with <3% plagiarism check, All-A blind external reviews, unanimous defense committee approval, and on-time graduation!',
      deadlineLabel: 'Plagiarism Check · Blind Review · Oral Defense · Degree Awarded',
    };
  }

  if (shrine.id === 'special-nsfc') {
    return {
      name: 'NSFC & Research Grant Sanctuary',
      badge: 'Supreme Sanctuary · NSFC / Youth / General Grants',
      deity: 'Imperial Patron of Scientific Grants & Funding',
      blessing:
        'Blesses your NSFC / Youth / General / Postdoctoral grant proposal with All-A panel reviews, smooth committee approval, and full research funding!',
      deadlineLabel: 'Mar Submission · May Mail Review · Jul Panel · Aug Funded!',
    };
  }

  const venue = localizeVenueName(shrine.name, 'en');
  const isJournal = shrine.ladder === 'journal';
  const badgeEn =
    shrine.tier === 33
      ? isJournal
        ? '33rd Heaven · CNS Apex'
        : '33rd Heaven · Best Paper Apex'
      : isJournal
        ? shrine.tier >= 18
          ? 'CCF-A / Flagship Top Journal'
          : shrine.tier >= 6
            ? 'JCR Q1 / CAS Tier-1 Top Journal'
            : shrine.tier === 1
              ? 'Editorial & Fast-Review Patron'
              : 'Popular SCI Q2 Journal'
        : shrine.tier >= 13
          ? 'CCF-A · Flagship Conference'
          : shrine.tier >= 2
            ? 'CCF-B · Leading Conference'
            : 'CCF-C · All-Venue Sanctuary';

  const deityEn = isJournal
    ? shrine.tier === 33
      ? 'Supreme Patron of Scientific Discovery'
      : shrine.tier === 1
        ? 'Patron Saint of Swift Editorial Review'
        : `Patron Guardian of ${venue}`
    : shrine.tier === 33
      ? 'Supreme Sovereign of Best Paper Awards'
      : `Celestial Guardian of ${venue}`;

  const blessingEn = isJournal
    ? shrine.tier === 1
      ? 'Ends months of "With Editor / Under Review" limbo — swift desk-pass and minor revision!'
      : `May Associate Editors & Reviewers champion your ${venue} manuscript for smooth Minor Revision & Acceptance!`
    : shrine.tier === 33
      ? 'Ascend the 33rd Heaven! May Reviewer #2 bow in awe — Oral, Spotlight, and Best Paper Award!'
      : `May all reviewers praise your novelty & ablations — high scores, smooth rebuttal, and ${venue} Acceptance!`;

  return {
    name: venue,
    badge: badgeEn,
    deity: deityEn,
    blessing: blessingEn,
    deadlineLabel: isJournal ? 'Rolling Submissions · Swift Review' : 'Check Official CFP Schedule',
  };
}

/** English prayer templates for ShrineHall */
export function getEnglishShrineWishes(shrine: Shrine): string[] {
  if (shrine.id === 'special-grad') {
    return [
      'Praying at the Graduation Sanctuary: may my thesis receive All-A blind reviews and unanimous defense approval — zero delay, graduating on time!',
      'May my dissertation pass plagiarism & formatting checks on the first try, and may my advisor sign off smoothly!',
      'Bless my thesis defense presentation with crystal clarity — every committee question answered effortlessly!',
      'May both my publication requirements and dissertation chapters come together seamlessly for my degree this summer!',
      'Kind external thesis reviewers, zero major rewrites, smooth graduation, and an exciting next chapter ahead!',
    ];
  }
  if (shrine.id === 'special-nsfc') {
    return [
      'Offering incense at the NSFC Grant Sanctuary: may all five mail reviewers score our proposal Grade-A and champion it through the panel!',
      'Bless our Youth / General Research Grant proposal — crystal-clear scientific questions, strong preliminary results, and full funding in August!',
      'May discerning panel experts resonate deeply with our technical roadmap and vote unanimously to fund our project!',
      'Zero administrative check errors, compelling innovation points, and an official Grant Approval notice this autumn!',
      'Praying for abundant research funding so our lab can focus wholeheartedly on breakthrough discoveries!',
    ];
  }
  const n = localizeVenueName(shrine.name, 'en');
  if (shrine.ladder === 'journal') {
    return [
      `Offering incense at ${n}: may the Editor send our manuscript out swiftly and return Minor Revision -> Direct Accept!`,
      `Praying for kind reviewers at ${n} — no endless extra baselines, smooth acceptance so I can graduate on time!`,
      `May our response letter satisfy every reviewer at ${n}, leading straight to an Immediate Accept email!`,
      `Bless our theoretical proofs and experiments in ${n} — high impact, smooth publication, zero delays!`,
      `May Reviewer #2 be gentle and constructive — ${n} accepted on the first revision round!`,
    ];
  }
  return [
    `Offering incense to ${n}: may all three reviewers champion our novelty — Direct Accept or Oral!`,
    `May Reviewer #2 show mercy at ${n}, appreciate our ablations, and raise their score after Rebuttal!`,
    `Praying for zero OOM, clean SOTA convergence, and green scores across the board at ${n}!`,
    `May our Area Chair at ${n} recognize our core contribution and push our paper straight above the threshold!`,
    `Double-blind armor intact, crystal-clear Figure 1, and an unforgettable ${n} Acceptance notification!`,
  ];
}

/** English floating knock texts for WoodenFish */
export function getEnglishShrineKnockTexts(shrine: Shrine): { pool: string[]; presets: string[] } {
  if (shrine.id === 'special-grad') {
    const pool = [
      'Blind Review AAA +1',
      'Defense Unanimous Pass!',
      'Graduate On Time!',
      'Advisor Signs Today',
      'Plagiarism < 2%',
      'Degree Awarded!',
    ];
    return { pool, presets: pool.slice(0, 4) };
  }
  if (shrine.id === 'special-nsfc') {
    const pool = [
      'NSFC Grant Funded +1',
      'All-A Mail Reviews!',
      'Youth Grant Approved',
      'General Grant Funded',
      'Panel Unanimous Pass',
      'Full Budget Awarded!',
    ];
    return { pool, presets: pool.slice(0, 4) };
  }
  const n = localizeShortVenueName(shrine.name, 'en');
  const pool =
    shrine.ladder === 'journal'
      ? [
          `${n} Accepted +1`,
          'Minor Revision!',
          'Swift Desk-Pass',
          'Reviewer #2 Mercy',
          'AE Champions Paper',
          'SOTA Converged',
        ]
      : [
          `${n} Accepted +1`,
          'Strong Accept!',
          'Direct to Oral',
          'Rebuttal +2 Pts',
          'Reviewer #2 Mercy',
          'Zero OOM · SOTA',
        ];
  return { pool, presets: pool.slice(0, 4) };
}

const SEED_WISH_EN_BY_ID = new Map(SEED_WISHES.map((w) => [w.id, w]));
const SEED_VOW_EN_BY_ID = new Map(SEED_VOWS.map((v) => [v.id, v]));

/** Localize built-in seed wishes strictly by canonical seed ID (never hijacks identical user text!) */
export function localizeWishRecord(w: WishRecord, lang: Lang): WishRecord {
  if (lang === 'zh') return w;
  const seed = w.isSeed || w.id.startsWith('w-seed-') ? SEED_WISH_EN_BY_ID.get(w.id) : undefined;
  return {
    ...w,
    shrineName: localizeShortVenueName(w.shrineName, 'en'),
    authorTag:
      seed?.authorEn ??
      (w.authorTag === '匿名信众' || w.authorTag === '匿名科研信众'
        ? 'Anon Researcher'
        : w.authorTag),
    paperCode:
      seed?.paperCodeEn ??
      w.paperCode.replace('匿名稿', 'Anon').replace('匿名投稿', 'Anon Paper'),
    wish: seed?.wishEn ?? w.wish,
  };
}

/** Localize built-in seed vows strictly by canonical seed ID */
export function localizeVowRecord(v: VowRecord, lang: Lang): VowRecord {
  if (lang === 'zh') return v;
  const seed = v.isSeed || v.id.startsWith('v-seed-') ? SEED_VOW_EN_BY_ID.get(v.id) : undefined;
  if (seed) {
    return {
      ...v,
      shrineName: localizeVenueName(v.shrineName, 'en'),
      authorTag: seed.authorEn,
      paperCode: seed.paperCodeEn,
      scorePath: seed.scorePathEn,
      message: seed.messageEn,
    };
  }
  return {
    ...v,
    shrineName: localizeVenueName(v.shrineName, 'en'),
    authorTag: v.authorTag === '上岸信众' ? 'Accepted Scholar' : v.authorTag,
  };
}

/** Full 17 English Academic Fortunes aligned 1-to-1 by Fortune ID */
const EN_FORTUNES: Record<
  number,
  {
    code: string;
    grade: string;
    title: string;
    poem: [string, string, string, string];
    interpretation: string;
    yi: string;
    ji: string;
    sealText: string;
    cleansedHint?: string;
  }
> = {
  1: {
    code: 'Slip #1 · Prime',
    grade: 'Supreme',
    title: 'Direct to Oral · Clear Skies Ahead',
    poem: [
      'Three reviewers praise your novelty bright,',
      'Ablations airtight, every baseline right;',
      'No rebuttal battles needed this fall,',
      'Sail straight into the Main Track Oral Hall!',
    ],
    interpretation:
      'Supreme luck! Your motivation is crystal-clear and empirical evidence is compelling. Stay steady and polish the camera-ready.',
    yi: 'Refine Figure 1 palette, double-check BibTeX, prepare your talk early',
    ji: 'Changing backbone hyperparameters 10 minutes before the deadline',
    sealText: 'ORAL',
  },
  2: {
    code: 'Slip #2 · Soar',
    grade: 'Supreme',
    title: 'Spotlight Glory · Champion Reviewer',
    poem: [
      'One clean insight breaks the bottleneck wide,',
      'Metrics beat baselines on every side;',
      'The Area Chair nods with high acclaim,',
      'Spotlight acceptance crowns your name!',
    ],
    interpretation:
      'Strong novelty paired with practical utility — high chance of earning a Strong Accept champion and GitHub stars upon code release.',
    yi: 'Prepare clean open-source repo & qualitative visualizations',
    ji: 'Burying your main contribution under overly modest phrasing',
    sealText: 'SPOT',
  },
  3: {
    code: 'Slip #3 · Breeze',
    grade: 'Supreme',
    title: 'Minor Revision · Swift Acceptance',
    poem: [
      'After long waiting, dawn breaks clear,',
      'Gentle reviews bring welcome cheer;',
      'Polish two tables, clarify a line,',
      'The Editor signs: Accepted & Fine!',
    ],
    interpretation:
      'Patience pays off! Reviewer comments focus on minor clarifications rather than core flaws. Address each point politely to lock in acceptance.',
    yi: 'Highlight revisions clearly in blue & organize a crisp Response Letter',
    ji: 'Delaying your minor revision submission unnecessarily',
    sealText: 'ACPT',
  },
  4: {
    code: 'Slip #4 · Alchemy',
    grade: 'Supreme',
    title: 'SOTA Convergence · First-Run Gold',
    poem: [
      'Loss curves descend smooth and steep,',
      'Gradients stable while you sleep;',
      'One clean run beats massive compute,',
      'Morning reveals SOTA beyond dispute!',
    ],
    interpretation:
      'Phenomenal experiment karma! Your upcoming main runs and ablations are poised to converge cleanly above expectations.',
    yi: 'Fix random seeds, checkpoint best weights, archive training logs',
    ji: 'Leaving debug print statements that fill up the disk overnight',
    sealText: 'SOTA',
  },
  5: {
    code: 'Slip #5 · Turnaround',
    grade: 'Great',
    title: 'Rebuttal Comeback · Score Upgrade',
    poem: [
      'Initial borderline — keep your poise,',
      'Three crisp new rows silence the noise;',
      'Earnest data clears every doubt,',
      'Reviewers raise scores and help you out!',
    ],
    interpretation:
      'Initial questions center on verifiable experimental details. Answer concisely with hard numbers during Rebuttal for a high comeback probability.',
    yi: 'Summarize shared consensus first, answer critiques with compact tables',
    ji: 'Writing defensive or emotional replies to reviewers',
    sealText: 'RISE',
  },
  6: {
    code: 'Slip #6 · Patron',
    grade: 'Great',
    title: 'Wise Area Chair · Champion Ally',
    poem: [
      'Though split opinions briefly appear,',
      'True gold shines through critique severe;',
      'A discerning Chair sees what is new,',
      'And champions your paper safely through!',
    ],
    interpretation:
      'Even if one reviewer grades conservatively, your work hits a real domain pain point and is poised to win strong AC / AE backing.',
    yi: 'State your 3 core contributions unmistakably in the first 2 pages',
    ji: 'Hiding your strongest insight on page 14 of the Appendix',
    sealText: 'ALLY',
  },
  7: {
    code: 'Slip #7 · Smooth',
    grade: 'Great',
    title: 'Clean Presentation · Steady Acceptance',
    poem: [
      'Typesetting crisp as a mountain stream,',
      'Notation clear, structure a dream;',
      'All three reviewers read with delight,',
      'Acceptance arrives calm and bright!',
    ],
    interpretation:
      'High presentation quality gives reviewers an outstanding first impression. Scores remain solid across the board.',
    yi: 'Audit anonymous links, acknowledgments, and PDF metadata',
    ji: 'Leaving author usernames or lab paths inside code/PDF properties',
    sealText: 'SAFE',
  },
  8: {
    code: 'Slip #8 · Kindness',
    grade: 'Great',
    title: 'Constructive Reviewers · Gentle Breeze',
    poem: [
      'Fear not the legend of Reviewer Two,',
      'Kind peers await to guide you through;',
      'Helpful pointers sharpen your art,',
      'Warm acceptance gladdens the heart!',
    ],
    interpretation:
      'You are favored to meet constructive, generous reviewers whose suggestions genuinely elevate your paper.',
    yi: 'Incorporate thoughtful suggestions & credit related work thoroughly',
    ji: 'Brushing off a reviewer’s suggested discussion',
    sealText: 'KIND',
  },
  9: {
    code: 'Slip #9 · Polish',
    grade: 'Good',
    title: 'After Major Revision · Bright Horizon',
    poem: [
      'Fear not a heavy revision request,',
      'Jade needs carving to shine its best;',
      'Add the key baselines step by step,',
      'Round two returns with full Accept!',
    ],
    interpretation:
      'Reviewers value your core idea but ask for stronger baselines or generalization tests. Complete them methodically to win acceptance.',
    yi: 'Break revisions into a checklist and tackle the top 2 experiments first',
    ji: 'Giving up and withdrawing at the sight of Major Revision',
    sealText: 'PASS',
  },
  10: {
    code: 'Slip #10 · Clarity',
    grade: 'Good',
    title: 'Storytelling Wins · Upgrade Figure 1',
    poem: [
      'Your method itself is clever and sound,',
      'Yet clearer framing needs to be found;',
      'Redraw the teaser crisp and bold,',
      'And watch reviewer praise unfold!',
    ],
    interpretation:
      'Your technical core is solid; sharpening your narrative flow and Teaser Figure 1 will dramatically boost acceptance odds.',
    yi: 'Redesign Figure 1 for 10-second comprehension & unify math notation',
    ji: 'Walls of dense text without visual architecture diagrams',
    sealText: 'FIG1',
  },
  11: {
    code: 'Slip #11 · Synergy',
    grade: 'Good',
    title: 'Labmate Mock-Review · Spot the Blindspot',
    poem: [
      'Solo editing blurs the eye,',
      'One fresh reader spots why and high;',
      'Invite tough feedback before you send,',
      'Smooth acceptance awaits at the end!',
    ],
    interpretation:
      'Have two labmates run a ruthless "Mock Reviewer #2" pass before submission to catch hidden notation or baseline gaps.',
    yi: 'Cross-check equation indices and table bolding with co-authors',
    ji: 'Sending the draft to your advisor 1 hour before the deadline',
    sealText: 'TEAM',
  },
  12: {
    code: 'Slip #12 · Calm',
    grade: 'Good',
    title: 'Peace of Mind · Stop Refreshing OpenReview',
    poem: [
      'Refreshing portals a hundred times a day,',
      'Only steals your focus away;',
      'Start a fresh idea with steady cheer,',
      'Good news will knock when time is near!',
    ],
    interpretation:
      'Your submission is progressing normally through review. Rest well and sketch your next project while good news brews.',
    yi: 'Sleep early, exercise, and brainstorm your next paper',
    ji: 'Refreshing submission status at 3 AM',
    sealText: 'CALM',
  },
  13: {
    code: 'Slip #13 · Vigilance',
    grade: 'Fair',
    title: 'Details Decide · Prevent Desk-Reject',
    poem: [
      'A mighty dam guards every crack,',
      'Check page limits front to back;',
      'Template margins and citations neat,',
      'Careful inspection makes victory complete!',
    ],
    interpretation:
      'Your technical bar is near acceptance — guard carefully against formatting, page-limit, or anonymity slip-ups.',
    yi: 'Verify template margins, page limits, and bibliography years',
    ji: 'Uploading an unverified PDF in the final 60 seconds',
    sealText: 'CARE',
  },
  14: {
    code: 'Slip #14 · Focus',
    grade: 'Fair',
    title: 'Tight Compute · Surgical Ablations',
    poem: [
      'GPU queues stretch long tonight,',
      'Brute-force sweeps would stall your flight;',
      'Pick two decisive tests with grace,',
      'Precision wins the deadline race!',
    ],
    interpretation:
      'Compute or time is tight — avoid sprawling grid sweeps and focus on the 2–3 decisive experiments that prove your core claim.',
    yi: 'Use mixed precision, cache features, prioritize core ablations',
    ji: 'Launching 10 unfocused runs that clog the cluster',
    sealText: 'WISE',
  },
  15: {
    code: 'Slip #15 · Ward',
    grade: 'Cleanse',
    title: 'Grumpy Reviewer #2 · Knock Muyu 9x!',
    poem: [
      'A picky reviewer frowns in sight,',
      'Nitpicking details left and right;',
      'Knock the Cyber Muyu nine times clear,',
      'Turn harsh critique to acceptance cheer!',
    ],
    interpretation:
      'Signs of a nitpicky Reviewer #2 questioning baselines! Fear not — perform the 9-knock Muyu ritual below to dissolve bad luck immediately.',
    yi: 'Knock Muyu 9x to cleanse karma & prepare a concise Limitations/FAQ section',
    ji: 'Ignoring obvious baseline comparisons',
    sealText: 'WARD',
    cleansedHint:
      'Bad karma dissolved! Reviewer #2 is pacified — upgraded to [Great · Smooth Rebuttal Victory]!',
  },
  16: {
    code: 'Slip #16 · Phoenix',
    grade: 'Cleanse',
    title: 'CUDA OOM Alert · Knock Muyu 9x!',
    poem: [
      'Midnight training hits memory wall,',
      'VRAM spikes and tensors stall;',
      'Nine Muyu knocks restore your zen,',
      'Spot the bug and soar again!',
    ],
    interpretation:
      'Watch out for OOM or subtle tensor-shape bugs! Knock the Muyu 9 times to calm your mind and spot the bug in minutes.',
    yi: 'Knock Muyu 9x, inspect tensor shapes & gradient accumulation',
    ji: 'Restarting training blindly without reading the stack trace',
    sealText: 'HEAL',
    cleansedHint:
      'Furnace stabilized! OOM & NaN banished — upgraded to [Great · Clean Convergence]!',
  },
  17: {
    code: 'Slip #17 · Renewal',
    grade: 'Cleanse',
    title: 'Blessing in Disguise · Knock Muyu 9x!',
    poem: [
      'Clouds may hide one mountain peak,',
      'Yet brighter summits wait the meek;',
      'Nine Muyu knocks refresh your might,',
      'Your next submission hits top height!',
    ],
    interpretation:
      'If one cycle feels unlucky, your work still shines. Knock 9 times to turn feedback into an unstoppable next-venue acceptance!',
    yi: 'Knock Muyu 9x & turn review feedback into an upgrade checklist',
    ji: 'Doubting your research talent over noisy reviews',
    sealText: 'TURN',
    cleansedHint:
      'Fortune reversed! Upgraded to [Great · Triumph Ahead] — your upgraded paper will shine!',
  },
};

export function localizeFortune(fortune: Fortune, shrine: Shrine, lang: Lang): Fortune {
  if (lang === 'zh') return fortune;
  const en = EN_FORTUNES[fortune.id] ?? EN_FORTUNES[1];
  const venue = localizeVenueName(shrine.name, 'en');
  const isGrad = shrine.id === 'special-grad';
  const isNsfc = shrine.id === 'special-nsfc';
  const isJournal = shrine.ladder === 'journal';
  const role = isGrad
    ? 'Blind Thesis Reviewers & Defense Committee'
    : isNsfc
      ? 'Mail Review Experts & Grant Funding Panel'
      : isJournal
        ? 'AE & Editor-in-Chief'
        : 'Area Chair & Reviewers';
  const stage = isGrad
    ? 'external blind review and oral thesis defense'
    : isNsfc
      ? 'mail evaluation and panel funding vote'
      : isJournal
        ? 'peer review and revision'
        : 'initial review and Rebuttal';

  return {
    ...fortune,
    code: `${venue} · ${en.code}`,
    grade: fortune.grade, // internal grade checked for logic; display mapped via localizeGrade
    title: `${venue} · ${en.title}`,
    poem: en.poem,
    interpretation: `[${venue} Exclusive Oracle] ${en.interpretation} Attuned to ${venue}, the ${role} align favorably with your work — steady progress through ${stage} brings great news.`,
    yi: isGrad
      ? 'Double-check thesis TOC/citations, sharpen defense slides, rehearse your 15-min talk'
      : isNsfc
        ? 'Sharpen key scientific questions, polish technical roadmap & verify budget forms'
        : `${en.yi}; verify ${venue} formatting & submission checklist`,
    ji: en.ji,
    sealText:
      isGrad && !fortune.needsCleansing
        ? 'GRAD'
        : isNsfc && !fortune.needsCleansing
          ? 'FUND'
          : en.sealText,
    cleansedHint: en.cleansedHint ? `[${venue} Karma Cleansed] ${en.cleansedHint}` : undefined,
  };
}

export function localizeFortuneGrade(grade: string, cleansed: boolean, lang: Lang): string {
  if (lang === 'zh') {
    return cleansed ? '上吉签 · 已化煞' : grade;
  }
  if (cleansed) return 'Great · Cleansed';
  switch (grade) {
    case '上上签':
      return 'Supreme Luck';
    case '上吉签':
      return 'Great Luck';
    case '中吉签':
      return 'Good Luck';
    case '平签':
      return 'Steady Luck';
    case '化煞签':
      return 'Cleanse Slip';
    default:
      return grade;
  }
}
