import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { parseCcfddlHtml } from '../scripts/sync-ccfddl.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'accept-temple.sqlite');
const SCHEMA_FILE = path.join(__dirname, '..', 'workers-api', 'schema.sql');
const SNAPSHOT_FILE = path.join(__dirname, '..', 'public', 'ccfddl-snapshot.json');

const PORT = Number(process.env.PORT || 8787);
const PUBLIC_WEB_ORIGIN = (process.env.PUBLIC_WEB_ORIGIN || 'http://localhost:1420').replace(/\/$/, '');
const ALLOWED_ORIGINS = new Set(
  (process.env.CORS_ORIGINS || `${PUBLIC_WEB_ORIGIN},http://localhost:1420,http://127.0.0.1:1420,tauri://localhost,http://tauri.localhost`)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
);

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || '';
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || '';
const GITHUB_CALLBACK_URL =
  process.env.GITHUB_CALLBACK_URL || `http://localhost:${PORT}/api/v1/auth/github/callback`;
const ADMIN_GITHUB_IDS = new Set(
  (process.env.ADMIN_GITHUB_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
);
// Secure default: dev login is OFF unless explicitly enabled via env or `--dev` flag
const ALLOW_DEV_LOGIN =
  process.env.ALLOW_DEV_LOGIN === 'true' || process.argv.includes('--dev');
const TRUST_PROXY = process.env.TRUST_PROXY === 'true';
const SESSION_COOKIE = 'accept_temple_sid';
const OAUTH_STATE_COOKIE = 'accept_temple_oauth_state';
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000;

const VALID_AVATARS = new Set([
  'scholar-gold',
  'alchemist-jade',
  'phd-crimson',
  'whale-azure',
  'lotus-amber',
  'bamboo-sage',
]);
const ANON_PREFIXES = [
  '匿名炼丹师',
  '隐名博士生',
  '蒙面审稿客',
  '云游青椒',
  '静心修士',
  '双盲护法人',
  '深夜守卡人',
  '凌霄问道者',
];
const ANON_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];

// ============================================================================
// Initialize Built-in SQLite Database (`node:sqlite`, Zero External Deps)
// ============================================================================

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
db.exec(fs.readFileSync(SCHEMA_FILE, 'utf8'));

// Initialize base merit counter if absent
const initMeritRow = db.prepare(`SELECT int_val FROM temple_meta WHERE key = 'total_merit'`).get();
if (!initMeritRow) {
  db.prepare(`INSERT INTO temple_meta (key, int_val) VALUES ('total_merit', 2894510)`).run();
}

// ============================================================================
// Security, Rate-Limiting & HTTP Helpers
// ============================================================================

const rateBuckets = new Map();
function checkRateLimit(bucketKey, maxCount, windowMs) {
  const now = Date.now();
  const entry = rateBuckets.get(bucketKey);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxCount) return false;
  entry.count += 1;
  return true;
}

