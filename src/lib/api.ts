import { SEED_VOWS, SEED_WISHES } from '../data/seedCommunity';
import { SHRINES } from '../data/shrines';
import type { IncenseTierId, TempleStats, VowRecord, WishRecord } from '../types';

const STORAGE_KEY = 'cyber_temple_state_v3';
const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
const apiUrl = (p: string) => `${API_BASE}${p}`;

function stripSeedWishes(): WishRecord[] {
  return SEED_WISHES.map(({ authorEn: _a, paperCodeEn: _p, wishEn: _w, ...rest }) => rest);
}

function stripSeedVows(): VowRecord[] {
  return SEED_VOWS.map(
    ({ authorEn: _a, paperCodeEn: _p, scorePathEn: _s, messageEn: _m, ...rest }) => rest,
  );
}

/** Ensure state always includes the full rich community feed while keeping user submissions first */
function enrichWithCommunitySeeds(raw: TempleStats): TempleStats {
  const seedWishes = stripSeedWishes();
  const existingWishIds = new Set(raw.wishes.map((w) => w.id));
  const mergedWishes = [
    ...raw.wishes,
    ...seedWishes.filter((sw) => !existingWishIds.has(sw.id)),
  ].slice(0, 60);

  const seedVows = stripSeedVows();
  const existingVowIds = new Set(raw.vows.map((v) => v.id));
  const mergedVows = [
    ...raw.vows,
    ...seedVows.filter((sv) => !existingVowIds.has(sv.id)),
  ].slice(0, 60);

  const mergedCounts = { ...raw.shrineCounts };
  for (const s of SHRINES) {
    if (!mergedCounts[s.id] || mergedCounts[s.id] < s.baseIncense) {
      mergedCounts[s.id] = s.baseIncense;
    }
  }

  return {
    ...raw,
    shrineCounts: mergedCounts,
    wishes: mergedWishes,
    vows: mergedVows,
  };
}

function buildDefaultState(): TempleStats {
  const shrineCounts: Record<string, number> = {};
  let totalIncense = 0;
  for (const s of SHRINES) {
    shrineCounts[s.id] = s.baseIncense;
    totalIncense += s.baseIncense;
  }

  return {
    totalIncense,
    totalMerit: 2894510,
    shrineCounts,
    wishes: stripSeedWishes(),
    vows: stripSeedVows(),
  };
}

function readLocalState(): TempleStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return enrichWithCommunitySeeds(JSON.parse(raw) as TempleStats);
    }
  } catch {
    // ignore
  }
  const initial = buildDefaultState();
  writeLocalState(initial);
  return initial;
}

function writeLocalState(state: TempleStats) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export async function fetchTempleState(): Promise<{ state: TempleStats; online: boolean }> {
  try {
    const res = await fetch(apiUrl('/api/state'), { signal: AbortSignal.timeout(1800) });
    if (res.ok) {
      const data = enrichWithCommunitySeeds((await res.json()) as TempleStats);
      writeLocalState(data);
      return { state: data, online: true };
    }
  } catch {
    // fallback to localStorage
  }
  return { state: readLocalState(), online: false };
}

export async function submitIncense(payload: {
  shrineId: string;
  shrineName: string;
  tier: IncenseTierId;
  paperCode: string;
  wish: string;
  authorTag: string;
}): Promise<{ state: TempleStats; record: WishRecord; online: boolean }> {
  try {
    const res = await fetch(apiUrl('/api/incense'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const data = (await res.json()) as { record: WishRecord; state: TempleStats };
      const enriched = enrichWithCommunitySeeds(data.state);
      writeLocalState(enriched);
      return { record: data.record, state: enriched, online: true };
    }
  } catch {
    // fallback to local
  }

  const state = readLocalState();
  const meritAdd = payload.tier === 'jin' ? 88 : payload.tier === 'gao' ? 33 : 10;
  const record: WishRecord = {
    id: `local-w-${Date.now()}`,
    ...payload,
    createdAt: new Date().toISOString(),
  };
  state.totalIncense += 1;
  state.totalMerit += meritAdd;
  state.shrineCounts[payload.shrineId] = (state.shrineCounts[payload.shrineId] || 0) + 1;
  state.wishes = [record, ...state.wishes].slice(0, 60);
  writeLocalState(state);
  return { state, record, online: false };
}

export async function addGlobalMerit(delta = 1): Promise<number> {
  try {
    const res = await fetch(apiUrl('/api/merit'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta }),
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) {
      const data = (await res.json()) as { totalMerit: number };
      return data.totalMerit;
    }
  } catch {
    // fallback
  }
  const state = readLocalState();
  state.totalMerit += delta;
  writeLocalState(state);
  return state.totalMerit;
}

export async function submitVow(payload: {
  shrineName: string;
  paperCode: string;
  scorePath: string;
  message: string;
  authorTag: string;
}): Promise<{ state: TempleStats; record: VowRecord; online: boolean }> {
  try {
    const res = await fetch(apiUrl('/api/vows'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const data = (await res.json()) as { record: VowRecord; state: TempleStats };
      const enriched = enrichWithCommunitySeeds(data.state);
      writeLocalState(enriched);
      return { record: data.record, state: enriched, online: true };
    }
  } catch {
    // fallback
  }

  const state = readLocalState();
  const record: VowRecord = {
    id: `local-v-${Date.now()}`,
    ...payload,
    blessings: 1,
    createdAt: new Date().toISOString(),
  };
  state.vows = [record, ...state.vows].slice(0, 60);
  state.totalMerit += 66;
  writeLocalState(state);
  return { state, record, online: false };
}

export async function blessVow(id: string): Promise<TempleStats> {
  try {
    const res = await fetch(apiUrl('/api/vows/bless'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) {
      const data = (await res.json()) as { state: TempleStats };
      const enriched = enrichWithCommunitySeeds(data.state);
      writeLocalState(enriched);
      return enriched;
    }
  } catch {
    // fallback
  }
  const state = readLocalState();
  const target = state.vows.find((v) => v.id === id);
  if (target) {
    target.blessings += 1;
    state.totalMerit += 1;
    writeLocalState(state);
  }
  return state;
}
