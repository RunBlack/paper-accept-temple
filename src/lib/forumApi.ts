import { apiUrl, getApiMode } from './api';
import type {
  CreatePostInput,
  CreateReplyInput,
  ForumAuthStatus,
  ForumAuthorView,
  ForumCategoryKind,
  ForumFeedPage,
  ForumFeedQuery,
  ForumPageQuery,
  ForumPost,
  ForumReply,
  ForumReplyPage,
  ProfilePatch,
  ReportInput,
  UserProfile,
} from '../types';

export class ForumApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(message: string, code = 'FORUM_ERROR', status = 400) {
    super(message);
    this.name = 'ForumApiError';
    this.code = code;
    this.status = status;
  }
}

export interface AvatarPresetSpec {
  id: string;
  emoji: string;
  labelZh: string;
  labelEn: string;
  bgClass: string;
}

export const AVATAR_PRESETS: AvatarPresetSpec[] = [
  {
    id: 'scholar-gold',
    emoji: '🎓',
    labelZh: '金榜学士',
    labelEn: 'Golden Scholar',
    bgClass: 'from-[#b88418] to-[#6e4508]',
  },
  {
    id: 'alchemist-jade',
    emoji: '⚗️',
    labelZh: '玉鼎炼丹师',
    labelEn: 'Jade Alchemist',
    bgClass: 'from-[#1b6e56] to-[#0f3d2e]',
  },
  {
    id: 'phd-crimson',
    emoji: '📜',
    labelZh: '朱衣博士',
    labelEn: 'Crimson PhD',
    bgClass: 'from-[#b52d22] to-[#68140d]',
  },
  {
    id: 'whale-azure',
    emoji: '🐋',
    labelZh: '灵鲸修士',
    labelEn: 'Cyber Whale',
    bgClass: 'from-[#225a8f] to-[#112d4d]',
  },
  {
    id: 'lotus-amber',
    emoji: '🪷',
    labelZh: '金莲居士',
    labelEn: 'Lotus Fellow',
    bgClass: 'from-[#9e5316] to-[#542807]',
  },
  {
    id: 'bamboo-sage',
    emoji: '🎋',
    labelZh: '竹林隐士',
    labelEn: 'Bamboo Sage',
    bgClass: 'from-[#3a6b2c] to-[#1d3815]',
  },
];

const SANDBOX_USER_KEY = 'accept_temple:v3:sandbox:user';
const SANDBOX_POSTS_KEY = 'accept_temple:v3:sandbox:posts';
const SANDBOX_REPLIES_KEY = 'accept_temple:v3:sandbox:replies';
const SANDBOX_MASKS_KEY = 'accept_temple:v3:sandbox:masks';
const SANDBOX_REPORTS_KEY = 'accept_temple:v3:sandbox:reports';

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

export function inferCategoryKind(shrineId?: string): ForumCategoryKind {
  if (!shrineId) return 'general';
  if (shrineId === 'special-grad') return 'grad';
  if (shrineId === 'special-nsfc') return 'grant';
  return 'paper';
}

function generateShortCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function buildPublicAuthor(user: UserProfile): ForumAuthorView {
  return {
    isAnonymous: false,
    displayName: user.nickname,
    shortCode: user.shortCode,
    avatarPreset: user.avatarPreset,
    researchArea: user.researchArea,
    stageBadge: user.stageBadge,
    githubLogin: user.showGithubBadge && user.githubLogin ? user.githubLogin : undefined,
  };
}

// ============================================================================
// Built-in Demo Discussion Seeds (`isSeed: true`, strictly isolated from stats)
// ============================================================================

