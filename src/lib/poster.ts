import { localizeFortuneGrade, type Lang } from './i18n';
import type { Fortune } from '../types';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const chars = Array.from(text);
  let line = '';
  let currY = y;

  for (let i = 0; i < chars.length; i++) {
    const testLine = line + chars[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, currY);
      line = chars[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

export function generateFortunePosterDataUrl(
  fortune: Fortune,
  shrineName: string,
  cleansed: boolean,
  lang: Lang = 'zh',
): string {
  const isEn = lang === 'en';
  const width = 760;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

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

  // Corner ornaments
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

  // Top header
  ctx.fillStyle = '#7d5c28';
  ctx.font = isEn
    ? '700 22px "Plus Jakarta Sans", "Noto Serif SC", sans-serif'
    : '600 22px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    isEn ? `ACCEPT TEMPLE · ${shrineName} Academic Oracle` : `Accept 寺 · ${shrineName} 学术灵签`,
    width / 2,
    102,
  );

  // Fortune code
  ctx.fillStyle = '#5a4326';
  ctx.font = isEn
    ? '700 22px "Plus Jakarta Sans", sans-serif'
    : '600 24px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(fortune.code, width / 2, 154);

  // Grade badge
  const displayGrade = localizeFortuneGrade(fortune.grade, cleansed, lang);
  const badgeColor =
    cleansed || fortune.grade.includes('上上') || fortune.grade.includes('上吉')
      ? '#b52f28'
      : fortune.grade.includes('化煞')
        ? '#7c4a1e'
        : '#8b6525';

  ctx.fillStyle = badgeColor;
  ctx.fillRect(width / 2 - 160, 178, 320, 62);
  ctx.fillStyle = '#fbf4e4';
  ctx.font = isEn
    ? '800 28px "Plus Jakarta Sans", sans-serif'
    : '700 32px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(displayGrade, width / 2, 219);

  // Title
  ctx.fillStyle = '#261c14';
  ctx.font = isEn
    ? '800 26px "Plus Jakarta Sans", sans-serif'
    : '700 34px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(fortune.title, width / 2, 294);

  // Divider
  ctx.strokeStyle = 'rgba(157, 122, 58, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(110, 326);
  ctx.lineTo(width - 110, 326);
  ctx.stroke();

  // Poem block
  ctx.fillStyle = '#1f1610';
  ctx.font = isEn
    ? '700 23px "Noto Serif SC", Georgia, serif'
    : '700 32px "Ma Shan Zheng", "KaiTi", "Noto Serif SC", serif';
  let poemY = 392;
  fortune.poem.forEach((line) => {
    ctx.fillText(line, width / 2, poemY);
    poemY += 54;
  });

  // Divider
  ctx.beginPath();
  ctx.moveTo(110, 608);
  ctx.lineTo(width - 110, 608);
  ctx.stroke();

  // Interpretation
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7c2d23';
  ctx.font = isEn
    ? '800 20px "Plus Jakarta Sans", sans-serif'
    : '700 22px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(isEn ? '[Oracle Reading]' : '【解签】', 86, 658);

  ctx.fillStyle = '#33261b';
  ctx.font = isEn
    ? '500 19px "Plus Jakarta Sans", sans-serif'
    : '400 22px "Noto Serif SC", "Songti SC", serif';
  const interpText = cleansed && fortune.cleansedHint ? fortune.cleansedHint : fortune.interpretation;
  const afterInterpY = wrapText(ctx, interpText, 86, 694, width - 172, isEn ? 30 : 34);

  // Yi / Ji
  ctx.fillStyle = '#2d5a3c';
  ctx.font = isEn
    ? '700 18px "Plus Jakarta Sans", sans-serif'
    : '700 20px "Noto Serif SC", "Songti SC", serif';
  const afterYiY = wrapText(
    ctx,
    isEn ? `Do: ${fortune.yi}` : `宜：${fortune.yi}`,
    86,
    afterInterpY + 20,
    width - 250,
    28,
  );

  ctx.fillStyle = '#9c2f27';
  wrapText(
    ctx,
    isEn ? `Avoid: ${fortune.ji}` : `忌：${fortune.ji}`,
    86,
    afterYiY + 12,
    width - 250,
    28,
  );

  // Cinnabar red seal (bottom right)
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
  ctx.font = '700 28px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  const sealChars = Array.from(fortune.sealText.slice(0, 4));
  ctx.fillText(sealChars.slice(0, 2).join(''), 0, -8);
  ctx.fillText(sealChars.slice(2, 4).join(''), 0, 32);
  ctx.restore();

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7c6543';
  ctx.font = isEn
    ? '500 16px "Plus Jakarta Sans", sans-serif'
    : '400 18px "Noto Serif SC", "Songti SC", serif';
  const today = new Date().toLocaleDateString(isEn ? 'en-US' : 'zh-CN');
  ctx.fillText(
    isEn
      ? `Date: ${today}  ·  May Every Submission Receive ACCEPT`
      : `求签日期：${today}  ·  愿天下投稿人皆得 Accept`,
    width / 2,
    height - 66,
  );

  return canvas.toDataURL('image/png');
}
