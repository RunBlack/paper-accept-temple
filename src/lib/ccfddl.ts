import type { Shrine } from '../types';
import { apiUrl, getApiMode } from './api';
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
  label: string;       // e.g. '今日'/'Now', '9d', '42d', '审'/'Rev'
  status: 'urgent' | 'open' | 'closed';
  daysLeft: number | null;
}

/** Exact mapping from Accept 寺 Conference Shrine IDs to ccfddl.top `shortName` entries */
export const SHRINE_TO_CCFDDL_NAMES: Record<string, string[]> = {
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

let lastSyncedAt: string | null = null;

export function getCcfddlSyncedAt(): string | null {
  return lastSyncedAt;
}

/**
 * Strictly normalize raw deadline + timezone ('AoE' = UTC-12, 'UTC±X', named zones)
 * so we never fall back to the visitor's browser local timezone when `deadlineIso` is regenerated.
 */
export function parseStrictDeadlineMs(conf?: CcfddlConference): number | null {
  if (!conf) return null;
  if (conf.deadlineIso) {
    const ms = Date.parse(conf.deadlineIso);
    if (Number.isFinite(ms)) return ms;
  }
  if (!conf.deadline || conf.deadline === 'TBD') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/.exec(conf.deadline.trim());
  if (!m) return null;

  const tz = (conf.timezone || 'AoE').trim().toUpperCase();
  const NAMED: Record<string, number> = {
    AOE: -12,
    UTC: 0,
    GMT: 0,
    PST: -8,
    PDT: -7,
    PT: -8,
    EST: -5,
    EDT: -4,
    ET: -5,
    CST: 8,
    CET: 1,
    CEST: 2,
    JST: 9,
  };

  let offsetHours: number | null = tz in NAMED ? NAMED[tz] : null;
  if (offsetHours === null) {
    const tzm = /^UTC([+-]\d{1,2})(?::?(\d{2}))?$/.exec(tz);
    if (tzm) {
      const sign = tzm[1].startsWith('-') ? -1 : 1;
      const hrs = Math.abs(parseInt(tzm[1], 10));
      const mins = tzm[2] ? parseInt(tzm[2], 10) / 60 : 0;
      offsetHours = sign * (hrs + mins);
    }
  }
  if (offsetHours === null) return null;

  return (
    Date.UTC(
      Number(m[1]),
      Number(m[2]) - 1,
      Number(m[3]),
      Number(m[4]),
      Number(m[5]),
      Number(m[6]),
    ) -
    offsetHours * 3600 * 1000
  );
}

/**
 * Fetch CCF deadlines:
 * - In `'static'` mode (GitHub Pages), skips `/api/ccfddl` completely (zero 3.2s wait!) and reads `./ccfddl-snapshot.json`.
 * - In `'server'` mode, queries `/api/v1/ccfddl` first and falls back to bundled snapshot.
 */
export async function fetchCcfddlMap(): Promise<Record<string, CcfddlConference>> {
  let payload: CcfddlSnapshot | null = null;

  if ((await getApiMode()) === 'server') {
    try {
      const res = await fetch(apiUrl('/api/v1/ccfddl'), {
        credentials: 'include',
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const json = (await res.json()) as CcfddlSnapshot;
        if (Array.isArray(json.conferences) && json.conferences.length > 0) {
          payload = json;
        }
      }
    } catch {
      // Fallback to static snapshot below
    }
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
  lastSyncedAt = payload.syncedAt || null;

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
      .map((c) => ({ conf: c, ms: parseStrictDeadlineMs(c) }))
      .filter((item): item is { conf: CcfddlConference; ms: number } => item.ms !== null && item.ms > now)
      .sort((a, b) => a.ms - b.ms);
    if (upcoming.length > 0) return upcoming[0].conf;

    return [...candidates].sort((a, b) => {
      const ta = parseStrictDeadlineMs(a) ?? 0;
      const tb = parseStrictDeadlineMs(b) ?? 0;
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

export function getConferenceRankTag(shrine: Shrine): 'A' | 'B' | 'C' | '顶' {
  if (shrine.tier === 33) return '顶';
  if (shrine.tier >= 13) return 'A';
  if (shrine.tier >= 2) return 'B';
  return 'C';
}

export function getShortDdlBadge(conf?: CcfddlConference, lang: Lang = 'zh'): ShortDdlBadge | null {
  const targetMs = parseStrictDeadlineMs(conf);
  if (targetMs === null) return null;
  const diffMs = targetMs - Date.now();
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
 * Chronological sort score within CCF-A or CCF-B rank zone:
 * - Confirmed upcoming deadlines (`diff > 0`) sort ascending (soonest DDL first).
 * - Closed / archived deadlines sort after all open deadlines without inventing fake next-year dates.
 */
export function getDeadlineSortScore(
  shrine: Shrine,
  ccfddlMap: Record<string, CcfddlConference>,
): number {
  const conf = ccfddlMap[shrine.id];
  const nowMs = Date.now();
  const targetMs =
    parseStrictDeadlineMs(conf) ?? (shrine.nextDeadline ? Date.parse(shrine.nextDeadline) : NaN);

  if (!Number.isFinite(targetMs)) return 9e15 - shrine.tier;

  const diff = targetMs - nowMs;
  if (diff > 0) {
    return diff;
  }
  // Archived / in-review: keep deterministic tier order below active open calls
  return 5e13 + Math.min(4e13, Math.abs(diff)) - shrine.tier * 1000;
}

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

export function formatCcfddlCountdown(conf?: CcfddlConference, lang: Lang = 'zh'): string | null {
  if (!conf) return null;
  const tag = `${conf.shortName}${conf.year ? ` '${conf.year.slice(-2)}` : ''}`;
  const targetMs = parseStrictDeadlineMs(conf);
  if (targetMs === null) {
    return lang === 'en'
      ? `${tag} · Deadline TBD (${conf.deadline || 'TBD'})`
      : `${tag} · 截稿期待定 (${conf.deadline || 'TBD'})`;
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return lang === 'en'
      ? `${tag} Closed (${conf.deadline.split(' ')[0]} ${conf.timezone || 'AoE'}) · In Review`
      : `${tag} 本届已截稿 (${conf.deadline.split(' ')[0]} ${conf.timezone || 'AoE'}) · 审稿祈福期`;
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  return lang === 'en'
    ? `${tag} DDL in ${days}d ${hours}h (${conf.timezone || 'AoE'})`
    : `距 ${tag} 截稿 ${days} 天 ${hours} 小时 (${conf.timezone || 'AoE'})`;
}
