import { localizeFortuneGrade, type Lang } from './i18n';
import type { Fortune } from '../types';

/**
 * Tokenize mixed English & CJK text so English words wrap cleanly on word boundaries
 * while CJK characters wrap naturally per character (fixes mid-word breaks in English posters).
 */
function tokenizeMixedText(text: string): string[] {
  const tokens = text.match(/[A-Za-z0-9_#@./+'-]+|\s+|./gu);
  return tokens ?? Array.from(text);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxBottomY?: number,
): number {
  const tokens = tokenizeMixedText(text);
  let line = '';
  let currY = y;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (line.length === 0 && /^\s+$/.test(tok)) continue;

    const testLine = line + tok;
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      if (maxBottomY && currY + lineHeight > maxBottomY) {
        const trimmed = line.trimEnd();
        ctx.fillText(`${trimmed}…`, x, currY);
        return currY + lineHeight;
      }
      ctx.fillText(line.trimEnd(), x, currY);
      currY += lineHeight;
      line = /^\s+$/.test(tok) ? '' : tok;

      // Guard against a single ultra-long unbroken token exceeding maxWidth
      while (line.length > 1 && ctx.measureText(line).width > maxWidth) {
        let cut = line.length - 1;
        while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) {
          cut -= 1;
        }
        ctx.fillText(line.slice(0, cut), x, currY);
        currY += lineHeight;
        line = line.slice(cut);
      }
    } else {
      line = testLine;
    }
  }

  if (line.trim()) {
    ctx.fillText(line.trimEnd(), x, currY);
    currY += lineHeight;
  }
  return currY;
}

/** Auto-shrink font size down to `minSize` so long titles/headers never clip off the 760px canvas */
function fillFittedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  maxWidth: number,
  basePx: number,
  minPx: number,
  weightAndFamily: string,
): void {
  let px = basePx;
  ctx.font = `${px}px ${weightAndFamily}`;
  while (px > minPx && ctx.measureText(text).width > maxWidth) {
    px -= 1;
    ctx.font = `${px}px ${weightAndFamily}`;
  }
  ctx.textAlign = 'center';
  ctx.fillText(text, centerX, y, maxWidth);
}

const EN_POSTER_SEALS: Record<string, string> = {
  ORAL: 'ORAL',
  SPOT: 'SPOT',
  ACPT: 'ACCEPT',
  SOTA: 'SOTA',
  RISE: 'RISE',
  ALLY: 'ALLY',
  SAFE: 'SAFE',
  KIND: 'BLESS',
  PASS: 'PASS',
  FIG1: 'FIG 1',
  TEAM: 'TEAM',
  CALM: 'CALM',
  CARE: 'CARE',
  WISE: 'WISE',
  WARD: 'PURE',
  HEAL: 'STABLE',
  TURN: 'LUCK',
  GRAD: 'DEGREE',
  FUND: 'FUNDED',
  PURE: 'PURE',
};

