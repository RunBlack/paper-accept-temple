import { SEED_VOWS, SEED_WISHES } from '../data/seedCommunity';
import { SHRINES } from '../data/shrines';
import type { ApiDeployMode, IncenseTierId, TempleStats, VowRecord, WishRecord } from '../types';

const STORAGE_KEY = 'accept_temple:v3:state';
const TAB_MERIT_PREFIX = 'accept_temple:v3:merit_tab:';
const BLESSED_KEY = 'accept_temple:v3:blessed_vows';
const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) || '').replace(/\/$/, '');
export const apiUrl = (p: string) => `${API_BASE}${p}`;

const TAB_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

let modePromise: Promise<ApiDeployMode> | undefined;

/**
 * Explicitly detect deployment mode once per session:
 * - Pure GitHub Pages (`*.github.io`) without `VITE_API_BASE` resolves `'static'` immediately with ZERO network calls.
 * - Local dev / custom domain probes `GET /api/v1/health` once (1000ms timeout) and latches `'server'` or `'static'`.
 */
export function getApiMode(): Promise<ApiDeployMode> {
  return (modePromise ??= (async () => {
    if (import.meta.env.VITE_FORCE_STATIC === 'true') return 'static';
    if (
      typeof location !== 'undefined' &&
      location.hostname.endsWith('.github.io') &&
      !API_BASE &&
      import.meta.env.VITE_ENABLE_SERVER !== 'true'
    ) {
      return 'static';
    }
    try {
      const res = await fetch(apiUrl('/api/v1/health'), {
        credentials: 'include',
        signal: AbortSignal.timeout(1000),
      });
      if (!res.ok) return 'static';
      const data = (await res.json()) as { ok?: boolean };
      return data?.ok === true ? 'server' : 'static';
    } catch {
      return 'static';
    }
  })());
}

function seedWishes(): WishRecord[] {
  return SEED_WISHES.map(({ authorEn: _a, paperCodeEn: _p, wishEn: _w, ...rest }) => ({
    ...rest,
    isSeed: true,
  }));
}

function seedVows(): VowRecord[] {
  return SEED_VOWS.map(
    ({ authorEn: _a, paperCodeEn: _p, scorePathEn: _s, messageEn: _m, ...rest }) => ({
      ...rest,
      isSeed: true,
    }),
  );
}

const finite = (n: unknown, fallback = 0): number =>
  typeof n === 'number' && Number.isFinite(n) ? n : fallback;

function enrich(raw: Partial<TempleStats> & { countsAreIncrements?: boolean }): TempleStats {
  const wishes = seedWishes();
  const vows = seedVows();
  const wishIds = new Set(wishes.map((w) => w.id));
  const vowIds = new Set(vows.map((v) => v.id));

  const shrineCounts: Record<string, number> = {};
  for (const s of SHRINES) {
    const rawCount = finite(raw.shrineCounts?.[s.id]);
    shrineCounts[s.id] = raw.countsAreIncrements
      ? s.baseIncense + Math.max(0, rawCount)
      : Math.max(s.baseIncense, rawCount);
  }
  const sumCounts = Object.values(shrineCounts).reduce((a, b) => a + b, 0);

  const userWishes = (Array.isArray(raw.wishes) ? raw.wishes : []).filter(
    (w) => w && !w.isSeed && !wishIds.has(w.id) && !/^w-seed-/.test(w.id),
  );
  const userVows = (Array.isArray(raw.vows) ? raw.vows : []).filter(
    (v) => v && !v.isSeed && !vowIds.has(v.id) && !/^v-seed-/.test(v.id),
  );

  const mergedSeedVows = vows.map((sv) => {
    const prev = Array.isArray(raw.vows) ? raw.vows.find((old) => old?.id === sv.id) : undefined;
    return {
      ...sv,
      blessings: Math.max(sv.blessings, finite(prev?.blessings)),
    };
  });

  return {
    totalIncense: Math.max(finite(raw.totalIncense), sumCounts),
    totalMerit: finite(raw.totalMerit, 2894510),
    shrineCounts,
    wishes: [...userWishes, ...wishes].slice(0, 80),
    vows: [...userVows, ...mergedSeedVows].slice(0, 80),
  };
}

interface TabMeritSlot {
  delta: number;
  ts: number;
}