function buildDemoSeedPosts(): ForumPost[] {
  const ago = (mins: number) => new Date(Date.now() - mins * 60 * 1000).toISOString();
  return [
    {
      id: 'f-seed-1',
      title: 'CVPR Rebuttal 最后 48 小时：Reviewer #2 要补两组跨域消融，怎么排优先级最稳？',
      body: '目前分数是 BA / WA / SA，二审主要质疑在极端光照子集上的泛化性。算力只够跑完一组完整消融 + 一组小规模敏感性分析，大家建议把主表放第一段还是先回应理论假设？求过来人指点！',
      shrineId: 'conf-cvpr',
      categoryKind: 'paper',
      tags: ['CVPR', 'Rebuttal', '经验求助'],
      author: {
        isAnonymous: true,
        displayName: '双盲护法人·丙4',
        avatarPreset: 'anon',
      },
      replyCount: 2,
      isSeed: true,
      createdAt: ago(28),
    },
    {
      id: 'f-seed-2',
      title: '【毕业神殿还愿】盲审三份全优 AAA 刚出结果！分享大论文送审前的自查清单',
      body: '从三月初查重到今天盲审意见全部返回（92 / 90 / 94 全优），悬着的心终于落地了！最大体会：送审前一定要把绪论贡献点、各章小结和全文图表编号做成一张对照表逐项打勾，外审专家非常看重结构自洽。把喜气传给所有等盲审的同门！',
      shrineId: 'special-grad',
      categoryKind: 'grad',
      tags: ['毕业神殿', '盲审全优', '经验分享'],
      author: {
        isAnonymous: false,
        displayName: '紫金港拨穗人',
        shortCode: '8821',
        avatarPreset: 'scholar-gold',
        researchArea: '医学影像与多模态',
        stageBadge: '应届博士',
        githubLogin: 'grad-scholar-demo',
      },
      attachment: {
        type: 'vow',
        shrineId: 'special-grad',
        shrineName: '毕业神殿',
        title: '双盲外审 92/90/94 全优 AAA',
        subtitle: 'Thesis-2026 · 零修改直接进入答辩',
        badge: '还愿金榜',
        body: '查重 1.8% 一次达标，三份外审全部优秀，祝六月大家一起顺利拨穗！',
      },
      replyCount: 1,
      isSeed: true,
      createdAt: ago(95),
    },
    {
      id: 'f-seed-3',
      title: '国自然青基（C 类）本子立项依据写完初稿了，求问“关键科学问题”凝练到几条最合适？',
      body: '今年第一次以青椒身份独立写青基本子，师兄建议关键科学问题控制在 2 条以内、技术路线图务必一页看懂。大家一般花多大篇幅写前期工作基础？来国自然神殿拜一拜，愿五审全 A！',
      shrineId: 'special-nsfc',
      categoryKind: 'grant',
      tags: ['国自然青基', '基金申报', '青椒交流'],
      author: {
        isAnonymous: true,
        displayName: '云游青椒·甲9',
        avatarPreset: 'anon',
      },
      replyCount: 1,
      isSeed: true,
      createdAt: ago(190),
    },
    {
      id: 'f-seed-4',
      title: 'TPAMI 一审大修（Major Revision）给了 60 天，刚抽到第九签【大修之后 · 柳暗花明】',
      body: '三个审稿人总共提了 29 个问题，好在 AE 给的总结很正面，没有拒稿重投而是给了常规 Major。刚在 3D 灵签殿摇了一签当场定心，准备闭关两个月逐条打磨 Response Letter！',
      shrineId: 'jour-tpami',
      categoryKind: 'paper',
      tags: ['TPAMI', '大修返修', '顶刊修行'],
      author: {
        isAnonymous: false,
        displayName: '海淀炼丹师',
        shortCode: '3094',
        avatarPreset: 'alchemist-jade',
        researchArea: '三维视觉与生成模型',
        stageBadge: '博三渡劫',
      },
      attachment: {
        type: 'fortune',
        shrineId: 'jour-tpami',
        shrineName: 'IEEE TPAMI',
        title: 'IEEE TPAMI · 大修之后 · 柳暗花明',
        subtitle: '第九签 · 守拙（中吉签）',
        badge: '天命灵签',
        body: '莫嫌大修工程重，玉不琢磨不成器；潜心补齐诸般漏，二审归来皆欢喜。',
      },
      replyCount: 0,
      isSeed: true,
      createdAt: ago(340),
    },
    {
      id: 'f-seed-5',
      title: 'ICLR OpenReview 讨论期开启了，审稿人迟迟不回复 Author Response 怎么办？',
      body: '我们已经把新实验结果和匿名代码库都更新上去了，但最关键的那位给 5 分的审稿人已经 6 天没动静了。这个时间点发一条礼貌的简短 Follow-up Summary 提醒合适吗？',
      shrineId: 'conf-iclr',
      categoryKind: 'paper',
      tags: ['ICLR', 'OpenReview', 'Rebuttal'],
      author: {
        isAnonymous: true,
        displayName: '蒙面审稿客·戊2',
        avatarPreset: 'anon',
      },
      replyCount: 0,
      isSeed: true,
      createdAt: ago(520),
    },
  ];
}

