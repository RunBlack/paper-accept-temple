import { SHRINES } from '../data/shrines';
import type { IncenseTierId, TempleStats, VowRecord, WishRecord } from '../types';

const STORAGE_KEY = 'cyber_temple_state_v2';
const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
const apiUrl = (p: string) => `${API_BASE}${p}`;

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
    wishes: [
      {
        id: 'local-w-1',
        shrineId: 'cvpr',
        shrineName: 'CVPR',
        tier: 'jin',
        paperCode: 'Paper #4821',
        wish: '求三位审稿人手下留情，保佑直通 Oral，消融实验全线 SOTA！',
        authorTag: '海淀炼丹师',
        createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
      },
      {
        id: 'local-w-2',
        shrineId: 'reviewer2',
        shrineName: '镇压 R2 专祠',
        tier: 'gao',
        paperCode: 'ICLR-Rebuttal',
        wish: '请镇压 Reviewer #2！莫要再让我补跑三个月的实验了！',
        authorTag: '匿名博士生',
        createdAt: new Date(Date.now() - 1000 * 60 * 11).toISOString(),
      },
      {
        id: 'local-w-3',
        shrineId: 'tpami',
        shrineName: 'TPAMI / 顶刊',
        tier: 'gao',
        paperCode: 'TPAMI-2026',
        wish: 'Under Review 已经四个月了，求 AE 速速发来小修录用通知！',
        authorTag: '熬夜改稿人',
        createdAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
      },
      {
        id: 'local-w-4',
        shrineId: 'gpu-furnace',
        shrineName: '炼丹护法殿',
        tier: 'qing',
        paperCode: 'Exp-v9-final',
        wish: '八卡 A100 保佑今晚别 OOM、别出 NaN，明早醒来涨 3 个点！',
        authorTag: '张江守卡员',
        createdAt: new Date(Date.now() - 1000 * 60 * 37).toISOString(),
      },
    ],
    vows: [
      {
        id: 'local-v-1',
        shrineName: 'ICLR',
        paperCode: 'Paper #2091',
        scorePath: '3 / 5 / 6 → 6 / 6 / 8 Accept',
        message: '真灵！！Rebuttal 前在这里烧了三柱高香，敲了 108 下木鱼，Reviewer #2 居然真的从 3 分提到 6 分！特来镀金身还愿，把好运传给楼下！',
        authorTag: '上岸的打工人',
        blessings: 328,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
      },
      {
        id: 'local-v-2',
        shrineName: 'CVPR',
        paperCode: 'FontGen-X',
        scorePath: 'WA / BA / SA → Highlight',
        message: '赶 DDL 那晚抽到第一签【直通 Oral】，今天放榜喜提 Highlight！感谢大殿护法，祝各位同门统统 Accept！',
        authorTag: '视觉小修士',
        blessings: 215,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
      },
      {
        id: 'local-v-3',
        shrineName: 'TPAMI / 顶刊',
        paperCode: 'IEEE-TPAMI',
        scorePath: 'Major → Minor → Accept',
        message: '历时 11 个月终于 Accept！每天写论文前敲几下电子木鱼稳住心态，真的有用。沾沾喜气！',
        authorTag: '顶刊圆梦人',
        blessings: 164,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 42).toISOString(),
      },
    ],
  };
}

function readLocalState(): TempleStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as TempleStats;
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
      const data = (await res.json()) as TempleStats;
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
      writeLocalState(data.state);
      return { ...data, online: true };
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
      writeLocalState(data.state);
      return { ...data, online: true };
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
      writeLocalState(data.state);
      return data.state;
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
