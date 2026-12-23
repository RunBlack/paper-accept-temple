import * as THREE from 'three';

/** Procedural sandalwood / rosewood / bamboo grain texture */
export function createWoodTexture(
  baseColor = '#7a381d',
  grainColor = '#4a1f0e',
  highlightColor = '#a85a32',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * 512;
    ctx.strokeStyle = i % 3 === 0 ? highlightColor : grainColor;
    ctx.globalAlpha = 0.16 + (i % 5) * 0.04;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin(x * 0.02 + i * 0.4) * 5;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Concise clean label helper so long venue names look crisp and balanced on 3D plaques */
function formatPlaqueLabel(raw: string): string {
  return raw
    .replace('凌霄金榜 · Best Paper 殿', 'Best Paper 金榜')
    .replace('太清珠峰 · CNS 正刊殿', 'CNS 正刊圣殿')
    .replace('Nature / Science 顶级子刊', 'Nature · Science 子刊')
    .replace('CCF-C 综合护法殿', 'CCF-C 护法殿')
    .replace('USENIX Security / NDSS', 'USENIX · NDSS')
    .replace('IEEE S&P / ACM CCS', 'IEEE S&P · CCS')
    .replace('MobiCom / INFOCOM', 'MobiCom · INFOCOM')
    .replace('SIGCOMM / NSDI', 'SIGCOMM · NSDI')
    .replace('ACM TOSEM / IEEE TSE', 'TOSEM · TSE')
    .replace('Pattern Recognition Letters', 'PR Letters')
    .replace('Information Sciences', 'Info. Sciences')
    .replace('Pattern Recognition', 'Pattern Recog.')
    .replace('WWW (WebConf)', 'WWW');
}

/** High-DPI Ebony & Champagne-Gold Palace Nameplate — single-line layout + LinearFilter for razor-sharp text */
export function createPlaqueTexture(
  rawTitle: string,
  subtitle: string,
  accentColor = '#fff7e2',
  isApex = false,
): THREE.CanvasTexture {
  const title = formatPlaqueLabel(rawTitle);
  const canvas = document.createElement('canvas');
  canvas.width = 680;
  canvas.height = 204;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 204);
  if (isApex) {
    grad.addColorStop(0, '#851b14');
    grad.addColorStop(0.5, '#590f0a');
    grad.addColorStop(1, '#751710');
  } else {
    grad.addColorStop(0, '#2c170c');
    grad.addColorStop(0.5, '#1b0d06');
    grad.addColorStop(1, '#28140a');
  }

  ctx.beginPath();
  ctx.roundRect(6, 6, 668, 192, 26);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = isApex ? 10 : 7;
  ctx.strokeStyle = isApex ? '#ffe694' : '#ebbe62';
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(18, 18, 644, 168, 18);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 238, 186, 0.38)';
  ctx.stroke();

  // Extract tier number if subtitle starts with "第XX重" for a crisp compact gold corner badge
  const tierMatch = subtitle.match(/第(\d+)重/);
  let textCenterX = 340;

  if (tierMatch) {
    const tierStr = tierMatch[1];
    // Gold tier badge pill on the left side of the plaque
    ctx.beginPath();
    ctx.roundRect(34, 54, 88, 96, 18);
    ctx.fillStyle = isApex ? '#ffe48a' : 'rgba(235, 190, 98, 0.2)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#f0c869';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 46px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillStyle = isApex ? '#3b1506' : '#ffe494';
    ctx.fillText(tierStr, 78, 104);

    textCenterX = 392;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const hasLatin = /[A-Za-z]/.test(title);
  const availWidth = tierMatch ? 490 : 600;

  let fontSize = hasLatin ? 78 : 70;
  const fontFamily = hasLatin
    ? '"Plus Jakarta Sans", -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'
    : '"Noto Serif SC", "Songti SC", "Microsoft YaHei", serif';

  ctx.font = `800 ${fontSize}px ${fontFamily}`;
  while (ctx.measureText(title).width > availWidth && fontSize > 36) {
    fontSize -= 3;
    ctx.font = `800 ${fontSize}px ${fontFamily}`;
  }

  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = accentColor;
  ctx.fillText(title, textCenterX, tierMatch ? 104 : 82);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Only render second-line subtitle for special plaques without tierMatch (e.g. 万卷论文大香炉)
  if (!tierMatch && subtitle) {
    ctx.font = '700 32px "Noto Serif SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#ffe08a';
    ctx.fillText(subtitle, 340, 148);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Radiant warm sandstone & gold-inlaid sacred lotus courtyard floor */
export function createFloorMandalaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const cx = 512;
  const cy = 512;

  const bg = ctx.createRadialGradient(cx, cy, 30, cx, cy, 512);
  bg.addColorStop(0, '#6b451c');
  bg.addColorStop(0.38, '#4a2e13');
  bg.addColorStop(0.75, '#331e0d');
  bg.addColorStop(1, '#221308');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Luminous concentric gold mandala rings
  const radii = [85, 175, 290, 405, 475];
  radii.forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(255, 222, 128, 0.65)' : 'rgba(255, 206, 100, 0.35)';
    ctx.lineWidth = idx === 2 ? 4 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 8 golden paths leading to the 8 shrines
  ctx.strokeStyle = 'rgba(255, 220, 125, 0.38)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 85, cy + Math.sin(angle) * 85);
    ctx.lineTo(cx + Math.cos(angle) * 475, cy + Math.sin(angle) * 475);
    ctx.stroke();
  }

  // Radiant lotus petals in center
  ctx.strokeStyle = 'rgba(255, 232, 160, 0.58)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, -125, 20, 54, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Radiant Buddha Halo / Sunburst texture (万道佛光背轮) */
export function createBuddhaHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  // Soft golden core glow
  const core = ctx.createRadialGradient(cx, cy, 8, cx, cy, 245);
  core.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
  core.addColorStop(0.25, 'rgba(255, 215, 110, 0.65)');
  core.addColorStop(0.6, 'rgba(245, 175, 55, 0.22)');
  core.addColorStop(1, 'rgba(245, 175, 55, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, 512, 512);

  // 24 radiating golden sunbeams
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24);
    const rayGrad = ctx.createLinearGradient(0, 0, 0, -245);
    rayGrad.addColorStop(0, 'rgba(255, 244, 195, 0.65)');
    rayGrad.addColorStop(0.6, 'rgba(255, 205, 92, 0.22)');
    rayGrad.addColorStop(1, 'rgba(255, 190, 60, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(-4, -30);
    ctx.lineTo(4, -30);
    ctx.lineTo(14, -245);
    ctx.lineTo(-14, -245);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Ornate concentric Dharma rings
  [84, 138, 190].forEach((r, idx) => {
    ctx.strokeStyle = idx === 1 ? 'rgba(255, 238, 175, 0.6)' : 'rgba(255, 215, 110, 0.42)';
    ctx.lineWidth = idx === 1 ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Warm golden celestial sky gradient dome */
export function createCelestialSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#2e160a');     // Serene warm mahogany zenith
  grad.addColorStop(0.32, '#5c2c12');  // Imperial crimson-amber sky
  grad.addColorStop(0.52, '#b96c22');  // Radiant golden dusk/dawn band
  grad.addColorStop(0.66, '#f6c360');  // Luminous Buddha-light horizon
  grad.addColorStop(0.82, '#8b4d18');  // Warm ground bounce
  grad.addColorStop(1, '#2b1609');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Glowing floating merit rune sprite texture (e.g. Accept, Oral, SOTA, 必中) */
export function createMeritRuneTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 96);
  ctx.shadowColor = 'rgba(255, 210, 75, 0.95)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff5cc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 40px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillText(text, 128, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Imperial Golden Seal Face texture for the 33rd Heaven Summit Jade-Gold Seal */
export function createGoldenSealFaceTexture(line1 = '敕令', line2 = '必中'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#ffe48a');
  grad.addColorStop(0.5, '#d9a42e');
  grad.addColorStop(1, '#fff0b3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#9c241d';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, 192, 192);

  ctx.fillStyle = '#9c241d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 72px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.fillText(line1, 128, 92);
  ctx.fillText(line2, 128, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedurally sculpted 3D curved, cupped, pointed lotus petal BufferGeometry */
export function createLotusPetalGeometry(widthSegments = 16, heightSegments = 28): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const vertexCount = (widthSegments + 1) * (heightSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  let idx = 0;
  for (let y = 0; y <= heightSegments; y++) {
    const v = y / heightSegments; // 0 = base, 1 = pointed tip
    // Graceful pointed lotus silhouette: narrow base, lush belly at v~0.55, sharp elegant tip at v=1
    const widthProfile = Math.sin(Math.pow(v, 0.78) * Math.PI) * (0.35 + 0.65 * Math.sin(v * Math.PI));

    for (let x = 0; x <= widthSegments; x++) {
      const u = (x / widthSegments) * 2 - 1; // -1..1 across petal width

      const xPos = u * widthProfile * 1.15;
      // Longitudinal arch: curves outward from center then gracefully curls slightly upward at tip
      const zArch = Math.sin(v * Math.PI * 0.85) * 0.65 + Math.pow(v, 2.4) * 0.45;
      // Concave scoop/cupping: centerline bulges outward, edges curl inward toward flower center
      const cupping = (1.0 - u * u) * Math.sin(v * Math.PI) * 0.34;
      const zPos = zArch + cupping;
      const yPos = v * 3.1;

      positions[idx * 3] = xPos;
      positions[idx * 3 + 1] = yPos;
      positions[idx * 3 + 2] = zPos;

      uvs[idx * 2] = x / widthSegments;
      uvs[idx * 2 + 1] = v;
      idx++;
    }
  }

  for (let y = 0; y < heightSegments; y++) {
    for (let x = 0; x < widthSegments; x++) {
      const i0 = x + y * (widthSegments + 1);
      const i1 = x + 1 + y * (widthSegments + 1);
      const i2 = x + (y + 1) * (widthSegments + 1);
      const i3 = x + 1 + (y + 1) * (widthSegments + 1);
      indices.push(i0, i2, i1);
      indices.push(i1, i2, i3);
    }
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Delicate Dunhuang gilded-pink / pearl-gold lotus petal texture with fine veins */
export function createLotusPetalTexture(inner = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 512, 0, 0);
  if (inner) {
    grad.addColorStop(0, '#ffd470');    // Luminous golden base
    grad.addColorStop(0.45, '#fff4dc'); // Pure warm pearl ivory
    grad.addColorStop(0.82, '#ffd1b8'); // Soft lotus blush
    grad.addColorStop(1, '#ff8e8e');    // Delicate rosy-gold tip
  } else {
    grad.addColorStop(0, '#f5c056');    // Rich antique gold base
    grad.addColorStop(0.4, '#ffecd0');  // Warm cream-gold body
    grad.addColorStop(0.78, '#ffb8a8'); // Graceful lotus pink
    grad.addColorStop(1, '#f06e74');    // Crimson-blush tip
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle vertical lotus petal veins
  ctx.strokeStyle = 'rgba(255, 245, 215, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(128 + i * 6, 512);
    ctx.quadraticCurveTo(128 + i * 18, 256, 128 + i * 4, 0);
    ctx.stroke();
  }

  // Delicate golden rim shimmer near tip
  ctx.strokeStyle = 'rgba(255, 224, 130, 0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 508);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft radial glow sprite texture for lanterns, smoke & golden sparks */
export function createGlowSpriteTexture(
  innerColor = 'rgba(255, 242, 188, 1)',
  midColor = 'rgba(245, 196, 82, 0.48)',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, midColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