function buildDemoSeedReplies(): Record<string, ForumReply[]> {
  const ago = (mins: number) => new Date(Date.now() - mins * 60 * 1000).toISOString();
  return {
    'f-seed-1': [
      {
        id: 'r-seed-1',
        postId: 'f-seed-1',
        body: '强烈建议第一段先用 3 句话总结三位审稿人认可的共同优势（给 AC 看），紧接着直接放极端光照子集的新定量小表，用数据说话最管用！',
        author: {
          isAnonymous: false,
          displayName: '视觉老学长',
          shortCode: '1042',
          avatarPreset: 'whale-azure',
          researchArea: '底层视觉增强',
          stageBadge: '博四已上岸',
        },
        createdAt: ago(20),
        rootReplyId: null,
        replyToId: null,
      },
      {
        id: 'r-seed-2',
        postId: 'f-seed-1',
        body: '收到！谢谢学长，那我今晚先把极端光照子集的对比表跑出来置顶！',
        author: {
          isAnonymous: true,
          displayName: '双盲护法人·丙4',
          avatarPreset: 'anon',
        },
        createdAt: ago(14),
        rootReplyId: 'r-seed-1',
        replyToId: 'r-seed-1',
        replyToName: '视觉老学长',
      },
    ],
    'f-seed-2': [
      {
        id: 'r-seed-3',
        postId: 'f-seed-2',
        body: '沾沾全优 AAA 喜气！！我下周也要提交盲审本子了，借吉言一次稳过！',
        author: {
          isAnonymous: false,
          displayName: '静候佳音人',
          shortCode: '6715',
          avatarPreset: 'lotus-amber',
          researchArea: '自然语言处理',
          stageBadge: '应届硕士',
        },
        createdAt: ago(60),
        rootReplyId: null,
        replyToId: null,
      },
    ],
    'f-seed-3': [
      {
        id: 'r-seed-4',
        postId: 'f-seed-3',
        body: '青基切忌贪多，提炼 2 个层层递进的关键科学问题最清晰，前期基础一定要把已发表代表作和本子研究点一一对应上！祝八月高中！',
        author: {
          isAnonymous: false,
          displayName: '已立项青椒',
          shortCode: '2198',
          avatarPreset: 'bamboo-sage',
          researchArea: '智能系统与控制',
          stageBadge: '青年教师',
        },
        createdAt: ago(130),
        rootReplyId: null,
        replyToId: null,
      },
    ],
  };
}

// ============================================================================
// Server REST Helper (`/api/v1/*`) + In-Memory Desktop Bearer Token
// ============================================================================

let inMemoryAccessToken: string | null = null;

export function setForumAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function buildLoopbackGithubAuthorizeUrl(
  loopbackPort: number,
  codeChallenge: string,
): string {
  const params = new URLSearchParams({
    loopbackPort: String(loopbackPort),
    codeChallenge,
  });
  return apiUrl(`/api/v1/auth/github?${params.toString()}`);
}