function getClientIp(req) {
  if (TRUST_PROXY) {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) {
      return xff.split(',')[0].trim();
    }
  }
  return req.socket?.remoteAddress || '127.0.0.1';
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function sha256Base64Url(input) {
  return crypto.createHash('sha256').update(input).digest('base64url');
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

function resolveCorsHeaders(req) {
  const origin = req.headers.origin;
  const headers = {
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  return headers;
}

function verifyMutationOrigin(req, pathname) {
  const origin = req.headers.origin;
  if (origin) {
    return ALLOWED_ORIGINS.has(origin);
  }
  // Requests without Origin are ONLY permitted for non-cookie Bearer auth or PKCE loopback exchange
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return true;
  }
  if (pathname === '/api/v1/auth/loopback/exchange') {
    return true;
  }
  return false;
}

function sendJson(req, res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...resolveCorsHeaders(req),
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function sendError(req, res, status, code, message) {
  return sendJson(req, res, status, { error: { code, message } });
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

function encodeCursor(createdAt, id) {
  return Buffer.from(encodeURIComponent(`${createdAt}|${id}`), 'utf8').toString('base64');
}

function decodeCursor(cursor) {
  if (!cursor) return null;
  try {
    const decoded = decodeURIComponent(Buffer.from(cursor, 'base64').toString('utf8'));
    const idx = decoded.indexOf('|');
    if (idx <= 0) return null;
    return { createdAt: decoded.slice(0, idx), id: decoded.slice(idx + 1) };
  } catch {
    return null;
  }
}

// ============================================================================
// Session & Three-Layer Identity Helpers
// ============================================================================

function getUserProfileById(userId) {
  const row = db
    .prepare(
      `SELECT u.*, i.provider_login AS github_login
       FROM users u
       LEFT JOIN identities i ON i.user_id = u.id AND i.provider = 'github'
       WHERE u.id = ? AND u.status = 'active'`,
    )
    .get(userId);
  if (!row) return null;
  return {
    id: row.id,
    nickname: row.nickname,
    shortCode: row.short_code,
    avatarPreset: row.avatar_preset,
    researchArea: row.research_area,
    stageBadge: row.stage_badge,
    bio: row.bio,
    githubLogin: row.github_login || undefined,
    showGithubBadge: Boolean(row.show_github_badge),
    isAdmin: Boolean(row.is_admin) || undefined,
    createdAt: row.created_at,
  };
}

function getAuthenticatedUser(req) {
  let rawToken = null;
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req);
    rawToken = cookies[SESSION_COOKIE] || null;
  }
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const sess = db
    .prepare(`SELECT user_id, expires_at FROM sessions WHERE token_hash = ?`)
    .get(tokenHash);
  if (!sess || sess.expires_at < Date.now()) {
    if (sess) db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
    return null;
  }
  return getUserProfileById(sess.user_id);
}

function createSessionToken(userId) {
  const raw = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(raw);
  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`,
  ).run(tokenHash, userId, Date.now() + SESSION_TTL_MS, new Date().toISOString());
  return raw;
}

function buildSessionCookieHeader(rawToken, clear = false) {
  const isSecure = PUBLIC_WEB_ORIGIN.startsWith('https://');
  const maxAge = clear ? 0 : Math.floor(SESSION_TTL_MS / 1000);
  return `${SESSION_COOKIE}=${clear ? '' : encodeURIComponent(rawToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isSecure ? '; Secure' : ''}`;
}

function getOrAssignPostMask(postId, userId) {
  const existing = db
    .prepare(`SELECT alias_label FROM post_masks WHERE post_id = ? AND user_id = ?`)
    .get(postId, userId);
  if (existing) return existing.alias_label;

  const prefix = ANON_PREFIXES[crypto.randomInt(0, ANON_PREFIXES.length)];
  const stem = ANON_STEMS[crypto.randomInt(0, ANON_STEMS.length)];
  const num = crypto.randomInt(1, 10);
  const alias = `${prefix}·${stem}${num}`;
  db.prepare(`INSERT INTO post_masks (post_id, user_id, alias_label) VALUES (?, ?, ?)`).run(
    postId,
    userId,
    alias,
  );
  return alias;
}

function formatAuthorView(row, isAnon, postId) {
  if (isAnon) {
    const alias = row.mask_alias || getOrAssignPostMask(postId, row.author_id);
    return {
      isAnonymous: true,
      displayName: alias,
      avatarPreset: 'anon',
    };
  }
  return {
    isAnonymous: false,
    displayName: row.nickname,
    shortCode: row.short_code,
    avatarPreset: row.avatar_preset,
    researchArea: row.research_area,
    stageBadge: row.stage_badge,
    githubLogin: row.show_github_badge && row.github_login ? row.github_login : undefined,
  };
}

function buildOauthStateCookieHeader(state, clear = false) {
  const isSecure = PUBLIC_WEB_ORIGIN.startsWith('https://');
  const maxAge = clear ? 0 : 600;
  return `${OAUTH_STATE_COOKIE}=${clear ? '' : encodeURIComponent(state)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isSecure ? '; Secure' : ''}`;
}

function runInTransaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const res = fn();
    db.exec('COMMIT');
    return res;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    throw err;
  }
}
function inferCategoryKind(shrineId) {
  if (!shrineId) return 'general';
  if (shrineId === 'special-grad') return 'grad';
  if (shrineId === 'special-nsfc') return 'grant';
  return 'paper';
}

// ============================================================================
// CCFDDL Live/Snapshot Cache & Temple State Builder
// ============================================================================

let ccfddlCache = { fetchedAt: 0, payload: null };

async function getLiveOrCachedCcfddl() {
  const TTL = 30 * 60 * 1000;
  if (ccfddlCache.payload && Date.now() - ccfddlCache.fetchedAt < TTL) {
    return ccfddlCache.payload;
  }
  try {
    const res = await fetch('https://ccfddl.top/', {
      signal: AbortSignal.timeout(4500),
      headers: { 'User-Agent': 'Accept-Temple-Server/1.0 (+https://ccfddl.top/)' },
    });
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
    // Fallback to snapshot
  }
  if (fs.existsSync(SNAPSHOT_FILE)) {
    return JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8'));
  }
  return { source: 'https://ccfddl.top/', syncedAt: new Date().toISOString(), count: 0, conferences: [] };
}

function buildTempleState() {
  const meritRow = db.prepare(`SELECT int_val FROM temple_meta WHERE key = 'total_merit'`).get();
  const counters = db.prepare(`SELECT shrine_id, incense_count FROM temple_counters`).all();
  const shrineCounts = {};
  let totalIncense = 0;
  for (const c of counters) {
    shrineCounts[c.shrine_id] = c.incense_count;
    totalIncense += c.incense_count;
  }
  const wishes = db
    .prepare(`SELECT * FROM temple_wishes ORDER BY created_at DESC LIMIT 60`)
    .all()
    .map((w) => ({
      id: w.id,
      shrineId: w.shrine_id,
      shrineName: w.shrine_name,
      tier: w.tier,
      paperCode: w.paper_code,
      wish: w.wish,
      authorTag: w.author_tag,
      createdAt: w.created_at,
    }));
  const vows = db
    .prepare(`SELECT * FROM temple_vows ORDER BY created_at DESC LIMIT 60`)
    .all()
    .map((v) => ({
      id: v.id,
      shrineId: v.shrine_id || undefined,
      shrineName: v.shrine_name,
      paperCode: v.paper_code,
      scorePath: v.score_path,
      message: v.message,
      authorTag: v.author_tag,
      blessings: v.blessings,
      createdAt: v.created_at,
    }));

  return {
    totalIncense,
    totalMerit: meritRow ? meritRow.int_val : 2894510,
    shrineCounts,
    countsAreIncrements: true,
    wishes,
    vows,
  };
}

// ============================================================================
// HTTP Request Router (`/api/v1/*` + Legacy `/api/*` Compatibility)
// ============================================================================

const server = http.createServer(async (req, res) => {
  if (!req.url) return sendError(req, res, 400, 'BAD_URL', 'Missing URL');

  if (req.method === 'OPTIONS') {
    res.writeHead(204, resolveCorsHeaders(req));
    return res.end();
  }

  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const p = url.pathname;
  const ip = getClientIp(req);

  if (['POST', 'PATCH', 'DELETE'].includes(req.method || '') && !verifyMutationOrigin(req, p)) {
    return sendError(req, res, 403, 'FORBIDDEN_ORIGIN', 'Cross-origin or missing-origin mutation rejected');
  }

  try {
    // 1. Health & CCFDDL
    if (req.method === 'GET' && p === '/api/v1/health') {
      return sendJson(req, res, 200, { ok: true, service: 'accept-temple-api', version: '1.0.0' });
    }

    if (req.method === 'GET' && (p === '/api/v1/ccfddl' || p === '/api/ccfddl')) {
      return sendJson(req, res, 200, await getLiveOrCachedCcfddl());
    }

    // 2. Auth & Profile (`/api/v1/auth/*`, `/api/v1/me`)
    if (req.method === 'GET' && p === '/api/v1/auth/status') {
      const user = getAuthenticatedUser(req);
      return sendJson(req, res, 200, {
        mode: 'server',
        githubConfigured: Boolean(GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET),
        devLoginEnabled: ALLOW_DEV_LOGIN,
        user,
      });
    }

    if (req.method === 'GET' && p === '/api/v1/me') {
      return sendJson(req, res, 200, { user: getAuthenticatedUser(req) });
    }

    if (req.method === 'PATCH' && p === '/api/v1/me') {
      const user = getAuthenticatedUser(req);
      if (!user) return sendError(req, res, 401, 'UNAUTHORIZED', '请先登录');
      if (!checkRateLimit(`profile:${user.id}:${ip}`, 15, 60_000)) {
        return sendError(req, res, 429, 'RATE_LIMITED', '资料修改过于频繁，请稍后再试');
      }
      const body = await readBody(req);
      const nickname =
        body.nickname !== undefined
          ? String(body.nickname).trim().slice(0, 24) || user.nickname
          : user.nickname;
      const avatarPreset =
        body.avatarPreset && VALID_AVATARS.has(body.avatarPreset)
          ? body.avatarPreset
          : user.avatarPreset;
      const researchArea =
        body.researchArea !== undefined
          ? String(body.researchArea).trim().slice(0, 32)
          : user.researchArea;
      const stageBadge =
        body.stageBadge !== undefined
          ? String(body.stageBadge).trim().slice(0, 20)
          : user.stageBadge;
      const bio = body.bio !== undefined ? String(body.bio).trim().slice(0, 120) : user.bio;
      const showGithubBadge =
        body.showGithubBadge !== undefined
          ? body.showGithubBadge
            ? 1
            : 0
          : user.showGithubBadge
            ? 1
            : 0;

      db.prepare(
        `UPDATE users
         SET nickname = ?, avatar_preset = ?, research_area = ?, stage_badge = ?, bio = ?, show_github_badge = ?
         WHERE id = ?`,
      ).run(nickname, avatarPreset, researchArea, stageBadge, bio, showGithubBadge, user.id);

      return sendJson(req, res, 200, { user: getUserProfileById(user.id) });
    }

    if (req.method === 'POST' && p === '/api/v1/auth/dev-login') {
      if (!ALLOW_DEV_LOGIN) {
        return sendError(req, res, 403, 'DEV_LOGIN_DISABLED', '生产环境已关闭本地测试登录');
      }
      if (!checkRateLimit(`devlogin:${ip}`, 10, 60_000)) {
        return sendError(req, res, 429, 'RATE_LIMITED', '操作过快，请稍后再试');
      }
      const body = await readBody(req);
      const current = getAuthenticatedUser(req);
      if (current) return sendJson(req, res, 200, { user: current });

      const userId = `u-${crypto.randomUUID()}`;
      const nickname = String(body.nickname || '凌霄问道人').trim().slice(0, 24) || '凌霄问道人';
      const shortCode = String(crypto.randomInt(1000, 10000));
      const nowIso = new Date().toISOString();

      db.prepare(
        `INSERT INTO users (id, nickname, short_code, avatar_preset, research_area, stage_badge, bio, show_github_badge, created_at)
         VALUES (?, ?, ?, 'scholar-gold', '人工智能与交叉科学', '潜心科研人', '愿实验一次收敛，审稿全员慈悲！', 1, ?)`,
      ).run(userId, nickname, shortCode, nowIso);

      const rawSession = createSessionToken(userId);
      return sendJson(
        req,
        res,
        200,
        { user: getUserProfileById(userId) },
        { 'Set-Cookie': buildSessionCookieHeader(rawSession) },
      );
    }

    if (req.method === 'GET' && p === '/api/v1/auth/github') {
      if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
        return sendError(req, res, 501, 'OAUTH_NOT_CONFIGURED', '服务端尚未配置 GITHUB_CLIENT_ID');
      }
      const state = crypto.randomBytes(20).toString('base64url');
      const rawReturnTo = url.searchParams.get('returnTo') || '/';
      // Strict relative path allowlist preventing open-redirect vulnerabilities!
      const safeReturnTo = rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//') ? rawReturnTo : '/';
      const loopbackPortRaw = Number(url.searchParams.get('loopbackPort') || 0);
      const loopbackPort =
        Number.isInteger(loopbackPortRaw) && loopbackPortRaw >= 1024 && loopbackPortRaw <= 65535
          ? loopbackPortRaw
          : null;
      const codeChallenge = String(url.searchParams.get('codeChallenge') || '').slice(0, 128);
      const currentUser = getAuthenticatedUser(req);

      db.prepare(`DELETE FROM oauth_states WHERE expires_at < ?`).run(Date.now());
      db.prepare(
        `INSERT INTO oauth_states (state, code_challenge, return_to, loopback_port, link_user_id, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(
        state,
        codeChallenge,
        safeReturnTo,
        loopbackPort,
        currentUser?.id || null,
        Date.now() + 10 * 60 * 1000,
      );

      const ghUrl = new URL('https://github.com/login/oauth/authorize');
      ghUrl.searchParams.set('client_id', GITHUB_CLIENT_ID);
      ghUrl.searchParams.set('redirect_uri', GITHUB_CALLBACK_URL);
      ghUrl.searchParams.set('scope', 'read:user');
      ghUrl.searchParams.set('state', state);

      const redirectHeaders = { Location: ghUrl.toString() };
      if (!loopbackPort) {
        // Bind Web OAuth state to initiating browser via HttpOnly short-lived cookie (prevents Login CSRF)
        redirectHeaders['Set-Cookie'] = buildOauthStateCookieHeader(state, false);
      }
      res.writeHead(302, redirectHeaders);
      return res.end();
    }

    if (req.method === 'GET' && p === '/api/v1/auth/github/callback') {
      const code = url.searchParams.get('code') || '';
      const state = url.searchParams.get('state') || '';
      const stRow = db.prepare(`SELECT * FROM oauth_states WHERE state = ?`).get(state);
      db.prepare(`DELETE FROM oauth_states WHERE state = ?`).run(state);

      if (!code || !stRow || stRow.expires_at < Date.now()) {
        return sendError(req, res, 400, 'INVALID_OAUTH_STATE', 'OAuth 会话已过期，请重新发起登录');
      }

      if (!stRow.loopback_port) {
        const cookies = parseCookies(req);
        if (!cookies[OAUTH_STATE_COOKIE] || cookies[OAUTH_STATE_COOKIE] !== state) {
          return sendError(
            req,
            res,
            400,
            'OAUTH_BROWSER_MISMATCH',
            'OAuth 浏览器状态校验不匹配，请从原页面重新发起登录',
          );
        }
      }

      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'User-Agent': 'Accept-Temple-OAuth',
        },
        body: JSON.stringify({
          client_id: GITHUB_CLIENT_ID,
          client_secret: GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: GITHUB_CALLBACK_URL,
        }),
      });
      const tokenJson = await tokenRes.json();
      if (!tokenJson.access_token) {
        return sendError(req, res, 400, 'OAUTH_EXCHANGE_FAILED', 'GitHub 授权码换取失败');
      }

      const ghUserRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokenJson.access_token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'Accept-Temple-OAuth',
        },
      });
      if (!ghUserRes.ok) {
        return sendError(req, res, 502, 'GITHUB_API_ERROR', '无法读取 GitHub 用户数字标识');
      }
      const ghUser = await ghUserRes.json();
      const ghSubject = String(ghUser.id);
      const ghLogin = String(ghUser.login || '').slice(0, 39);
      const isAdmin = ADMIN_GITHUB_IDS.has(ghSubject) ? 1 : 0;

      let targetUserId;
      try {
        targetUserId = runInTransaction(() => {
          const existingIdentity = db
            .prepare(`SELECT user_id FROM identities WHERE provider = 'github' AND subject = ?`)
            .get(ghSubject);

          if (stRow.link_user_id) {
            if (existingIdentity && existingIdentity.user_id !== stRow.link_user_id) {
              const conflictErr = new Error('该 GitHub 账号已绑定另一站内账号，拒绝自动合并');
              conflictErr.code = 'ACCOUNT_CONFLICT';
              throw conflictErr;
            }
            const alreadyHasGithub = db
              .prepare(`SELECT subject FROM identities WHERE user_id = ? AND provider = 'github'`)
              .get(stRow.link_user_id);
            if (alreadyHasGithub && alreadyHasGithub.subject !== ghSubject) {
              const conflictErr = new Error('当前账号已关联另一个 GitHub 账号');
              conflictErr.code = 'IDENTITY_ALREADY_BOUND';
              throw conflictErr;
            }
            if (!existingIdentity) {
              db.prepare(
                `INSERT INTO identities (id, user_id, provider, subject, provider_login, created_at)
                 VALUES (?, ?, 'github', ?, ?, ?)`,
              ).run(
                `id-${crypto.randomUUID()}`,
                stRow.link_user_id,
                ghSubject,
                ghLogin,
                new Date().toISOString(),
              );
            } else {
              db.prepare(
                `UPDATE identities SET provider_login = ? WHERE provider = 'github' AND subject = ?`,
              ).run(ghLogin, ghSubject);
            }
            if (isAdmin) {
              db.prepare(`UPDATE users SET is_admin = 1 WHERE id = ?`).run(stRow.link_user_id);
            }
            return stRow.link_user_id;
          }

          if (existingIdentity) {
            db.prepare(
              `UPDATE identities SET provider_login = ? WHERE provider = 'github' AND subject = ?`,
            ).run(ghLogin, ghSubject);
            if (isAdmin) {
              db.prepare(`UPDATE users SET is_admin = 1 WHERE id = ?`).run(existingIdentity.user_id);
            }
            return existingIdentity.user_id;
          }

          const newUserId = `u-${crypto.randomUUID()}`;
          const nowIso = new Date().toISOString();
          const shortCode = String(crypto.randomInt(1000, 10000));
          const nick = String(ghUser.name || ghLogin || '凌霄学者').trim().slice(0, 24);
          db.prepare(
            `INSERT INTO users (id, nickname, short_code, avatar_preset, research_area, stage_badge, bio, show_github_badge, is_admin, created_at)
             VALUES (?, ?, ?, 'scholar-gold', '', '科研同道', ?, 1, ?, ?)`,
          ).run(newUserId, nick, shortCode, String(ghUser.bio || '').slice(0, 120), isAdmin, nowIso);
          db.prepare(
            `INSERT INTO identities (id, user_id, provider, subject, provider_login, created_at)
             VALUES (?, ?, 'github', ?, ?, ?)`,
          ).run(`id-${crypto.randomUUID()}`, newUserId, ghSubject, ghLogin, nowIso);
          return newUserId;
        });
      } catch (txErr) {
        if (txErr.code === 'ACCOUNT_CONFLICT' || txErr.code === 'IDENTITY_ALREADY_BOUND') {
          return sendError(req, res, 409, txErr.code, txErr.message);
        }
        throw txErr;
      }

      if (stRow.loopback_port && stRow.code_challenge) {
        const ticket = crypto.randomBytes(24).toString('base64url');
        db.prepare(
          `INSERT INTO loopback_tickets (ticket, user_id, code_challenge, expires_at) VALUES (?, ?, ?, ?)`,
        ).run(ticket, targetUserId, stRow.code_challenge, Date.now() + 90 * 1000);
        res.writeHead(302, {
          Location: `http://127.0.0.1:${stRow.loopback_port}/callback?ticket=${encodeURIComponent(ticket)}`,
        });
        return res.end();
      }

      const rawSession = createSessionToken(targetUserId);
      res.writeHead(302, {
        'Set-Cookie': [
          buildSessionCookieHeader(rawSession),
          buildOauthStateCookieHeader('', true),
        ],
        Location: `${PUBLIC_WEB_ORIGIN}${stRow.return_to}`,
      });
      return res.end();
    }

    if (req.method === 'POST' && p === '/api/v1/auth/loopback/exchange') {
      const body = await readBody(req);
      const ticket = String(body.ticket || '');
      const codeVerifier = String(body.codeVerifier || '');
      const row = db.prepare(`SELECT * FROM loopback_tickets WHERE ticket = ?`).get(ticket);
      db.prepare(`DELETE FROM loopback_tickets WHERE ticket = ?`).run(ticket);

      if (!row || row.expires_at < Date.now()) {
        return sendError(req, res, 400, 'INVALID_TICKET', '一次性登录票据无效或已过期');
      }
      if (sha256Base64Url(codeVerifier) !== row.code_challenge) {
        return sendError(req, res, 400, 'PKCE_MISMATCH', 'PKCE 校验失败');
      }
      const rawSession = createSessionToken(row.user_id);
      return sendJson(req, res, 200, {
        user: getUserProfileById(row.user_id),
        accessToken: rawSession,
      });
    }

    if (req.method === 'POST' && p === '/api/v1/auth/logout') {
      const authHeader = req.headers.authorization;
      if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
        const rawBearer = authHeader.slice(7).trim();
        if (rawBearer) {
          db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(rawBearer));
        }
      }
      const cookies = parseCookies(req);
      if (cookies[SESSION_COOKIE]) {
        db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(cookies[SESSION_COOKIE]));
      }
      return sendJson(
        req,
        res,
        200,
        { ok: true },
        { 'Set-Cookie': buildSessionCookieHeader('', true) },
      );
    }

    // 3. Forum Posts & Two-Level Replies (`/api/v1/posts*`)
    if (req.method === 'GET' && p === '/api/v1/posts') {
      const limit = Math.max(1, Math.min(30, Number(url.searchParams.get('limit') || 15)));
      const shrineId = url.searchParams.get('shrineId') || '';
      const tag = (url.searchParams.get('tag') || '').trim().toLowerCase();
      const search = (url.searchParams.get('search') || '').trim().toLowerCase();
      const cursor = decodeCursor(url.searchParams.get('cursor'));

      const clauses = [`p.status = 'active'`];
      const params = [];

      if (shrineId) {
        clauses.push(`p.shrine_id = ?`);
        params.push(shrineId);
      }
      if (search) {
        clauses.push(`(LOWER(p.title) LIKE ? OR LOWER(p.body) LIKE ? OR LOWER(p.tags_json) LIKE ?)`);
        const pat = `%${search}%`;
        params.push(pat, pat, pat);
      }
      if (tag) {
        clauses.push(`LOWER(p.tags_json) LIKE ?`);
        params.push(`%"${tag.replace(/"/g, '')}"%`);
      }
      if (cursor) {
        clauses.push(`(p.created_at < ? OR (p.created_at = ? AND p.id < ?))`);
        params.push(cursor.createdAt, cursor.createdAt, cursor.id);
      }

      params.push(limit + 1);
      const rows = db
        .prepare(
          `SELECT p.*, u.nickname, u.short_code, u.avatar_preset, u.research_area, u.stage_badge, u.show_github_badge,
                  i.provider_login AS github_login, m.alias_label AS mask_alias
           FROM posts p
           JOIN users u ON u.id = p.author_id
           LEFT JOIN identities i ON i.user_id = u.id AND i.provider = 'github'
           LEFT JOIN post_masks m ON m.post_id = p.id AND m.user_id = p.author_id
           WHERE ${clauses.join(' AND ')}
           ORDER BY p.created_at DESC, p.id DESC
           LIMIT ?`,
        )
        .all(...params);

      const hasMore = rows.length > limit;
      const slice = hasMore ? rows.slice(0, limit) : rows;
      const items = slice.map((row) => ({
        id: row.id,
        title: row.title,
        body: row.body,
        author: formatAuthorView(row, Boolean(row.is_anonymous), row.id),
        tags: JSON.parse(row.tags_json || '[]'),
        createdAt: row.created_at,
        replyCount: row.reply_count,
        shrineId: row.shrine_id || undefined,
        categoryKind: row.category_kind,
        attachment: row.attachment_json ? JSON.parse(row.attachment_json) : undefined,
      }));
      const last = items[items.length - 1];

      return sendJson(req, res, 200, {
        items,
        nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null,
        mode: 'server',
      });
    }

    if (req.method === 'POST' && p === '/api/v1/posts') {
      const user = getAuthenticatedUser(req);
      if (!user) return sendError(req, res, 401, 'UNAUTHORIZED', '请先登录或创建身份后再发帖');
      if (!checkRateLimit(`post:${user.id}`, 6, 60_000) || !checkRateLimit(`post_ip:${ip}`, 20, 60_000)) {
        return sendError(req, res, 429, 'RATE_LIMITED', '发帖频率过快，请稍作歇息');
      }

      const body = await readBody(req);
      const title = String(body.title || '').trim();
      const content = String(body.body || '').trim();
      if (title.length < 2 || title.length > 100) {
        return sendError(req, res, 400, 'VALIDATION_ERROR', '标题长度需在 2~100 字之间');
      }
      if (content.length < 2 || content.length > 2000) {
        return sendError(req, res, 400, 'VALIDATION_ERROR', '正文长度需在 2~2000 字之间');
      }

      // Duplicate anti-spam check
      const dup = db
        .prepare(`SELECT id FROM posts WHERE author_id = ? AND title = ? AND created_at > ?`)
        .get(user.id, title, new Date(Date.now() - 10 * 60_000).toISOString());
      if (dup) {
        return sendError(req, res, 409, 'DUPLICATE_POST', '请勿在短时间内重复发布相同帖子');
      }

      const postId = `p-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const shrineId = body.shrineId ? String(body.shrineId).slice(0, 40) : null;
      const categoryKind = inferCategoryKind(shrineId);
      const tags = Array.from(
        new Set(
          (Array.isArray(body.tags) ? body.tags : [])
            .map((t) => String(t).replace(/^#/, '').trim().slice(0, 20))
            .filter(Boolean),
        ),
      ).slice(0, 5);

      let attachmentJson = null;
      if (body.attachment && ['fortune', 'vow'].includes(body.attachment.type)) {
        attachmentJson = JSON.stringify({
          type: body.attachment.type,
          shrineId: String(body.attachment.shrineId || '').slice(0, 40),
          shrineName: String(body.attachment.shrineName || '').slice(0, 40),
          title: String(body.attachment.title || '').slice(0, 120),
          subtitle: String(body.attachment.subtitle || '').slice(0, 120),
          badge: String(body.attachment.badge || '').slice(0, 32),
          body: String(body.attachment.body || '').slice(0, 300),
        });
      }

      const isAnon = body.isAnonymous ? 1 : 0;
      const nowIso = new Date().toISOString();

      db.prepare(
        `INSERT INTO posts (id, author_id, shrine_id, category_kind, title, body, tags_json, attachment_json, is_anonymous, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        postId,
        user.id,
        shrineId,
        categoryKind,
        title,
        content,
        JSON.stringify(tags),
        attachmentJson,
        isAnon,
        nowIso,
      );

      let authorView;
      if (isAnon) {
        const alias = getOrAssignPostMask(postId, user.id);
        authorView = { isAnonymous: true, displayName: alias, avatarPreset: 'anon' };
      } else {
        authorView = {
          isAnonymous: false,
          displayName: user.nickname,
          shortCode: user.shortCode,
          avatarPreset: user.avatarPreset,
          researchArea: user.researchArea,
          stageBadge: user.stageBadge,
          githubLogin: user.showGithubBadge ? user.githubLogin : undefined,
        };
      }

      return sendJson(req, res, 201, {
        post: {
          id: postId,
          title,
          body: content,
          author: authorView,
          tags,
          createdAt: nowIso,
          replyCount: 0,
          shrineId: shrineId || undefined,
          categoryKind,
          attachment: attachmentJson ? JSON.parse(attachmentJson) : undefined,
        },
      });
    }

    const postMatch = /^\/api\/v1\/posts\/([^/]+)$/.exec(p);
    if (req.method === 'GET' && postMatch) {
      const postId = decodeURIComponent(postMatch[1]);
      const row = db
        .prepare(
          `SELECT p.*, u.nickname, u.short_code, u.avatar_preset, u.research_area, u.stage_badge, u.show_github_badge,
                  i.provider_login AS github_login, m.alias_label AS mask_alias
           FROM posts p
           JOIN users u ON u.id = p.author_id
           LEFT JOIN identities i ON i.user_id = u.id AND i.provider = 'github'
           LEFT JOIN post_masks m ON m.post_id = p.id AND m.user_id = p.author_id
           WHERE p.id = ? AND p.status = 'active'`,
        )
        .get(postId);
      if (!row) return sendError(req, res, 404, 'NOT_FOUND', '帖子不存在或已被移除');

      return sendJson(req, res, 200, {
        post: {
          id: row.id,
          title: row.title,
          body: row.body,
          author: formatAuthorView(row, Boolean(row.is_anonymous), row.id),
          tags: JSON.parse(row.tags_json || '[]'),
          createdAt: row.created_at,
          replyCount: row.reply_count,
          shrineId: row.shrine_id || undefined,
          categoryKind: row.category_kind,
          attachment: row.attachment_json ? JSON.parse(row.attachment_json) : undefined,
        },
      });
    }

    const repliesMatch = /^\/api\/v1\/posts\/([^/]+)\/replies$/.exec(p);
    if (repliesMatch) {
      const postId = decodeURIComponent(repliesMatch[1]);

      if (req.method === 'GET') {
        const limit = Math.max(1, Math.min(60, Number(url.searchParams.get('limit') || 40)));
        const cursor = decodeCursor(url.searchParams.get('cursor'));
        const clauses = [`r.post_id = ?`, `r.status = 'active'`];
        const params = [postId];
        if (cursor) {
          clauses.push(`(r.created_at > ? OR (r.created_at = ? AND r.id > ?))`);
          params.push(cursor.createdAt, cursor.createdAt, cursor.id);
        }
        params.push(limit + 1);

        const rows = db
          .prepare(
            `SELECT r.*, u.nickname, u.short_code, u.avatar_preset, u.research_area, u.stage_badge, u.show_github_badge,
                    i.provider_login AS github_login, m.alias_label AS mask_alias
             FROM replies r
             JOIN users u ON u.id = r.author_id
             LEFT JOIN identities i ON i.user_id = u.id AND i.provider = 'github'
             LEFT JOIN post_masks m ON m.post_id = r.post_id AND m.user_id = r.author_id
             WHERE ${clauses.join(' AND ')}
             ORDER BY r.created_at ASC, r.id ASC
             LIMIT ?`,
          )
          .all(...params);

        const hasMore = rows.length > limit;
        const slice = hasMore ? rows.slice(0, limit) : rows;
        const items = slice.map((row) => ({
          id: row.id,
          postId: row.post_id,
          body: row.body,
          author: formatAuthorView(row, Boolean(row.is_anonymous), row.post_id),
          createdAt: row.created_at,
          rootReplyId: row.root_reply_id || null,
          replyToId: row.reply_to_id || null,
          replyToName: row.reply_to_name || undefined,
        }));
        const last = items[items.length - 1];

        return sendJson(req, res, 200, {
          items,
          nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null,
        });
      }

      if (req.method === 'POST') {
        const user = getAuthenticatedUser(req);
        if (!user) return sendError(req, res, 401, 'UNAUTHORIZED', '请先登录后再参与回帖');
        if (!checkRateLimit(`reply:${user.id}`, 12, 60_000) || !checkRateLimit(`reply_ip:${ip}`, 40, 60_000)) {
          return sendError(req, res, 429, 'RATE_LIMITED', '回帖过于频繁，请稍后再试');
        }

        const postRow = db
          .prepare(`SELECT id FROM posts WHERE id = ? AND status = 'active'`)
          .get(postId);
        if (!postRow) return sendError(req, res, 404, 'NOT_FOUND', '原帖不存在或已关闭');

        const body = await readBody(req);
        const content = String(body.body || '').trim();
        if (content.length < 1 || content.length > 1000) {
          return sendError(req, res, 400, 'VALIDATION_ERROR', '回复内容需在 1~1000 字之间');
        }

        let rootReplyId = null;
        let replyToId = null;
        let replyToName = null;

        if (body.replyToId || body.rootReplyId) {
          const targetId = String(body.replyToId || body.rootReplyId);
          const target = db
            .prepare(
              `SELECT r.*, u.nickname, m.alias_label
               FROM replies r
               JOIN users u ON u.id = r.author_id
               LEFT JOIN post_masks m ON m.post_id = r.post_id AND m.user_id = r.author_id
               WHERE r.id = ? AND r.post_id = ? AND r.status = 'active'`,
            )
            .get(targetId, postId);
          if (!target) {
            return sendError(req, res, 400, 'INVALID_PARENT', '被回复的楼层不存在');
          }
          // Enforce strictly 2 levels
          rootReplyId = target.root_reply_id || target.id;
          replyToId = target.id;
          replyToName = target.is_anonymous ? target.alias_label || '匿名修士' : target.nickname;
        }

        const replyId = `r-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        const isAnon = body.isAnonymous ? 1 : 0;
        const nowIso = new Date().toISOString();

        let authorView;
        if (isAnon) {
          const alias = getOrAssignPostMask(postId, user.id);
          authorView = { isAnonymous: true, displayName: alias, avatarPreset: 'anon' };
        } else {
          authorView = {
            isAnonymous: false,
            displayName: user.nickname,
            shortCode: user.shortCode,
            avatarPreset: user.avatarPreset,
            researchArea: user.researchArea,
            stageBadge: user.stageBadge,
            githubLogin: user.showGithubBadge ? user.githubLogin : undefined,
          };
        }

        db.prepare(
          `INSERT INTO replies (id, post_id, author_id, root_reply_id, reply_to_id, reply_to_name, body, is_anonymous, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(replyId, postId, user.id, rootReplyId, replyToId, replyToName, content, isAnon, nowIso);
        db.prepare(`UPDATE posts SET reply_count = reply_count + 1 WHERE id = ?`).run(postId);

        return sendJson(req, res, 201, {
          reply: {
            id: replyId,
            postId,
            body: content,
            author: authorView,
            createdAt: nowIso,
            rootReplyId,
            replyToId,
            replyToName: replyToName || undefined,
          },
        });
      }
    }

    // 4. Moderation Reports (`/api/v1/reports`)
    if (req.method === 'POST' && p === '/api/v1/reports') {
      if (!checkRateLimit(`report_ip:${ip}`, 10, 60_000)) {
        return sendError(req, res, 429, 'RATE_LIMITED', '举报提交过快，请稍后再试');
      }
      const user = getAuthenticatedUser(req);
      const body = await readBody(req);
      const targetType = body.targetType === 'reply' ? 'reply' : 'post';
      const targetId = String(body.targetId || '').slice(0, 64);
      const reason = String(body.reason || '').trim().slice(0, 300);
      if (!targetId || reason.length < 2) {
        return sendError(req, res, 400, 'VALIDATION_ERROR', '请填写有效举报原因');
      }

      const reportId = `rep-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      db.prepare(
        `INSERT INTO reports (id, reporter_id, reporter_ip, target_type, target_id, reason, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(reportId, user?.id || null, ip, targetType, targetId, reason, new Date().toISOString());

      // Temporary pending_review fold when >= 3 distinct authenticated users report (never auto-bans user!)
      const distinctReporters = db
        .prepare(
          `SELECT COUNT(DISTINCT reporter_id) AS cnt FROM reports
           WHERE target_type = ? AND target_id = ? AND reporter_id IS NOT NULL`,
        )
        .get(targetType, targetId);
      if (distinctReporters && distinctReporters.cnt >= 3) {
        const table = targetType === 'post' ? 'posts' : 'replies';
        db.prepare(`UPDATE ${table} SET status = 'pending_review' WHERE id = ?`).run(targetId);
      }

      return sendJson(req, res, 201, { id: reportId });
    }

    // 5. Unified Temple Endpoints (`/api/v1/temple/*` + Legacy `/api/*`)
    if (req.method === 'GET' && (p === '/api/v1/temple/state' || p === '/api/state')) {
      return sendJson(req, res, 200, buildTempleState());
    }

    if (req.method === 'POST' && (p === '/api/v1/temple/incense' || p === '/api/incense')) {
      if (!checkRateLimit(`incense:${ip}`, 25, 60_000)) {
        return sendError(req, res, 429, 'RATE_LIMITED', '上香过于频繁，请稍候');
      }
      const body = await readBody(req);
      const shrineId = String(body.shrineId || 'conf-cvpr').slice(0, 40);
      const shrineName = String(body.shrineName || 'CVPR').slice(0, 40);
      const tier = ['qing', 'gao', 'jin'].includes(body.tier) ? body.tier : 'qing';
      const meritAdd = tier === 'jin' ? 88 : tier === 'gao' ? 33 : 10;
      const paperCode = String(body.paperCode || '匿名投稿').trim().slice(0, 32) || '匿名投稿';
      const wish = String(body.wish || '祈求顺遂录用！').trim().slice(0, 160) || '祈求顺遂录用！';
      const authorTag = String(body.authorTag || '匿名信众').trim().slice(0, 24) || '匿名信众';
      const id = `w-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const createdAt = new Date().toISOString();

      db.prepare(
        `INSERT INTO temple_wishes (id, shrine_id, shrine_name, tier, paper_code, wish, author_tag, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, shrineId, shrineName, tier, paperCode, wish, authorTag, createdAt);
      db.prepare(
        `INSERT INTO temple_counters (shrine_id, incense_count) VALUES (?, 1)
         ON CONFLICT(shrine_id) DO UPDATE SET incense_count = incense_count + 1`,
      ).run(shrineId);
      db.prepare(`UPDATE temple_meta SET int_val = int_val + ? WHERE key = 'total_merit'`).run(
        meritAdd,
      );

      const record = { id, shrineId, shrineName, tier, paperCode, wish, authorTag, createdAt };
      return sendJson(req, res, 200, { record, state: buildTempleState() });
    }

    if (req.method === 'POST' && (p === '/api/v1/temple/merit' || p === '/api/merit')) {
      if (!checkRateLimit(`merit:${ip}`, 45, 60_000)) {
        return sendError(req, res, 429, 'RATE_LIMITED', '功德上报过于频繁');
      }
      const body = await readBody(req);
      const batchId = body.batchId ? String(body.batchId).slice(0, 64) : `legacy-${crypto.randomUUID()}`;
      const delta = Math.max(1, Math.min(200, Math.floor(Number(body.delta || 1))));

      const meritVal = runInTransaction(() => {
        const seen = db.prepare(`SELECT batch_id FROM merit_batches WHERE batch_id = ?`).get(batchId);
        if (!seen) {
          db.prepare(`INSERT INTO merit_batches (batch_id, delta, created_at) VALUES (?, ?, ?)`).run(
            batchId,
            delta,
            new Date().toISOString(),
          );
          db.prepare(`UPDATE temple_meta SET int_val = int_val + ? WHERE key = 'total_merit'`).run(
            delta,
          );
        }
        return db.prepare(`SELECT int_val FROM temple_meta WHERE key = 'total_merit'`).get().int_val;
      });
      return sendJson(req, res, 200, { totalMerit: meritVal });
    }

    if (req.method === 'POST' && (p === '/api/v1/temple/vows' || p === '/api/vows')) {
      if (!checkRateLimit(`vow:${ip}`, 10, 60_000)) {
        return sendError(req, res, 429, 'RATE_LIMITED', '还愿提交过快，请稍后再试');
      }
      const body = await readBody(req);
      const id = `v-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const shrineId = body.shrineId ? String(body.shrineId).slice(0, 40) : null;
      const shrineName = String(body.shrineName || '顶会').trim().slice(0, 32);
      const paperCode = String(body.paperCode || '匿名论文').trim().slice(0, 32);
      const scorePath = String(body.scorePath || 'Accept').trim().slice(0, 40);
      const message = String(body.message || '特来还愿！').trim().slice(0, 180);
      const authorTag = String(body.authorTag || '上岸信众').trim().slice(0, 24);
      const createdAt = new Date().toISOString();

      db.prepare(
        `INSERT INTO temple_vows (id, shrine_id, shrine_name, paper_code, score_path, message, author_tag, blessings, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      ).run(id, shrineId, shrineName, paperCode, scorePath, message, authorTag, createdAt);
      db.prepare(`UPDATE temple_meta SET int_val = int_val + 66 WHERE key = 'total_merit'`).run();

      const record = {
        id,
        shrineId: shrineId || undefined,
        shrineName,
        paperCode,
        scorePath,
        message,
        authorTag,
        blessings: 1,
        createdAt,
      };
      return sendJson(req, res, 200, { record, state: buildTempleState() });
    }

    const blessV1Match = /^\/api\/v1\/temple\/vows\/([^/]+)\/bless$/.exec(p);
    if (req.method === 'POST' && (blessV1Match || p === '/api/vows/bless')) {
      if (!checkRateLimit(`bless:${ip}`, 30, 60_000)) {
        return sendError(req, res, 429, 'RATE_LIMITED', '沾喜气点击过快');
      }
      const body = blessV1Match ? {} : await readBody(req);
      const targetId = blessV1Match ? decodeURIComponent(blessV1Match[1]) : String(body.id || '');
      if (targetId) {
        const resUpdate = db
          .prepare(`UPDATE temple_vows SET blessings = blessings + 1 WHERE id = ?`)
          .run(targetId);
        if (resUpdate.changes > 0) {
          db.prepare(`UPDATE temple_meta SET int_val = int_val + 1 WHERE key = 'total_merit'`).run();
        }
      }
      return sendJson(req, res, 200, { state: buildTempleState() });
    }

    return sendError(req, res, 404, 'NOT_FOUND', 'Endpoint not found');
  } catch (err) {
    return sendError(req, res, 400, 'BAD_REQUEST', err.message || 'Bad Request');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Accept 寺 API v1] SQLite 统一香火与论道广场后端已启动: http://127.0.0.1:${PORT}`);
});
