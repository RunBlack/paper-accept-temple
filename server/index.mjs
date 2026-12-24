import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCcfddlHtml } from '../scripts/sync-ccfddl.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'temple-state.json');
const SNAPSHOT_FILE = path.join(__dirname, '..', 'public', 'ccfddl-snapshot.json');
const PORT = Number(process.env.PORT || 8787);

let ccfddlCache = { fetchedAt: 0, payload: null };

async function getLiveOrCachedCcfddl() {
  const TTL = 30 * 60 * 1000; // 30 minutes cache
  if (ccfddlCache.payload && Date.now() - ccfddlCache.fetchedAt < TTL) {
    return ccfddlCache.payload;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://ccfddl.top/', {
      signal: controller.signal,
      headers: { 'User-Agent': 'Accept-Temple-Server/1.0 (+https://ccfddl.top/)' },
    });
    clearTimeout(timer);
    if (res.ok) {
      const html = await res.text();
      const conferences = parseCcfddlHtml(html);
      if (conferences.length > 0) {
        const payload = {
          source: 'https://ccfddl.top/',
          upstreamRepo: 'https://github.com/ccfddl/ccf-deadlines',
          syncedAt: new Date().toISOString(),
          count: conferences.length,
          conferences,
        };
        ccfddlCache = { fetchedAt: Date.now(), payload };
        return payload;
      }
    }
  } catch {
    // Fallback to bundled snapshot on network timeout
  }
  if (fs.existsSync(SNAPSHOT_FILE)) {
    return JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8'));
  }
  return { source: 'https://ccfddl.top/', syncedAt: new Date().toISOString(), count: 0, conferences: [] };
}

const SEED_STATE = {
  totalIncense: 765420,
  totalMerit: 2894510,
  shrineCounts: {
    'special-grad': 38888,
    'special-nsfc': 39999,
    'conf-cvpr': 25642,
    'conf-neurips': 23409,
    'conf-icml': 18280,
    'conf-iclr': 20310,
    'conf-acl': 17890,
    'conf-apex': 33333,
    'jour-tpami': 23755,
    'jour-urge': 24180,
    'jour-cns': 33333,
  },
  wishes: [
    {
      id: 'w-seed-1',
      shrineId: 'conf-cvpr',
      shrineName: 'CVPR',
      tier: 'jin',
      paperCode: 'Paper #4821',
      wish: '求三位审稿人手下留情，保佑直通 Oral，消融实验全线 SOTA！',
      authorTag: '海淀炼丹师',
      createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    },
    {
      id: 'w-seed-2',
      shrineId: 'conf-iclr',
      shrineName: 'ICLR',
      tier: 'gao',
      paperCode: 'ICLR-Rebuttal',
      wish: '求镇压 Reviewer #2！Rebuttal 期间审稿人秒回并主动提分！',
      authorTag: '匿名博士生',
      createdAt: new Date(Date.now() - 1000 * 60 * 9).toISOString(),
    },
    {
      id: 'w-seed-3',
      shrineId: 'jour-tpami',
      shrineName: 'IEEE TPAMI',
      tier: 'gao',
      paperCode: 'TPAMI-2026-08',
      wish: 'Under Review 已经四个月了，求 AE 速速发来小修录用通知！',
      authorTag: '熬夜改稿人',
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    },
    {
      id: 'w-seed-4',
      shrineId: 'jour-urge',
      shrineName: '长明催审专殿',
      tier: 'qing',
      paperCode: 'Under-Review',
      wish: '求 With Editor 速速送审，早日 Required Reviews Completed！',
      authorTag: '张江守卡员',
      createdAt: new Date(Date.now() - 1000 * 60 * 26).toISOString(),
    },
    {
      id: 'w-seed-5',
      shrineId: 'conf-neurips',
      shrineName: 'NeurIPS',
      tier: 'jin',
      paperCode: 'NIPS-Theory',
      wish: '愿定理证明滴水不漏，审稿人赞不绝口，顺顺利利毕业！',
      authorTag: '紫金港书生',
      createdAt: new Date(Date.now() - 1000 * 60 * 41).toISOString(),
    },
  ],
  vows: [
    {
      id: 'v-seed-1',
      shrineName: 'ICLR',
      paperCode: 'Paper #2091',
      scorePath: '3 / 5 / 6 → 6 / 6 / 8 Accept',
      message: '真灵！！Rebuttal 前在这里烧了三柱高香，敲了 108 下木鱼，Reviewer #2 居然真的从 3 分提到 6 分！特来镀金身还愿，把好运传给楼下！',
      authorTag: '上岸的打工人',
      blessings: 328,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    },
    {
      id: 'v-seed-2',
      shrineName: 'CVPR',
      paperCode: 'FontGen-X',
      scorePath: 'WA / BA / SA → Highlight',
      message: '赶 DDL 那晚抽到第一签【直通 Oral】，今天放榜喜提 Highlight！感谢大殿护法，祝各位同门统统 Accept！',
      authorTag: '视觉小修士',
      blessings: 215,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 19).toISOString(),
    },
    {
      id: 'v-seed-3',
      shrineName: 'TPAMI / 顶刊',
      paperCode: 'IEEE-TPAMI',
      scorePath: 'Major → Minor → Accept',
      message: '历时 11 个月终于 Accept！每天写论文前敲几下电子木鱼稳住心态，真的有用。沾沾喜气！',
      authorTag: '顶刊圆梦人',
      blessings: 164,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    },
  ],
};