let memoryState: TempleStats | undefined;
let tabCommittedDelta = 0;
let pendingMerit = 0;
let displayedMerit: number | undefined;
let meritTimer: ReturnType<typeof setInterval> | undefined;
let flushing: Promise<void> | undefined;
let retryBatch: { batchId: string; delta: number } | undefined;

function parseTabSlot(raw: string | null): TabMeritSlot | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<TabMeritSlot>;
    if (typeof parsed.delta === 'number' && Number.isFinite(parsed.delta)) {
      return { delta: parsed.delta, ts: finite(parsed.ts, Date.now()) };
    }
  } catch {
    const legacyNum = Number(raw);
    if (Number.isFinite(legacyNum)) return { delta: legacyNum, ts: Date.now() };
  }
  return null;
}

/**
 * Sum per-tab merit slots (`1 key per tab`, never mutates base `STORAGE_KEY` totalMerit),
 * preventing both 12h wake-up double-counting and cross-tab read/modify/write races.
 */
function readAllTabMeritDelta(): number {
  let total = 0;
  const ownKey = `${TAB_MERIT_PREFIX}${TAB_ID}`;
  let sawOwnKey = false;

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(TAB_MERIT_PREFIX)) continue;
      if (k === ownKey) sawOwnKey = true;
      const slot = parseTabSlot(localStorage.getItem(k));
      if (slot) total += slot.delta;
    }
  } catch {
    // Storage restricted; fall back to in-memory tab delta
  }

  if (!sawOwnKey) {
    total += tabCommittedDelta;
  }
  return total;
}

function writeOwnTabDelta(addDelta: number): void {
  tabCommittedDelta += addDelta;
  const ownKey = `${TAB_MERIT_PREFIX}${TAB_ID}`;
  try {
    localStorage.setItem(ownKey, JSON.stringify({ delta: tabCommittedDelta, ts: Date.now() }));
  } catch {
    // In-memory fallback already updated
  }
}

function readBase(): TempleStats {
  if (memoryState) return memoryState;
  // Seamless migration chain: v3 namespaced -> legacy v3 -> legacy v2 (from pre-12/24 release!)
  for (const key of [STORAGE_KEY, 'cyber_temple_state_v3', 'cyber_temple_state_v2']) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const state = enrich(JSON.parse(raw) as Partial<TempleStats>);
        memoryState = state;
        if (key !== STORAGE_KEY) writeBase(state);
        return state;
      }
    } catch {
      // Try next fallback key
    }
  }
  const fresh = enrich({});
  memoryState = fresh;
  return fresh;
}

function writeBase(state: TempleStats): void {
  memoryState = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep memory state operable when quota/privacy blocks storage
  }
}

function readLocalState(): TempleStats {
  const base = readBase();
  return {
    ...base,
    totalMerit: base.totalMerit + readAllTabMeritDelta() + pendingMerit,
  };
}