function renderFortunePosterCanvas(
  fortune: Fortune,
  shrineName: string,
  cleansed: boolean,
  lang: Lang = 'zh',
  intentionLabel?: string,
): HTMLCanvasElement | null {
  const isEn = lang === 'en';
  const width = 760;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const serifStack = '"Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
  const brushStack = '"STKaiti", "KaiTi", "Kaiti SC", "Songti SC", serif';
  const sansStack = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';

  // Rice-paper background
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#f8f1e2');
  grad.addColorStop(1, '#ece0c5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle paper grain dots
  ctx.fillStyle = 'rgba(130, 96, 52, 0.05)';
  for (let i = 0; i < 650; i++) {
    const gx = (i * 97) % width;
    const gy = (i * 173) % height;
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Double classic antique border
  ctx.strokeStyle = '#9d7a3a';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, width - 56, height - 56);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, width - 80, height - 80);

  const corners = [
    [40, 40],
    [width - 56, 40],
    [40, height - 56],
    [width - 56, height - 56],
  ];
  ctx.fillStyle = '#9d7a3a';
  corners.forEach(([cx, cy]) => {
    ctx.fillRect(cx, cy, 16, 16);
  });

  // Top header (auto-fitted within 620px safe width!)
  ctx.fillStyle = '#7d5c28';
  const headerText = isEn
    ? `ACCEPT TEMPLE · ${shrineName} Academic Oracle`
    : `Accept 寺 · ${shrineName} 学术灵签`;
  fillFittedCenteredText(
    ctx,
    headerText,
    width / 2,
    100,
    width - 130,
    22,
    15,
    isEn ? sansStack : serifStack,
  );

  // Fortune code + optional intention label
  ctx.fillStyle = '#5a4326';
  const codeLine = intentionLabel
    ? isEn
      ? `${fortune.code}  ·  [${intentionLabel}]`
      : `${fortune.code}  ·  所求【${intentionLabel}】`
    : fortune.code;
  fillFittedCenteredText(
    ctx,
    codeLine,
    width / 2,
    148,
    width - 130,
    isEn ? 20 : 22,
    14,
    isEn ? sansStack : serifStack,
  );

  // Grade badge
  const displayGrade = localizeFortuneGrade(fortune.grade, cleansed, lang);
  const badgeColor =
    cleansed || fortune.grade.includes('上上') || fortune.grade.includes('上吉')
      ? '#b52f28'
      : fortune.grade.includes('化煞')
        ? '#7c4a1e'
        : '#8b6525';

  ctx.fillStyle = badgeColor;
  ctx.fillRect(width / 2 - 165, 174, 330, 60);
  ctx.fillStyle = '#fbf4e4';
  fillFittedCenteredText(
    ctx,
    displayGrade,
    width / 2,
    214,
    304,
    isEn ? 26 : 30,
    18,
    isEn ? sansStack : serifStack,
  );

  // Title (auto-fitted or 2-line wrapped if very long in English)
  ctx.fillStyle = '#261c14';
  fillFittedCenteredText(
    ctx,
    fortune.title,
    width / 2,
    290,
    width - 120,
    isEn ? 25 : 32,
    16,
    isEn ? sansStack : serifStack,
  );

  // Divider
  ctx.strokeStyle = 'rgba(157, 122, 58, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, 322);
  ctx.lineTo(width - 96, 322);
  ctx.stroke();

  // Poem block (fitted per line so English rhymes never overflow)
  ctx.fillStyle = '#1f1610';
  let poemY = 386;
  fortune.poem.forEach((line) => {
    fillFittedCenteredText(
      ctx,
      line,
      width / 2,
      poemY,
      width - 120,
      isEn ? 22 : 30,
      15,
      isEn ? `italic ${serifStack}` : brushStack,
    );
    poemY += 52;
  });

  // Divider
  ctx.beginPath();
  ctx.moveTo(96, 598);
  ctx.lineTo(width - 96, 598);
  ctx.stroke();

  // Interpretation
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7c2d23';
  ctx.font = isEn ? `800 19px ${sansStack}` : `700 21px ${serifStack}`;
  ctx.fillText(isEn ? '[Oracle Reading]' : '【解签】', 82, 644);

  ctx.fillStyle = '#33261b';
  ctx.font = isEn ? `500 18px ${sansStack}` : `400 20px ${serifStack}`;
  const interpText =
    cleansed && fortune.cleansedHint ? fortune.cleansedHint : fortune.interpretation;
  const afterInterpY = wrapText(
    ctx,
    interpText,
    82,
    680,
    width - 164,
    isEn ? 27 : 31,
    812,
  );

  // Yi / Ji (kept strictly left of the Cinnabar seal at right & above footer!)
  const yiStartY = Math.min(826, afterInterpY + 14);
  ctx.fillStyle = '#2d5a3c';
  ctx.font = isEn ? `700 17px ${sansStack}` : `700 19px ${serifStack}`;
  const afterYiY = wrapText(
    ctx,
    isEn ? `Do: ${fortune.yi}` : `宜：${fortune.yi}`,
    82,
    yiStartY,
    width - 275,
    25,
    904,
  );

  ctx.fillStyle = '#9c2f27';
  wrapText(
    ctx,
    isEn ? `Avoid: ${fortune.ji}` : `忌：${fortune.ji}`,
    82,
    afterYiY + 8,
    width - 275,
    25,
    972,
  );

  // Cinnabar red seal (bottom right — horizontal badge in English, 2x2 characters in Chinese!)
  const sealX = width - 196;
  const sealY = height - 236;
  ctx.save();
  ctx.translate(sealX + 54, sealY + 54);
  ctx.rotate(-0.08);
  ctx.strokeStyle = '#b52f28';
  ctx.lineWidth = 4;
  ctx.strokeRect(-54, -54, 108, 108);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-46, -46, 92, 92);
  ctx.fillStyle = '#b52f28';
  ctx.textAlign = 'center';

  if (isEn) {
    const rawKey = cleansed ? 'PURE' : fortune.sealText.toUpperCase();
    const label = EN_POSTER_SEALS[rawKey] ?? rawKey.slice(0, 6);
    ctx.font = `800 11px ${sansStack}`;
    ctx.fillText('IMPERIAL', 0, -18);
    ctx.fillText('SEAL', 0, -3);
    fillFittedCenteredText(ctx, label, 0, 26, 80, 20, 13, sansStack);
  } else {
    ctx.font = `700 28px ${brushStack}`;
    const sealTextZh = cleansed ? '化煞呈祥' : fortune.sealText;
    const sealChars = Array.from(sealTextZh.slice(0, 4));
    ctx.fillText(sealChars.slice(0, 2).join(''), 0, -8);
    ctx.fillText(sealChars.slice(2, 4).join(''), 0, 32);
  }
  ctx.restore();

  // Footer
  ctx.fillStyle = '#7c6543';
  const today = new Date().toLocaleDateString(isEn ? 'en-US' : 'zh-CN');
  fillFittedCenteredText(
    ctx,
    isEn
      ? `Date: ${today}  ·  May Every Submission Receive ACCEPT`
      : `求签日期：${today}  ·  愿天下投稿人皆得 Accept`,
    width / 2,
    height - 64,
    width - 120,
    isEn ? 15 : 17,
    13,
    isEn ? sansStack : serifStack,
  );

  return canvas;
}

