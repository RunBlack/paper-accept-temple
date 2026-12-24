export type LadderSide = 'conference' | 'journal' | 'special';

export type ShrineCategory = 'guardian' | 'conf-b' | 'ai-conf' | 'journal' | 'apex' | 'special';

export interface Shrine {
  id: string;
  ladder: LadderSide; // 'conference' (左边顶会天梯) | 'journal' (右边顶刊天梯)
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
}

export type FortuneGrade = '上上签' | '上吉签' | '中吉签' | '平签' | '化煞签';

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
  shrineName: string;
  paperCode: string;
  scorePath: string;
  message: string;
  authorTag: string;
  blessings: number;
  createdAt: string;
}

export interface TempleStats {
  totalIncense: number;
  totalMerit: number;
  shrineCounts: Record<string, number>;
  wishes: WishRecord[];
  vows: VowRecord[];
}
