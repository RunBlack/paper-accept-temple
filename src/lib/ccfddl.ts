import type { Shrine } from '../types';
import type { Lang } from './i18n';

export interface CcfddlConference {
  shortName: string;
  type: string;
  ccfRank: string;
  year: string;
  deadline: string;
  timezone: string;
  deadlineIso: string | null;
  acceptRate: string;
  date: string;
  place: string;
  link: string;
}

export interface CcfddlSnapshot {
  source: string;
  upstreamRepo?: string;
  syncedAt: string;
  count: number;
  conferences: CcfddlConference[];
}

export interface ShortDdlBadge {
  label: string;       // e.g. '今日', '9d', '42d', '审'
  status: 'urgent' | 'open' | 'closed';
  daysLeft: number | null;
}

/** Exact mapping from Accept 寺 Conference Shrine IDs to ccfddl.top `shortName` entries */
const SHRINE_TO_CCFDDL_NAMES: Record<string, string[]> = {
  'conf-icme': ['ICME'],
  'conf-icdm': ['ICDM', 'SDM'],
  'conf-ecml': ['ECML-PKDD'],
  'conf-icassp': ['ICASSP'],
  'conf-coling': ['COLING'],
  'conf-cikm': ['CIKM'],
  'conf-wsdm': ['WSDM'],
  'conf-miccai': ['MICCAI'],
  'conf-icra': ['ICRA'],
  'conf-emnlp': ['EMNLP'],
  'conf-eccv': ['ECCV'],
  'conf-acmmm': ['ACM MM'],
  'conf-ijcai': ['IJCAI'],
  'conf-aaai': ['AAAI'],
  'conf-sigir': ['SIGIR'],
  'conf-www': ['WWW'],
  'conf-kdd': ['SIGKDD'],
  'conf-sigmod': ['SIGMOD'],
  'conf-vldb': ['VLDB'],
  'conf-sigcomm': ['SIGCOMM', 'NSDI'],
  'conf-mobicom': ['MobiCom', 'INFOCOM'],
  'conf-usenix': ['USENIX Security', 'NDSS'],
  'conf-sp-ccs': ['S&P', 'CCS'],
  'conf-osdi': ['OSDI', 'SOSP'],
  'conf-siggraph': ['ACM SIGGRAPH', 'ACM SIGGRAPH ASIA'],
  'conf-iccv': ['ICCV'],
  'conf-acl': ['ACL'],
  'conf-iclr': ['ICLR'],
  'conf-icml': ['ICML'],
  'conf-neurips': ['NeurIPS'],
  'conf-cvpr': ['CVPR'],
};

const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) || '').replace(/\/$/, '');

