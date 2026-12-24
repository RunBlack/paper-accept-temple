export type LadderSide = 'conference' | 'journal' | 'special';

export type ShrineCategory = 'guardian' | 'conf-b' | 'ai-conf' | 'journal' | 'apex' | 'special';

export interface Shrine {
  id: string;
  ladder: LadderSide; // 'conference' (左边顶会天梯) | 'journal' (右边顶刊天梯) | 'special' (镇寺双圣殿)
  tier: number; // 1..33
  realm: string;
  name: string;
  title: string;
  category: ShrineCategory;
  badge: string;
  deity: string;
  blessing: string;
  nextDeadline?: string;
  deadlineLabel?: string;
  baseIncense: number;
  accentColor: string;
}

export type IncenseTierId = 'qing' | 'gao' | 'jin';

export interface IncenseTier {
  id: IncenseTierId;
  name: string;
  subtitle: string;
  merit: number;
  durationSec: number;
  color: string;
  glow: string;
}

export interface WishRecord {
  id: string;
  shrineId: string;
  shrineName: string;
  tier: IncenseTierId;
  paperCode: string;
  wish: string;
  authorTag: string;
  createdAt: string;
  isSeed?: boolean;
}

export type FortuneGrade = '上上签' | '上吉签' | '中吉签' | '平签' | '化煞签';

/** Four academic oracle intentions selectable in FortuneHall */
export type OracleIntentId = 'accept' | 'rebuttal' | 'exp' | 'reviewer';

export interface Fortune {
  id: number;
  code: string;
  grade: FortuneGrade;
  title: string;
  poem: [string, string, string, string];
  interpretation: string;
  yi: string;
  ji: string;
  sealText: string;
  needsCleansing?: boolean;
  cleansedHint?: string;
}

export interface VowRecord {
  id: string;
  shrineId?: string;
  shrineName: string;
  paperCode: string;
  scorePath: string;
  message: string;
  authorTag: string;
  blessings: number;
  createdAt: string;
  isSeed?: boolean;
}

export interface TempleStats {
  totalIncense: number;
  totalMerit: number;
  shrineCounts: Record<string, number>;
  wishes: WishRecord[];
  vows: VowRecord[];
}

// ============================================================================
// Academic Forum & Three-Layer Identity Contracts (Shared Frontend <-> API)
// ============================================================================

export type ApiDeployMode = 'static' | 'server';

export type ForumCategoryKind = 'paper' | 'grad' | 'grant' | 'general';

export interface UserProfile {
  id: string;
  nickname: string;
  shortCode: string;
  avatarPreset: string;
  researchArea: string;
  stageBadge: string;
  bio: string;
  githubLogin?: string;
  showGithubBadge: boolean;
  isAdmin?: boolean;
  createdAt: string;
}

export interface ProfilePatch {
  nickname?: string;
  avatarPreset?: string;
  researchArea?: string;
  stageBadge?: string;
  bio?: string;
  showGithubBadge?: boolean;
}

export interface ForumAuthStatus {
  mode: ApiDeployMode;
  githubConfigured: boolean;
  devLoginEnabled: boolean;
  user: UserProfile | null;
}

/**
 * Strict discriminated union for public post/reply authors:
 * - Anonymous branch exposes ONLY per-post alias & 'anon' preset (zero leakage of id/shortCode/githubLogin).
 * - Public branch exposes only sanitized card fields (never raw UserProfile).
 */
export type ForumAuthorView =
  | {
      isAnonymous: true;
      displayName: string;
      avatarPreset: 'anon';
    }
  | {
      isAnonymous: false;
      displayName: string;
      shortCode: string;
      avatarPreset: string;
      researchArea: string;
      stageBadge: string;
      githubLogin?: string;
    };

export interface ForumAttachmentCard {
  type: 'fortune' | 'vow';
  shrineId: string;
  shrineName: string;
  title: string;
  subtitle: string;
  badge: string;
  body: string;
}

export interface ForumPost {
  id: string;
  title: string;
  body: string;
  author: ForumAuthorView;
  tags: string[];
  createdAt: string;
  replyCount: number;
  isSeed?: boolean;
  shrineId?: string;
  categoryKind?: ForumCategoryKind;
  attachment?: ForumAttachmentCard;
}

export interface ForumReply {
  id: string;
  postId: string;
  body: string;
  author: ForumAuthorView;
  createdAt: string;
  /** null for top-level comment; points to top-level comment id for 2nd-level reply */
  rootReplyId: string | null;
  /** null for top-level comment; points to target reply id being quoted/replied to */
  replyToId: string | null;
  replyToName?: string;
}

export interface CreatePostInput {
  title: string;
  body: string;
  shrineId?: string;
  tags?: string[];
  isAnonymous?: boolean;
  attachment?: ForumAttachmentCard;
}

export interface CreateReplyInput {
  body: string;
  rootReplyId?: string | null;
  replyToId?: string | null;
  isAnonymous?: boolean;
}

export interface ForumFeedQuery {
  shrineId?: string;
  tag?: string;
  search?: string;
  cursor?: string;
  limit?: number;
}

export interface ForumPageQuery {
  cursor?: string;
  limit?: number;
}

export interface ForumFeedPage {
  items: ForumPost[];
  nextCursor: string | null;
  mode: ApiDeployMode;
}

export interface ForumReplyPage {
  items: ForumReply[];
  nextCursor: string | null;
}

export type ReportTargetType = 'post' | 'reply';

export interface ReportInput {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
}