async function serverTempleRequest<T>(subpath: string, body?: unknown): Promise<T> {
  const res = await fetch(apiUrl(`/api/v1/temple/${subpath}`), {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(3000),
    keepalive: body !== undefined,
  });
  if (!res.ok) {
    throw new Error(`Temple API ${subpath} failed: HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function fetchTempleState(): Promise<{ state: TempleStats; online: boolean }> {
  if ((await getApiMode()) === 'server') {
    try {
      const remote = await serverTempleRequest<TempleStats>('state');
      const state = enrich(remote);
      writeBase(state);
      return {
        state: { ...state, totalMerit: state.totalMerit + pendingMerit },
        online: true,
      };
    } catch {
      // Fall back to cached local snapshot without throwing during background refresh
    }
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
  if ((await getApiMode()) === 'server') {
    const data = await serverTempleRequest<{ state: TempleStats; record: WishRecord }>(
      'incense',
      payload,
    );
    const state = enrich(data.state);
    writeBase(state);
    return { state, record: data.record, online: true };
  }

  const base = readBase();
  const record: WishRecord = {
    id: `local-w-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...payload,
    createdAt: new Date().toISOString(),
  };
  base.shrineCounts[payload.shrineId] = (base.shrineCounts[payload.shrineId] || 0) + 1;
  base.totalIncense = Math.max(
    base.totalIncense + 1,
    Object.values(base.shrineCounts).reduce((a, b) => a + b, 0),
  );
  base.wishes = [record, ...base.wishes].slice(0, 80);
  writeOwnTabDelta(payload.tier === 'jin' ? 88 : payload.tier === 'gao' ? 33 : 10);
  writeBase(base);
  return { state: readLocalState(), record, online: false };
}

/**
 * Fixed-interval (3000ms) + `visibilitychange` batched merit accumulator.
 * Avoids trailing-debounce starvation under 350ms continuous Turbo Auto-Knock.
 */
export async function addGlobalMerit(delta = 1): Promise<number> {
  if (!Number.isFinite(delta) || delta <= 0) return displayedMerit ?? readLocalState().totalMerit;
  displayedMerit ??= readLocalState().totalMerit;
  pendingMerit += delta;
  displayedMerit += delta;

  if (!meritTimer && typeof window !== 'undefined') {
    meritTimer = setInterval(() => {
      void flushPendingMerit().catch(() => {
        /* keep retryBatch for next interval */
      });
    }, 3000);
  }
  return displayedMerit;
}

const MAX_SERVER_MERIT_BATCH = 200;

export function flushPendingMerit(): Promise<void> {
  if (flushing) return flushing;
  if (!retryBatch && pendingMerit <= 0) return Promise.resolve();

  flushing = (async () => {
    const mode = await getApiMode();
    while (retryBatch || pendingMerit > 0) {
      if (!retryBatch) {
        const chunk =
          mode === 'server' ? Math.min(MAX_SERVER_MERIT_BATCH, pendingMerit) : pendingMerit;
        const id =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `b-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        retryBatch = { batchId: id, delta: chunk };
        pendingMerit -= chunk;
      }
      const batch = retryBatch;
      if (mode === 'server') {
        const data = await serverTempleRequest<{ totalMerit: number }>('merit', batch);
        const base = readBase();
        base.totalMerit = data.totalMerit;
        writeBase(base);
        displayedMerit = data.totalMerit + pendingMerit;
      } else {
        writeOwnTabDelta(batch.delta);
        displayedMerit = readLocalState().totalMerit;
      }
      retryBatch = undefined;
    }
  })().finally(() => {
    flushing = undefined;
  });

  return flushing;
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void flushPendingMerit().catch(() => {
        /* retain batch for next resume */
      });
    }
  });
}

export async function submitVow(payload: {
  shrineId?: string;
  shrineName: string;
  paperCode: string;
  scorePath: string;
  message: string;
  authorTag: string;
}): Promise<{ state: TempleStats; record: VowRecord; online: boolean }> {
  if ((await getApiMode()) === 'server') {
    const data = await serverTempleRequest<{ state: TempleStats; record: VowRecord }>(
      'vows',
      payload,
    );
    const state = enrich(data.state);
    writeBase(state);
    return { state, record: data.record, online: true };
  }

  const base = readBase();
  const record: VowRecord = {
    id: `local-v-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...payload,
    blessings: 1,
    createdAt: new Date().toISOString(),
  };
  base.vows = [record, ...base.vows].slice(0, 80);
  writeOwnTabDelta(66);
  writeBase(base);
  return { state: readLocalState(), record, online: false };
}

export async function blessVow(id: string): Promise<TempleStats> {
  markVowBlessed(id);
  if ((await getApiMode()) === 'server') {
    const data = await serverTempleRequest<{ state: TempleStats }>(
      `vows/${encodeURIComponent(id)}/bless`,
      {},
    );
    const state = enrich(data.state);
    writeBase(state);
    return state;
  }

  const base = readBase();
  const target = base.vows.find((v) => v.id === id);
  if (target) {
    target.blessings += 1;
    writeOwnTabDelta(1);
    writeBase(base);
  }
  return readLocalState();
}

const blessedMemory: Record<string, boolean> = {};

export function getBlessedVowIds(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(BLESSED_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    return { ...blessedMemory, ...parsed };
  } catch {
    return { ...blessedMemory };
  }
}

export function markVowBlessed(id: string): void {
  blessedMemory[id] = true;
  try {
    const merged = { ...getBlessedVowIds(), [id]: true };
    localStorage.setItem(BLESSED_KEY, JSON.stringify(merged));
  } catch {
    // Keep memory state
  }
}
