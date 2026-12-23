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
): string {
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
  ctx.font = '600 22px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Accept 寺 · ${shrineName} 学术灵签`, width / 2, 102);

  // Fortune code
  ctx.fillStyle = '#5a4326';
  ctx.font = '600 24px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(fortune.code, width / 2, 154);

  // Grade badge
  const displayGrade = cleansed ? '上吉签（已化煞）' : fortune.grade;
  const badgeColor =
    displayGrade.includes('上上') || displayGrade.includes('上吉')
      ? '#b52f28'
      : displayGrade.includes('化煞')
        ? '#7c4a1e'
        : '#8b6525';

  ctx.fillStyle = badgeColor;
  ctx.fillRect(width / 2 - 140, 178, 280, 62);
  ctx.fillStyle = '#fbf4e4';
  ctx.font = '700 32px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(displayGrade, width / 2, 220);

  // Title
  ctx.fillStyle = '#261c14';
  ctx.font = '700 34px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(fortune.title, width / 2, 296);

  // Divider
  ctx.strokeStyle = 'rgba(157, 122, 58, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(110, 326);
  ctx.lineTo(width - 110, 326);
  ctx.stroke();

  // Poem block
  ctx.fillStyle = '#1f1610';
  ctx.font = '700 32px "Ma Shan Zheng", "KaiTi", "Noto Serif SC", serif';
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
  ctx.font = '700 22px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('【解签】', 86, 658);

  ctx.fillStyle = '#33261b';
  ctx.font = '400 22px "Noto Serif SC", "Songti SC", serif';
  const interpText = cleansed && fortune.cleansedHint ? fortune.cleansedHint : fortune.interpretation;
  const afterInterpY = wrapText(ctx, interpText, 86, 696, width - 172, 34);

  // Yi / Ji
  ctx.fillStyle = '#2d5a3c';
  ctx.font = '700 20px "Noto Serif SC", "Songti SC", serif';
  const afterYiY = wrapText(ctx, `宜：${fortune.yi}`, 86, afterInterpY + 22, width - 250, 30);

  ctx.fillStyle = '#9c2f27';
  wrapText(ctx, `忌：${fortune.ji}`, 86, afterYiY + 12, width - 250, 30);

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
  ctx.font = '400 18px "Noto Serif SC", "Songti SC", serif';
  const today = new Date().toLocaleDateString('zh-CN');
  ctx.fillText(`求签日期：${today}  ·  愿天下投稿人皆得 Accept`, width / 2, height - 66);

  return canvas.toDataURL('image/png');
}