function loadState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('[TempleServer] Failed to read state file, using seed:', err.message);
  }
  return structuredClone(SEED_STATE);
}

let state = loadState();

let persistTimer = null;
function persistState() {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8');
    } catch (err) {
      console.warn('[TempleServer] Failed to persist state:', err.message);
    }
  }, 400);
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 64 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (!req.url) return sendJson(res, 400, { error: 'Missing URL' });

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  try {
    if (req.method === 'GET' && url.pathname === '/api/state') {
      return sendJson(res, 200, state);
    }

    if (req.method === 'POST' && url.pathname === '/api/incense') {
      const body = await readBody(req);
      const shrineId = String(body.shrineId || 'cvpr').slice(0, 40);
      const shrineName = String(body.shrineName || 'CVPR').slice(0, 40);
      const tier = ['qing', 'gao', 'jin'].includes(body.tier) ? body.tier : 'qing';
      const meritAdd = tier === 'jin' ? 88 : tier === 'gao' ? 33 : 10;
      const paperCode = String(body.paperCode || '匿名投稿').trim().slice(0, 32) || '匿名投稿';
      const wish = String(body.wish || '祈求顺遂录用！').trim().slice(0, 120) || '祈求顺遂录用！';
      const authorTag = String(body.authorTag || '匿名信众').trim().slice(0, 24) || '匿名信众';

      const record = {
        id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        shrineId,
        shrineName,
        tier,
        paperCode,
        wish,
        authorTag,
        createdAt: new Date().toISOString(),
      };

      state.totalIncense += 1;
      state.totalMerit += meritAdd;
      state.shrineCounts[shrineId] = (state.shrineCounts[shrineId] || 0) + 1;
      state.wishes = [record, ...state.wishes].slice(0, 60);
      persistState();
      return sendJson(res, 200, { record, state });
    }

    if (req.method === 'POST' && url.pathname === '/api/merit') {
      const body = await readBody(req);
      const delta = Math.max(1, Math.min(50, Number(body.delta || 1)));
      state.totalMerit += delta;
      persistState();
      return sendJson(res, 200, { totalMerit: state.totalMerit });
    }

    if (req.method === 'POST' && url.pathname === '/api/vows') {
      const body = await readBody(req);
      const record = {
        id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        shrineName: String(body.shrineName || '顶会').trim().slice(0, 32),
        paperCode: String(body.paperCode || '匿名论文').trim().slice(0, 32),
        scorePath: String(body.scorePath || 'Accept').trim().slice(0, 40),
        message: String(body.message || '特来还愿！').trim().slice(0, 180),
        authorTag: String(body.authorTag || '上岸信众').trim().slice(0, 24),
        blessings: 1,
        createdAt: new Date().toISOString(),
      };
      state.vows = [record, ...state.vows].slice(0, 60);
      state.totalMerit += 66;
      persistState();
      return sendJson(res, 200, { record, state });
    }

    if (req.method === 'POST' && url.pathname === '/api/vows/bless') {
      const body = await readBody(req);
      const id = String(body.id || '');
      const target = state.vows.find((v) => v.id === id);
      if (target) {
        target.blessings += 1;
        state.totalMerit += 1;
        persistState();
      }
      return sendJson(res, 200, { state });
    }

    if (req.method === 'GET' && url.pathname === '/api/ccfddl') {
      const ccfPayload = await getLiveOrCachedCcfddl();
      return sendJson(res, 200, ccfPayload);
    }

    return sendJson(res, 404, { error: 'Not Found' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Bad Request' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Accept 寺 API] 三十三重天香火后端已启动: http://127.0.0.1:${PORT}`);
});