async function requestV1<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(`/api/v1${path}`), {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(inMemoryAccessToken ? { Authorization: `Bearer ${inMemoryAccessToken}` } : {}),
      ...(init?.headers ?? {}),
    },
    signal: init?.signal ?? AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    let code = 'HTTP_ERROR';
    let message = `Request failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { error?: { code?: string; message?: string } };
      if (errJson?.error?.code) code = errJson.error.code;
      if (errJson?.error?.message) message = errJson.error.message;
    } catch {
      // ignore non-json error body
    }
    throw new ForumApiError(message, code, res.status);
  }
  return (await res.json()) as T;
}

// ============================================================================
// Static Sandbox Storage Helpers (Strictly isolated from Server mode)
// ============================================================================

function readSandboxJson<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback();
}

function writeSandboxJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function getSandboxUser(): UserProfile | null {
  return readSandboxJson<UserProfile | null>(SANDBOX_USER_KEY, () => null);
}

function getOrAssignSandboxMask(postId: string, userId: string): string {
  const masks = readSandboxJson<Record<string, string>>(SANDBOX_MASKS_KEY, () => ({}));
  const key = `${postId}::${userId}`;
  if (masks[key]) return masks[key];

  // Deterministic-feeling per-post random alias, unique across different posts
  const prefix = ANON_PREFIXES[Math.floor(Math.random() * ANON_PREFIXES.length)];
  const stem = ANON_STEMS[Math.floor(Math.random() * ANON_STEMS.length)];
  const num = Math.floor(1 + Math.random() * 9);
  const alias = `${prefix}·${stem}${num}`;
  masks[key] = alias;
  writeSandboxJson(SANDBOX_MASKS_KEY, masks);
  return alias;
}

function getSandboxPosts(): ForumPost[] {
  const userPosts = readSandboxJson<ForumPost[]>(SANDBOX_POSTS_KEY, () => []);
  const seeds = buildDemoSeedPosts();
  const replyMap = getSandboxRepliesMap();
  return [...userPosts, ...seeds]
    .map((p) => ({
      ...p,
      replyCount: replyMap[p.id]?.length ?? p.replyCount ?? 0,
    }))
    .sort((a, b) => (a.createdAt === b.createdAt ? b.id.localeCompare(a.id) : b.createdAt.localeCompare(a.createdAt)));
}

function getSandboxRepliesMap(): Record<string, ForumReply[]> {
  const saved = readSandboxJson<Record<string, ForumReply[]>>(SANDBOX_REPLIES_KEY, () => ({}));
  const seeds = buildDemoSeedReplies();
  const merged: Record<string, ForumReply[]> = { ...seeds };
  for (const [postId, list] of Object.entries(saved)) {
    const base = seeds[postId] ?? [];
    const baseIds = new Set(base.map((r) => r.id));
    merged[postId] = [...base, ...list.filter((r) => !baseIds.has(r.id))];
  }
  return merged;
}

function encodeCursor(createdAt: string, id: string): string {
  return btoa(encodeURIComponent(`${createdAt}|${id}`));
}

function decodeCursor(cursor?: string): { createdAt: string; id: string } | null {
  if (!cursor) return null;
  try {
    const raw = decodeURIComponent(atob(cursor));
    const sep = raw.indexOf('|');
    if (sep <= 0) return null;
    return { createdAt: raw.slice(0, sep), id: raw.slice(sep + 1) };
  } catch {
    return null;
  }
}

// ============================================================================
// Public Forum & Identity API
// ============================================================================

export async function getAuthStatus(): Promise<ForumAuthStatus> {
  const mode = await getApiMode();
  if (mode === 'server') {
    return await requestV1<ForumAuthStatus>('/auth/status');
  }
  return {
    mode: 'static',
    githubConfigured: false,
    devLoginEnabled: true,
    user: getSandboxUser(),
  };
}

export async function getMe(): Promise<UserProfile | null> {
  const mode = await getApiMode();
  if (mode === 'server') {
    const res = await requestV1<{ user: UserProfile | null }>('/me');
    return res.user;
  }
  return getSandboxUser();
}

export async function updateMe(patch: ProfilePatch): Promise<UserProfile> {
  const mode = await getApiMode();
  if (mode === 'server') {
    const res = await requestV1<{ user: UserProfile }>('/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return res.user;
  }

  const current = getSandboxUser();
  if (!current) {
    throw new ForumApiError('请先创建或登录身份后再编辑名片', 'UNAUTHORIZED', 401);
  }
  const updated: UserProfile = {
    ...current,
    nickname: patch.nickname !== undefined ? patch.nickname.trim().slice(0, 24) || current.nickname : current.nickname,
    avatarPreset:
      patch.avatarPreset && AVATAR_PRESETS.some((a) => a.id === patch.avatarPreset)
        ? patch.avatarPreset
        : current.avatarPreset,
    researchArea:
      patch.researchArea !== undefined ? patch.researchArea.trim().slice(0, 32) : current.researchArea,
    stageBadge:
      patch.stageBadge !== undefined ? patch.stageBadge.trim().slice(0, 20) : current.stageBadge,
    bio: patch.bio !== undefined ? patch.bio.trim().slice(0, 120) : current.bio,
    showGithubBadge:
      patch.showGithubBadge !== undefined ? Boolean(patch.showGithubBadge) : current.showGithubBadge,
  };
  writeSandboxJson(SANDBOX_USER_KEY, updated);
  return updated;
}

export async function startGithubLogin(returnHash = '#/forum'): Promise<void> {
  const mode = await getApiMode();
  if (mode !== 'server') {
    throw new ForumApiError(
      '当前为纯静态演示模式，尚未连接后端 GitHub OAuth 服务；你可先体验自定义本地身份，或启动后端服务后绑定 GitHub。',
      'STATIC_MODE_NO_OAUTH',
      400,
    );
  }
  const returnTo = `${window.location.pathname}${window.location.search}${returnHash}`;
  window.location.assign(apiUrl(`/api/v1/auth/github?returnTo=${encodeURIComponent(returnTo)}`));
}

export async function exchangeLoopbackTicket(
  ticket: string,
  codeVerifier: string,
): Promise<UserProfile> {
  const mode = await getApiMode();
  if (mode !== 'server') {
    throw new ForumApiError('Loopback ticket exchange requires server mode', 'STATIC_MODE', 400);
  }
  const res = await requestV1<{ user: UserProfile; accessToken?: string }>(
    '/auth/loopback/exchange',
    {
      method: 'POST',
      body: JSON.stringify({ ticket, codeVerifier }),
    },
  );
  if (res.accessToken) {
    inMemoryAccessToken = res.accessToken;
  }
  return res.user;
}

export async function devLogin(nickname?: string): Promise<UserProfile> {
  const mode = await getApiMode();
  if (mode === 'server') {
    const res = await requestV1<{ user: UserProfile }>('/auth/dev-login', {
      method: 'POST',
      body: JSON.stringify({ nickname: nickname?.trim().slice(0, 24) }),
    });
    return res.user;
  }

  const existing = getSandboxUser();
  if (existing) {
    if (nickname?.trim()) {
      return await updateMe({ nickname: nickname.trim() });
    }
    return existing;
  }

  const created: UserProfile = {
    id: `sandbox-u-${Date.now().toString(36)}`,
    nickname: nickname?.trim().slice(0, 24) || '凌霄问道人',
    shortCode: generateShortCode(),
    avatarPreset: 'scholar-gold',
    researchArea: '人工智能与交叉科学',
    stageBadge: '潜心科研人',
    bio: '愿实验一次收敛，审稿全员慈悲！',
    showGithubBadge: true,
    createdAt: new Date().toISOString(),
  };
  writeSandboxJson(SANDBOX_USER_KEY, created);
  return created;
}

export async function logout(): Promise<void> {
  const mode = await getApiMode();
  if (mode === 'server') {
    try {
      await requestV1<{ ok: boolean }>('/auth/logout', { method: 'POST', body: '{}' });
    } finally {
      inMemoryAccessToken = null;
    }
    return;
  }
  inMemoryAccessToken = null;
  try {
    localStorage.removeItem(SANDBOX_USER_KEY);
  } catch {
    // ignore
  }
}

export async function listPosts(query: ForumFeedQuery = {}): Promise<ForumFeedPage> {
  const mode = await getApiMode();
  if (mode === 'server') {
    const params = new URLSearchParams();
    if (query.shrineId) params.set('shrineId', query.shrineId);
    if (query.tag) params.set('tag', query.tag);
    if (query.search) params.set('search', query.search);
    if (query.cursor) params.set('cursor', query.cursor);
    if (query.limit) params.set('limit', String(query.limit));
    const qs = params.toString();
    return await requestV1<ForumFeedPage>(`/posts${qs ? `?${qs}` : ''}`);
  }

  const limit = Math.max(1, Math.min(30, query.limit ?? 15));
  let all = getSandboxPosts();

  if (query.shrineId) {
    all = all.filter((p) => p.shrineId === query.shrineId);
  }
  if (query.tag) {
    const t = query.tag.toLowerCase();
    all = all.filter((p) => p.tags.some(( item ) => item.toLowerCase() === t));
  }
  if (query.search?.trim()) {
    const q = query.search.trim().toLowerCase();
    all = all.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.tags.some((item) => item.toLowerCase().includes(q)),
    );
  }

  const decoded = decodeCursor(query.cursor);
  if (decoded) {
    all = all.filter(
      (p) =>
        p.createdAt < decoded.createdAt ||
        (p.createdAt === decoded.createdAt && p.id.localeCompare(decoded.id) < 0),
    );
  }

  const slice = all.slice(0, limit);
  const last = slice[slice.length - 1];
  const hasMore = all.length > limit && Boolean(last);

  return {
    items: slice,
    nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null,
    mode: 'static',
  };
}

export async function getPost(id: string): Promise<ForumPost> {
  const mode = await getApiMode();
  if (mode === 'server') {
    const res = await requestV1<{ post: ForumPost }>(`/posts/${encodeURIComponent(id)}`);
    return res.post;
  }

  const found = getSandboxPosts().find((p) => p.id === id);
  if (!found) {
    throw new ForumApiError('帖子不存在或已被移除', 'NOT_FOUND', 404);
  }
  return found;
}

export async function createPost(input: CreatePostInput): Promise<ForumPost> {
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 2 || title.length > 100) {
    throw new ForumApiError('标题长度需在 2~100 字之间', 'VALIDATION_ERROR', 400);
  }
  if (body.length < 2 || body.length > 2000) {
    throw new ForumApiError('正文长度需在 2~2000 字之间', 'VALIDATION_ERROR', 400);
  }

  const mode = await getApiMode();
  if (mode === 'server') {
    const res = await requestV1<{ post: ForumPost }>('/posts', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.post;
  }

  const user = getSandboxUser();
  if (!user) {
    throw new ForumApiError('请先设置道号身份后再发帖交流', 'UNAUTHORIZED', 401);
  }

  const postId = `local-p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const isAnon = Boolean(input.isAnonymous);
  const author: ForumAuthorView = isAnon
    ? {
        isAnonymous: true,
        displayName: getOrAssignSandboxMask(postId, user.id),
        avatarPreset: 'anon',
      }
    : buildPublicAuthor(user);

  const cleanTags = Array.from(
    new Set(
      (input.tags ?? [])
        .map((t) => t.replace(/^#/, '').trim().slice(0, 20))
        .filter(Boolean),
    ),
  ).slice(0, 5);

  const created: ForumPost = {
    id: postId,
    title,
    body,
    author,
    tags: cleanTags,
    shrineId: input.shrineId || undefined,
    categoryKind: inferCategoryKind(input.shrineId),
    attachment: input.attachment,
    replyCount: 0,
    createdAt: new Date().toISOString(),
  };

  const existing = readSandboxJson<ForumPost[]>(SANDBOX_POSTS_KEY, () => []);
  writeSandboxJson(SANDBOX_POSTS_KEY, [created, ...existing].slice(0, 200));
  return created;
}

export async function listReplies(
  postId: string,
  query: ForumPageQuery = {},
): Promise<ForumReplyPage> {
  const mode = await getApiMode();
  if (mode === 'server') {
    const params = new URLSearchParams();
    if (query.cursor) params.set('cursor', query.cursor);
    if (query.limit) params.set('limit', String(query.limit));
    const qs = params.toString();
    return await requestV1<ForumReplyPage>(
      `/posts/${encodeURIComponent(postId)}/replies${qs ? `?${qs}` : ''}`,
    );
  }

  const limit = Math.max(1, Math.min(50, query.limit ?? 40));
  const map = getSandboxRepliesMap();
  let list = [...(map[postId] ?? [])].sort((a, b) =>
    a.createdAt === b.createdAt ? a.id.localeCompare(b.id) : a.createdAt.localeCompare(b.createdAt),
  );

  const decoded = decodeCursor(query.cursor);
  if (decoded) {
    list = list.filter(
      (r) =>
        r.createdAt > decoded.createdAt ||
        (r.createdAt === decoded.createdAt && r.id.localeCompare(decoded.id) > 0),
    );
  }

  const slice = list.slice(0, limit);
  const last = slice[slice.length - 1];
  const hasMore = list.length > limit && Boolean(last);

  return {
    items: slice,
    nextCursor: hasMore && last ? encodeCursor(last.createdAt, last.id) : null,
  };
}

export async function createReply(
  postId: string,
  input: CreateReplyInput,
): Promise<ForumReply> {
  const body = input.body.trim();
  if (body.length < 1 || body.length > 1000) {
    throw new ForumApiError('回复内容需在 1~1000 字之间', 'VALIDATION_ERROR', 400);
  }

  const mode = await getApiMode();
  if (mode === 'server') {
    const res = await requestV1<{ reply: ForumReply }>(
      `/posts/${encodeURIComponent(postId)}/replies`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
    return res.reply;
  }

  const user = getSandboxUser();
  if (!user) {
    throw new ForumApiError('请先设置道号身份后再参与回复', 'UNAUTHORIZED', 401);
  }

  const allMap = getSandboxRepliesMap();
  const postReplies = allMap[postId] ?? [];

  let rootReplyId: string | null = null;
  let replyToId: string | null = null;
  let replyToName: string | undefined;

  if (input.replyToId || input.rootReplyId) {
    const targetId = input.replyToId ?? input.rootReplyId!;
    const target = postReplies.find((r) => r.id === targetId);
    if (!target) {
      throw new ForumApiError('被回复的楼层不存在', 'INVALID_PARENT', 400);
    }
    // Enforce max 2 levels: 2nd-level reply always anchors to top-level root comment
    rootReplyId = target.rootReplyId ?? target.id;
    replyToId = target.id;
    replyToName = target.author.displayName;
  }

  const isAnon = Boolean(input.isAnonymous);
  const author: ForumAuthorView = isAnon
    ? {
        isAnonymous: true,
        displayName: getOrAssignSandboxMask(postId, user.id),
        avatarPreset: 'anon',
      }
    : buildPublicAuthor(user);

  const reply: ForumReply = {
    id: `local-r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    postId,
    body,
    author,
    createdAt: new Date().toISOString(),
    rootReplyId,
    replyToId,
    replyToName,
  };

  const saved = readSandboxJson<Record<string, ForumReply[]>>(SANDBOX_REPLIES_KEY, () => ({}));
  saved[postId] = [...(saved[postId] ?? []), reply];
  writeSandboxJson(SANDBOX_REPLIES_KEY, saved);
  return reply;
}

export async function report(input: ReportInput): Promise<{ id: string }> {
  const reason = input.reason.trim();
  if (reason.length < 2 || reason.length > 300) {
    throw new ForumApiError('请简要填写举报原因（2~300 字）', 'VALIDATION_ERROR', 400);
  }

  const mode = await getApiMode();
  if (mode === 'server') {
    return await requestV1<{ id: string }>('/reports', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  const id = `local-rep-${Date.now()}`;
  const list = readSandboxJson<Array<ReportInput & { id: string; createdAt: string }>>(
    SANDBOX_REPORTS_KEY,
    () => [],
  );
  list.unshift({ ...input, reason, id, createdAt: new Date().toISOString() });
  writeSandboxJson(SANDBOX_REPORTS_KEY, list.slice(0, 100));
  return { id };
}
