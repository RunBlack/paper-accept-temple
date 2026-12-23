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

  /** Pick the best upcoming conference record (soonest future deadline first; otherwise most recent deadline) */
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

  // Tier 1 CCF-C Hall: surface the next upcoming hot CCF-C AI/CV/DM conference from ccfddl.top!
  const ccfCMatches = payload.conferences.filter(
    (c) => c.ccfRank === 'C' && ['AI', 'CG', 'DB', 'NW'].includes(c.type),
  );
  const nextCcfC = pickBest(ccfCMatches);
  if (nextCcfC) {
    result['conf-c-hall'] = nextCcfC;
  }

  return result;
}

/** Format human-friendly CCFDDL countdown text */
export function formatCcfddlCountdown(conf?: CcfddlConference): string | null {
  if (!conf) return null;
  const tag = `${conf.shortName}${conf.year ? ` '${conf.year.slice(-2)}` : ''}`;
  if (!conf.deadlineIso) {
    return `${tag} · 截稿期待定 (${conf.deadline || 'TBD'})`;
  }
  const diff = new Date(conf.deadlineIso).getTime() - Date.now();
  if (diff <= 0) {
    return `${tag} 本届已截稿 (${conf.deadline.split(' ')[0]}) · 审稿祈福期`;
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  return `距 ${tag} 截稿 ${days} 天 ${hours} 小时 (${conf.timezone})`;
}