/** Wait briefly for loaded fonts without blocking poster export if offline */
async function waitForFontsWithTimeout(ms = 500): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts?.ready) return;
  await Promise.race([
    document.fonts.ready.then(() => undefined).catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, ms)),
  ]);
}

/**
 * Preferred async Blob poster exporter (`canvas.toBlob()`):
 * Avoids multi-megabyte base64 strings and supports iOS Safari / WeChat preview & Web Share API.
 */
export async function generateFortunePosterBlob(
  fortune: Fortune,
  shrineName: string,
  cleansed: boolean,
  lang: Lang = 'zh',
  intentionLabel?: string,
): Promise<{ blob: Blob | null; url: string }> {
  await waitForFontsWithTimeout(500);
  const canvas = renderFortunePosterCanvas(fortune, shrineName, cleansed, lang, intentionLabel);
  if (!canvas) return { blob: null, url: '' };

  const blob = await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), 'image/png');
    } catch {
      resolve(null);
    }
  });

  if (blob) {
    return { blob, url: URL.createObjectURL(blob) };
  }
  return { blob: null, url: canvas.toDataURL('image/png') };
}

export function generateFortunePosterDataUrl(
  fortune: Fortune,
  shrineName: string,
  cleansed: boolean,
  lang: Lang = 'zh',
  intentionLabel?: string,
): string {
  const canvas = renderFortunePosterCanvas(fortune, shrineName, cleansed, lang, intentionLabel);
  return canvas ? canvas.toDataURL('image/png') : '';
}