/** Fetch live CCF deadlines via `/api/ccfddl` (Node backend live sync) or bundled `ccfddl-snapshot.json` (GitHub Pages / offline) */
export async function fetchCcfddlMap(): Promise<Record<string, CcfddlConference>> {
  let payload: CcfddlSnapshot | null = null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const res = await fetch(`${API_BASE}/api/ccfddl`, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as CcfddlSnapshot;
      if (Array.isArray(json.conferences) && json.conferences.length > 0) {
        payload = json;
      }
    }
  } catch {
    // Fallback to static snapshot below
  }

  if (!payload) {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}ccfddl-snapshot.json`);
      if (res.ok) {
        payload = (await res.json()) as CcfddlSnapshot;
      }
    } catch {
      return {};
    }
  }

  if (!payload || !Array.isArray(payload.conferences)) return {};

  const now = Date.now();
  const byName = new Map<string, CcfddlConference[]>();
  for (const c of payload.conferences) {
    const key = c.shortName.trim().toUpperCase();
    const arr = byName.get(key) ?? [];
    arr.push(c);
    byName.set(key, arr);
  }

  const pickBest = (candidates: CcfddlConference[]): CcfddlConference | undefined => {
    if (candidates.length === 0) return undefined;
    const upcoming = candidates
      .filter((c) => c.deadlineIso && new Date(c.deadlineIso).getTime() > now)
      .sort(
        (a, b) =>
          new Date(a.deadlineIso!).getTime() - new Date(b.deadlineIso!).getTime(),
      );
    if (upcoming.length > 0) return upcoming[0];

    return [...candidates].sort((a, b) => {
      const ta = a.deadlineIso ? new Date(a.deadlineIso).getTime() : 0;
      const tb = b.deadlineIso ? new Date(b.deadlineIso).getTime() : 0;
      return tb - ta;
    })[0];
  };

  const result: Record<string, CcfddlConference> = {};

  for (const [shrineId, names] of Object.entries(SHRINE_TO_CCFDDL_NAMES)) {
    const matches: CcfddlConference[] = [];
    for (const n of names) {
      const found = byName.get(n.trim().toUpperCase());
      if (found) matches.push(...found);
    }
    const chosen = pickBest(matches);
    if (chosen) {
      result[shrineId] = chosen;
    }
  }

  const ccfCMatches = payload.conferences.filter(
    (c) => c.ccfRank === 'C' && ['AI', 'CG', 'DB', 'NW'].includes(c.type),
  );
  const nextCcfC = pickBest(ccfCMatches);
  if (nextCcfC) {
    result['conf-c-hall'] = nextCcfC;
  }

  return result;
}

/** Get CCF rank tag ('A' | 'B' | 'C' | '顶') for a conference shrine */
export function getConferenceRankTag(shrine: Shrine): 'A' | 'B' | 'C' | '顶' {
  if (shrine.tier === 33) return '顶';
  if (shrine.tier >= 13) return 'A';
  if (shrine.tier >= 2) return 'B';
  return 'C';
}

/** Compute compact countdown badge for staircase plaques (e.g. '今日'/'Today', '9d', '42d', '审'/'Rev') */
export function getShortDdlBadge(conf?: CcfddlConference, lang: Lang = 'zh'): ShortDdlBadge | null {
  if (!conf || !conf.deadlineIso) return null;
  const diffMs = new Date(conf.deadlineIso).getTime() - Date.now();
  if (diffMs <= 0) {
    return { label: lang === 'en' ? 'Rev' : '审', status: 'closed', daysLeft: null };
  }
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 1) {
    return { label: lang === 'en' ? 'Now' : '今日', status: 'urgent', daysLeft: 1 };
  }
  return {
    label: `${days}d`,
    status: days <= 30 ? 'urgent' : 'open',
    daysLeft: days,
  };
}

/**
 * Compute chronological sort key for conferences within the same rank zone (CCF-A or CCF-B):
 * 1. Confirmed open upcoming deadlines (`diff > 0`) come FIRST, sorted ascending (`soonest DDL at the very top!`).
 * 2. Past-deadline / In-review conferences (`diff <= 0`) come next, sorted by their upcoming annual month-day cycle from today!
 */
export function getDeadlineSortScore(
  shrine: Shrine,
  ccfddlMap: Record<string, CcfddlConference>,
): number {
  const conf = ccfddlMap[shrine.id];
  const now = new Date();
  const nowMs = now.getTime();

  const iso = conf?.deadlineIso ?? shrine.nextDeadline ?? null;
  if (!iso) return 9e15 - shrine.tier;

  const target = new Date(iso);
  const diff = target.getTime() - nowMs;
  if (diff > 0) {
    // Active open deadline: smaller diff -> smaller score -> placed FIRST (at the top)!
    return diff;
  }

  // Closed / in-review: project month-day onto next rolling 12-month window so next-to-open cycles appear earlier!
  const curMonthDay = (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
  const confMonthDay = (target.getUTCMonth() + 1) * 100 + target.getUTCDate();
  const cycleOffset =
    confMonthDay >= curMonthDay ? confMonthDay - curMonthDay : 1200 + confMonthDay - curMonthDay;

  return 5e13 + cycleOffset * 1e6 - shrine.tier;
}

/**
 * Order all 33 Conference Shrines into top-to-bottom, left-to-right staircase display slots:
 * - Apex: Tier 33 (`Best Paper 凌霄殿`)
 * - CCF-A Zone (20 conferences, Flights 1..7): sorted with SOONEST upcoming deadline at the TOP!
 * - CCF-B Zone (11 conferences, Flights 8..10): sorted with SOONEST upcoming deadline at the TOP!
 * - Base: Tier 1 (`CCF-C 综合护法殿`) at the bottom-most anchor slot.
 */
export function getSortedConferenceShrines(
  conferences: Shrine[],
  ccfddlMap: Record<string, CcfddlConference>,
): Shrine[] {
  const apex = conferences.filter((s) => s.tier === 33);
  const ccfA = conferences
    .filter((s) => s.tier >= 13 && s.tier <= 32)
    .sort((a, b) => getDeadlineSortScore(a, ccfddlMap) - getDeadlineSortScore(b, ccfddlMap));
  const ccfB = conferences
    .filter((s) => s.tier >= 2 && s.tier <= 12)
    .sort((a, b) => getDeadlineSortScore(a, ccfddlMap) - getDeadlineSortScore(b, ccfddlMap));
  const ccfC = conferences.filter((s) => s.tier === 1);

  return [...apex, ...ccfA, ...ccfB, ...ccfC];
}

/** Format human-friendly CCFDDL countdown text */
export function formatCcfddlCountdown(conf?: CcfddlConference, lang: Lang = 'zh'): string | null {
  if (!conf) return null;
  const tag = `${conf.shortName}${conf.year ? ` '${conf.year.slice(-2)}` : ''}`;
  if (!conf.deadlineIso) {
    return lang === 'en'
      ? `${tag} · Deadline TBD (${conf.deadline || 'TBD'})`
      : `${tag} · 截稿期待定 (${conf.deadline || 'TBD'})`;
  }
  const diff = new Date(conf.deadlineIso).getTime() - Date.now();
  if (diff <= 0) {
    return lang === 'en'
      ? `${tag} Closed (${conf.deadline.split(' ')[0]}) · In Review`
      : `${tag} 本届已截稿 (${conf.deadline.split(' ')[0]}) · 审稿祈福期`;
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  return lang === 'en'
    ? `${tag} DDL in ${days}d ${hours}h (${conf.timezone})`
    : `距 ${tag} 截稿 ${days} 天 ${hours} 小时 (${conf.timezone})`;
}
