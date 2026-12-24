import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createGlowSpriteTexture, createWoodTexture } from '../lib/textures3d';

export type DivinationPhase = 'idle' | 'shaking' | 'dropping' | 'revealed';

interface FortuneTube3DProps {
  phase: DivinationPhase;
  stickGradeLabel?: string; // e.g. "上上签"
  stickCodeLabel?: string;  // e.g. "第一签"
  onClickTube?: () => void;
}

/** Imperial Vermilion-and-Gold Front Medallion ("敕令 · 天命灵签") */
function createMedallionTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#961f17');
  bg.addColorStop(0.5, '#73140e');
  bg.addColorStop(1, '#540c07');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = '#f5cf64';
  ctx.lineWidth = 11;
  ctx.strokeRect(12, 12, 232, 488);
  ctx.strokeStyle = '#fff0b3';
  ctx.lineWidth = 3;
  ctx.strokeRect(27, 27, 202, 458);

  ctx.fillStyle = '#f5cf64';
  [
    [27, 27],
    [211, 27],
    [27, 467],
    [211, 467],
  ].forEach(([x, y]) => ctx.fillRect(x, y, 18, 18));

  ctx.fillStyle = '#ffeeb5';
  ctx.textAlign = 'center';
  ctx.font = '700 30px "Noto Serif SC", serif';
  ctx.fillText('敕 令', 128, 76);

  ctx.fillStyle = '#fff9e6';
  ctx.font = '700 92px "Ma Shan Zheng", "KaiTi", "Noto Serif SC", serif';
  ['天', '命', '灵', '签'].forEach((ch, idx) => {
    ctx.fillText(ch, 128, 172 + idx * 88);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Golden Eight-Trigrams (太极八卦星宿罗盘阵) Altar Halo Texture */
function createBaguaArrayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  const glow = ctx.createRadialGradient(cx, cy, 24, cx, cy, 250);
  glow.addColorStop(0, 'rgba(255, 230, 130, 0.55)');
  glow.addColorStop(0.55, 'rgba(240, 178, 52, 0.25)');
  glow.addColorStop(1, 'rgba(240, 178, 52, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255, 232, 145, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 230, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 152, 0, Math.PI * 2);
  ctx.stroke();

  const trigrams = ['☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷'];
  ctx.fillStyle = 'rgba(255, 242, 184, 0.95)';
  ctx.font = '700 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 180, cy + Math.sin(a) * 180);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(trigrams[i], 0, 0);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 224, 128, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 95, cy + Math.sin(a) * 95);
    ctx.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Dynamic Calligraphy Engraved directly onto the Chosen 3D Bamboo/Gold Destiny Slip */
function paintHeroStickTexture(
  canvas: HTMLCanvasElement,
  gradeLabel: string,
  codeLabel: string,
) {
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width;
  const H = canvas.height;

  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#fff3bf');
  g.addColorStop(0.35, '#f2ca63');
  g.addColorStop(0.7, '#dfa737');
  g.addColorStop(1, '#ffefb5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#b8251b';
  ctx.fillRect(0, 0, W, 96);
  ctx.fillStyle = '#ffe899';
  ctx.fillRect(0, 94, W, 8);

  ctx.strokeStyle = '#991e14';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 112, W - 20, H - 126);

  ctx.fillStyle = '#fff6dc';
  ctx.textAlign = 'center';
  ctx.font = '800 38px "Noto Serif SC", serif';
  ctx.fillText('敕', W / 2, 62);

  const gradeChars = Array.from(gradeLabel.slice(0, 3));
  ctx.fillStyle = '#9e1c12';
  ctx.font = '900 46px "Noto Serif SC", "KaiTi", serif';
  gradeChars.forEach((ch, idx) => {
    ctx.fillText(ch, W / 2, 184 + idx * 62);
  });

  const cleanCode = codeLabel.split('·').pop()?.trim() || '灵签';
  const codeChars = Array.from(cleanCode.slice(0, 4));
  ctx.fillStyle = '#4a1d05';
  ctx.font = '700 30px "Noto Serif SC", serif';
  codeChars.forEach((ch, idx) => {
    ctx.fillText(ch, W / 2, 382 + idx * 38);
  });
}

export function FortuneTube3D({
  phase,
  stickGradeLabel = '上上签',
  stickCodeLabel = '第一签',
  onClickTube,
}: FortuneTube3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const phaseRef = useRef<DivinationPhase>(phase);
  const prevPhaseRef = useRef<DivinationPhase>(phase);
  phaseRef.current = phase;

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroTextureRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    if (!heroCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 560;
      heroCanvasRef.current = c;
    }
    paintHeroStickTexture(heroCanvasRef.current, stickGradeLabel, stickCodeLabel);
    if (heroTextureRef.current) {
      heroTextureRef.current.needsUpdate = true;
    }
  }, [phase, stickGradeLabel, stickCodeLabel]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const getSize = () => ({
      w: Math.max(1, container.clientWidth),
      h: Math.max(1, container.clientHeight),
    });
    const { w, h } = getSize();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 50);
    camera.position.set(0, 2.15, 6.35);
    camera.lookAt(0, 0.42, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglUnavailable(true);
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.background = 'transparent';
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.52;
    container.appendChild(renderer.domElement);

    // Warm Golden Sanctuary Lighting
    scene.add(new THREE.HemisphereLight('#fff7dc', '#9a541a', 1.5));
    const keyLight = new THREE.DirectionalLight('#ffecad', 2.75);
    keyLight.position.set(4, 7, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#ffc46b', 1.8);
    rimLight.position.set(-5, 4.5, -3.5);
    scene.add(rimLight);

    const altarPointLight = new THREE.PointLight('#ffdf78', 3.4, 14);
    altarPointLight.position.set(0, -1.05, 2.6);
    scene.add(altarPointLight);

    // =========================================================================
    // 1. SACRED ROTATING EIGHT-TRIGRAMS ALTAR BASE
    // =========================================================================
    const altarGroup = new THREE.Group();
    altarGroup.position.y = -1.34;
    scene.add(altarGroup);

    const baguaMat = new THREE.MeshBasicMaterial({
      map: createBaguaArrayTexture(),
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const baguaDisc = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), baguaMat);
    baguaDisc.rotation.x = -Math.PI / 2;
    altarGroup.add(baguaDisc);

    const pedestalGoldMat = new THREE.MeshStandardMaterial({
      color: '#e5bc4c',
      metalness: 0.88,
      roughness: 0.2,
      emissive: '#4d3206',
      emissiveIntensity: 0.3,
    });
    const lotusPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.36, 0.22, 32),
      pedestalGoldMat,
    );
    lotusPlinth.position.y = 0.08;
    altarGroup.add(lotusPlinth);

    // =========================================================================
    // 2. IMPERIAL ROSEWOOD & CLOISONNÉ-GOLD FORTUNE CYLINDER
    // =========================================================================
    const rig = new THREE.Group();
    scene.add(rig);

    const woodTex = createWoodTexture('#542010', '#2b0d05', '#7d381e');
    const tubeMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.3,
      metalness: 0.2,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: '#1c0a05',
      roughness: 0.85,
      side: THREE.BackSide,
    });

    const outerCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.97, 0.86, 2.52, 48, 1, true),
      tubeMat,
    );
    outerCyl.position.y = 0.16;
    rig.add(outerCyl);

    const innerCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.76, 2.48, 36, 1, true),
      innerMat,
    );
    innerCyl.position.y = 0.16;
    rig.add(innerCyl);

    const baseCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 1.05, 0.28, 48),
      pedestalGoldMat,
    );
    baseCap.position.y = -1.12;
    rig.add(baseCap);

    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.085, 18, 48), pedestalGoldMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 1.42;
    rig.add(topRim);

    const upperBand = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.036, 12, 48), pedestalGoldMat);
    upperBand.rotation.x = Math.PI / 2;
    upperBand.position.y = 1.04;
    rig.add(upperBand);

    const lowerBand = new THREE.Mesh(new THREE.TorusGeometry(0.89, 0.036, 12, 48), pedestalGoldMat);
    lowerBand.rotation.x = Math.PI / 2;
    lowerBand.position.y = -0.72;
    rig.add(lowerBand);

    [-1, 1].forEach((dir) => {
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), pedestalGoldMat);
      boss.scale.set(0.55, 1, 1);
      boss.position.set(dir * 0.96, 0.42, 0);
      rig.add(boss);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.034, 12, 28), pedestalGoldMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(dir * 1.03, 0.25, 0);
      rig.add(ring);
    });

    const plaqueGeo = new THREE.CylinderGeometry(0.99, 0.91, 1.48, 28, 1, true, -0.46, 0.92);
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: createMedallionTexture(),
      roughness: 0.32,
      metalness: 0.28,
    });
    const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaqueMesh.position.y = 0.16;
    rig.add(plaqueMesh);

    // =========================================================================
    // 3. AUTHENTIC DENSE BUNDLE OF 42 SLENDER BAMBOO STICKS INSIDE THE TUBE
    // =========================================================================
    const bambooTexA = createWoodTexture('#e5c88c', '#bc9552', '#f7e4b6');
    const bambooTexB = createWoodTexture('#d8b675', '#aa8240', '#edd39e');
    const stickMatA = new THREE.MeshStandardMaterial({ map: bambooTexA, roughness: 0.44 });
    const stickMatB = new THREE.MeshStandardMaterial({ map: bambooTexB, roughness: 0.47 });
    const redTipMat = new THREE.MeshStandardMaterial({
      color: '#c93429',
      roughness: 0.32,
      emissive: '#4d0f0a',
      emissiveIntensity: 0.24,
    });

    interface StickMeta {
      group: THREE.Group;
      baseX: number;
      baseY: number;
      baseZ: number;
      baseTiltX: number;
      baseTiltZ: number;
      jitterSeed: number;
      slideGain: number;
    }

    const sticks: StickMeta[] = [];
    // 3 concentric packed rings: 6 + 14 + 22 = 42 slender flat bamboo sticks!
    const ringDefs = [
      { count: 6, radius: 0.16, tilt: 0.04 },
      { count: 14, radius: 0.38, tilt: 0.085 },
      { count: 22, radius: 0.61, tilt: 0.135 },
    ];

    let stickIdx = 0;
    ringDefs.forEach((rd, rIdx) => {
      for (let j = 0; j < rd.count; j++) {
        const i = stickIdx++;
        const stickGroup = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.088, 2.74, 0.028),
          i % 2 === 0 ? stickMatA : stickMatB,
        );
        stickGroup.add(body);

        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.32, 0.032), redTipMat);
        tip.position.y = 1.22;
        stickGroup.add(tip);

        const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.038, 0.034), pedestalGoldMat);
        goldBand.position.y = 1.05;
        stickGroup.add(goldBand);

        const angle = (j / rd.count) * Math.PI * 2 + rIdx * 0.41 + ((i % 3) - 1) * 0.04;
        const rad = rd.radius + ((i % 5) - 2) * 0.018;
        const sx = Math.cos(angle) * rad;
        const sz = Math.sin(angle) * rad;
        const baseY = 0.72 + (i % 5) * 0.045;
        const baseTiltX = Math.sin(angle) * rd.tilt;
        const baseTiltZ = -Math.cos(angle) * rd.tilt;

        stickGroup.position.set(sx, baseY, sz);
        stickGroup.rotation.set(baseTiltX, angle, baseTiltZ);
        rig.add(stickGroup);

        sticks.push({
          group: stickGroup,
          baseX: sx,
          baseY,
          baseZ: sz,
          baseTiltX,
          baseTiltZ,
          jitterSeed: i * 1.37,
          slideGain: 0.78 + (i % 7) * 0.065,
        });
      }
    });

    // Dedicated "Lead Stick" inside `rig` that visibly ratchets out step-by-step during the 5 wrist shakes!
    const inTubeLeadStick = new THREE.Group();
    const leadBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.82, 0.036), pedestalGoldMat);
    inTubeLeadStick.add(leadBody);
    const leadTip = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.36, 0.04), redTipMat);
    leadTip.position.y = 1.24;
    inTubeLeadStick.add(leadTip);
    inTubeLeadStick.position.set(0.28, 0.78, 0.34);
    inTubeLeadStick.rotation.set(0.09, 0.55, -0.08);
    rig.add(inTubeLeadStick);

    // =========================================================================
    // 4. WORLD-SPACE CHOSEN GOLDEN DESTINY SLIP (滑脱掉落在案 -> 悬停立起显字)
    // =========================================================================
    if (!heroCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 560;
      heroCanvasRef.current = c;
      paintHeroStickTexture(c, stickGradeLabel, stickCodeLabel);
    }
    const heroFaceTex = new THREE.CanvasTexture(heroCanvasRef.current);
    heroFaceTex.colorSpace = THREE.SRGBColorSpace;
    heroTextureRef.current = heroFaceTex;

    const heroFaceMat = new THREE.MeshStandardMaterial({
      map: heroFaceTex,
      metalness: 0.42,
      roughness: 0.24,
      emissive: '#6e4708',
      emissiveIntensity: 0.28,
    });
    const heroSideMat = new THREE.MeshStandardMaterial({
      color: '#f5cc5c',
      metalness: 0.85,
      roughness: 0.2,
      emissive: '#78500a',
      emissiveIntensity: 0.35,
    });

    const heroStick = new THREE.Group();
    const heroMesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.48, 0.055), [
      heroSideMat,
      heroSideMat,
      heroSideMat,
      heroSideMat,
      heroFaceMat,
      heroFaceMat,
    ]);
    heroStick.add(heroMesh);

    const glowTex = createGlowSpriteTexture('rgba(255,240,175,1)', 'rgba(235,172,42,0.48)');
    const heroHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    heroHalo.scale.set(2.8, 3.3, 1);
    heroHalo.position.z = -0.08;
    heroStick.add(heroHalo);

    heroStick.visible = false;
    scene.add(heroStick);

    // Subtle sacred golden light motes rising around the altar
    const sparks: { sprite: THREE.Sprite; angle: number; radius: number; y: number; speed: number }[] = [];
    for (let i = 0; i < 28; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const scale = 0.12 + (i % 4) * 0.05;
      sp.scale.set(scale, scale, 1);
      scene.add(sp);
      sparks.push({
        sprite: sp,
        angle: (i / 28) * Math.PI * 2,
        radius: 0.85 + (i % 5) * 0.24,
        y: -1.1 + (i / 28) * 3.2,
        speed: 0.02 + (i % 4) * 0.008,
      });
    }

    // Pointer Drag-to-Orbit + Click-to-Draw
    let isDragging = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let userYaw = 0;

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      userYaw += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = (e: PointerEvent) => {
      if (!isDragging) return;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      isDragging = false;
      if (dist < 6 && onClickTube) {
        onClickTube();
      }
    };

    renderer.domElement.style.cursor = 'pointer';
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const resizeObserver = new ResizeObserver(() => {
      const { w: nw, h: nh } = getSize();
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObserver.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();
    let phaseTime = 0;

    // Steady ~38° temple divination tilt angles (mouth inclined forward & right toward the scroll, NEVER dice-cup wagging!)
    const TILT_X = 0.52;  // ~30° forward toward user
    const TILT_Z = -0.34; // ~19.5° rightward tilt (combined ~36-38° true spatial tilt)
    // Unit vector of the tilted cylinder's upward mouth axis in world space
    const tiltAxis = new THREE.Vector3(
      -Math.sin(TILT_Z) * Math.cos(TILT_X),
      Math.cos(TILT_X) * Math.cos(TILT_Z),
      Math.sin(TILT_X),
    ).normalize();

    const animate = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const currentPhase = phaseRef.current;

      if (currentPhase !== prevPhaseRef.current) {
        phaseTime = 0;
        prevPhaseRef.current = currentPhase;
      } else {
        phaseTime += dt;
      }

      if (currentPhase === 'shaking') {
        // =====================================================================
        // AUTHENTIC TEMPLE FORTUNE-CYLINDER SHAKING MECHANICS (双手端筒稳倾 38° + 五次顺轴抖腕):
        // - 0.00s..0.26s: Smoothly lift cylinder & incline steadily to ~38°
        // - 0.26s..2.06s: 5 rhythmic axial wrist shakes (period = 0.36s, locked 1:1 to audio!)
        //   All 42 sticks slide coherently along the tilted cylinder bore with inertial lag,
        //   while ONE lead stick ratchets progressively further out on shakes 1 -> 2 -> 3 -> 4 -> 5!
        // =====================================================================
        baguaDisc.rotation.z += 0.032;
        baguaMat.opacity = 0.92;
        heroStick.visible = false;
        inTubeLeadStick.visible = true;

        const tiltBlend = Math.min(1, phaseTime / 0.24);
        const smoothTilt = 1 - Math.pow(1 - tiltBlend, 3);

        let axialThrust = 0;
        let bundleSlide = 0;
        let wristMicroNod = 0;
        let leadRatchet = 0;

        if (phaseTime >= 0.26) {
          const shakeT = phaseTime - 0.26;
          const period = 0.36;
          const cycleIdx = Math.min(4, Math.floor(shakeT / period));
          const u = Math.min(1, (shakeT - cycleIdx * period) / period); // 0..1 within current wrist shake

          // Wrist moves cylinder forward-upward along tilted axis, then catches back
          axialThrust = Math.sin(u * Math.PI * 2) * 0.24;
          wristMicroNod = Math.sin(u * Math.PI * 2) * 0.038; // Subtle 2° wrist flex ONLY (zero wild wagging!)

          // Stick bundle lags behind wrist catch by ~55ms -> slides forward out of mouth as cylinder pulls back!
          const uLag = (u - 0.16 + 1) % 1;
          bundleSlide = Math.max(0, Math.sin(uLag * Math.PI * 1.35)) * 0.44;

          // Progressive frictional ratcheting of the ONE chosen stick across the 5 wrist shakes!
          const completedBase = cycleIdx * 0.27;
          const stepGain = Math.pow(Math.sin(Math.min(1, u * 1.25) * (Math.PI / 2)), 1.4) * 0.27;
          leadRatchet = completedBase + stepGain; // Reaches +1.35 units past the bundle by Shake #5!
        }

        // Steady respectful 38° tilt + pure axial translation along `tiltAxis`
        rig.rotation.x = smoothTilt * (TILT_X + wristMicroNod);
        rig.rotation.z = smoothTilt * (TILT_Z - wristMicroNod * 0.5);
        rig.rotation.y = smoothTilt * 0.18;

        rig.position.set(
          tiltAxis.x * axialThrust,
          0.24 * smoothTilt + tiltAxis.y * axialThrust,
          tiltAxis.z * axialThrust,
        );

        // Entire bundle leans gently toward the lower lip of the tilted cylinder & slides coherently along local Y
        sticks.forEach((s) => {
          const chatter =
            phaseTime >= 0.26 ? Math.sin(phaseTime * 26 + s.jitterSeed) * 0.035 : 0;
          s.group.position.y = s.baseY + bundleSlide * s.slideGain + chatter;
          // Gravity pulls sticks slightly toward the lower tilted wall (+Z / +X in local space)
          s.group.position.x = s.baseX + smoothTilt * 0.055;
          s.group.position.z = s.baseZ + smoothTilt * 0.075;
        });

        // The ONE chosen stick visibly works its way higher and higher out of the tilted mouth!
        inTubeLeadStick.position.set(
          0.26 + smoothTilt * 0.12,
          0.82 + bundleSlide * 0.55 + leadRatchet,
          0.34 + smoothTilt * 0.14,
        );
        // Slight lean over the lower rim on Shake #5 right before slipping free
        inTubeLeadStick.rotation.set(
          0.09 + Math.max(0, leadRatchet - 0.85) * 0.45,
          0.55,
          -0.08 - Math.max(0, leadRatchet - 0.85) * 0.35,
        );

        sparks.forEach((sp) => {
          sp.angle += 0.035;
          sp.y += sp.speed * 1.3;
          if (sp.y > 2.5) sp.y = -1.1;
          sp.sprite.position.set(
            Math.cos(sp.angle) * sp.radius,
            sp.y,
            Math.sin(sp.angle) * sp.radius,
          );
          (sp.sprite.material as THREE.SpriteMaterial).opacity = 0.55;
        });
      } else if (currentPhase === 'dropping') {
        // =====================================================================
        // NATURAL SLIP-OUT & TABLE BOUNCE ("啪—嗒·嗒" 2.06s..2.66s -> local 0..0.60s):
        // - The protruding lead stick tips over the tilted lower rim, slides free,
        //   falls onto the foreground altar table, and bounces twice gently on the wood!
        // - Meanwhile the hands smoothly return the fortune cylinder upright onto its pedestal.
        // =====================================================================
        inTubeLeadStick.visible = false;
        heroStick.visible = true;
        baguaDisc.rotation.z += 0.025;

        // Smoothly return cylinder upright onto the lotus plinth
        rig.rotation.x += (0.06 - rig.rotation.x) * 0.14;
        rig.rotation.z += (0 - rig.rotation.z) * 0.14;
        rig.rotation.y += (0 - rig.rotation.y) * 0.14;
        rig.position.lerp(new THREE.Vector3(0, 0, 0), 0.15);

        sticks.forEach((s) => {
          s.group.position.y += (s.baseY - s.group.position.y) * 0.18;
          s.group.position.x += (s.baseX - s.group.position.x) * 0.18;
          s.group.position.z += (s.baseZ - s.group.position.z) * 0.18;
        });

        // Trajectory from tilted cylinder mouth (x=0.85, y=1.35, z=1.05) -> landing flat on foreground altar (y=-1.02, z=1.72)
        const dropDur = 0.56;
        const p = Math.min(1, phaseTime / dropDur);

        // Piecewise physical drop + 2 damped wooden bounces matching audio hits at 2.155s, 2.242s, 2.298s!
        let stickY = -1.02;
        let pitchX = Math.PI * 0.48; // lying nearly flat on the altar table
        let rollZ = -0.32;

        if (p < 0.24) {
          // Falling out over the tilted rim
          const u = p / 0.24;
          stickY = 1.32 - u * u * 2.34;
          pitchX = 0.65 + u * (Math.PI * 0.48 - 0.65);
          rollZ = -0.45 + u * 0.13;
        } else if (p < 0.46) {
          // 1st wooden table bounce ("啪 -> 嗒")
          const u = (p - 0.24) / 0.22;
          stickY = -1.02 + Math.sin(u * Math.PI) * 0.26;
          pitchX = Math.PI * 0.48 - Math.sin(u * Math.PI) * 0.1;
        } else if (p < 0.64) {
          // 2nd damped bounce ("嗒")
          const u = (p - 0.46) / 0.18;
          stickY = -1.02 + Math.sin(u * Math.PI) * 0.09;
        }

        const slideX = 0.82 * (1 - Math.min(1, p * 1.1)) + 0.22;
        const slideZ = 1.05 + Math.min(1, p * 1.3) * 0.72;

        heroStick.position.set(slideX, stickY, slideZ);
        heroStick.rotation.set(pitchX, 0.15, rollZ);
        heroStick.scale.setScalar(0.88);
        (heroHalo.material as THREE.SpriteMaterial).opacity = 0.35 + p * 0.45;
      } else if (currentPhase === 'revealed') {
        // =====================================================================
        // DIVINE PRESENTATION: The fallen stick rises smoothly from the altar table
        // upright before the cylinder so the user can read the engraved calligraphy!
        // =====================================================================
        inTubeLeadStick.visible = false;
        heroStick.visible = true;
        baguaDisc.rotation.z += 0.01;
        baguaMat.opacity += (0.82 - baguaMat.opacity) * 0.08;

        rig.rotation.x += (0.06 - rig.rotation.x) * 0.12;
        rig.rotation.z += (0 - rig.rotation.z) * 0.12;
        rig.position.y += (Math.sin(t * 1.6) * 0.04 - rig.position.y) * 0.1;
        rig.position.x += (0 - rig.position.x) * 0.12;
        rig.position.z += (0 - rig.position.z) * 0.12;
        if (!isDragging) userYaw += 0.003;
        rig.rotation.y = userYaw;

        sticks.forEach((s) => {
          s.group.position.y += (s.baseY - s.group.position.y) * 0.14;
          s.group.position.x += (s.baseX - s.group.position.x) * 0.14;
          s.group.position.z += (s.baseZ - s.group.position.z) * 0.14;
        });

        const riseP = Math.min(1, phaseTime / 0.52);
        const ease = 1 - Math.pow(1 - riseP, 3);

        heroStick.position.x += (0 - heroStick.position.x) * 0.14;
        heroStick.position.y =
          -1.02 * (1 - ease) + (1.36 + Math.sin(t * 2.3) * 0.06) * ease;
        heroStick.position.z += (1.32 - heroStick.position.z) * 0.14;
        heroStick.rotation.x += (0 - heroStick.rotation.x) * 0.14;
        heroStick.rotation.z += (0 - heroStick.rotation.z) * 0.14;
        heroStick.rotation.y = Math.sin(t * 1.1) * 0.14 * ease;
        heroStick.scale.setScalar(0.88 + ease * 0.14);
        (heroHalo.material as THREE.SpriteMaterial).opacity = 0.72 + Math.sin(t * 3) * 0.14;

        sparks.forEach((sp) => {
          sp.angle += 0.015;
          sp.y += sp.speed * 0.6;
          if (sp.y > 2.5) sp.y = -1.1;
          sp.sprite.position.set(
            Math.cos(sp.angle) * sp.radius,
            sp.y,
            Math.sin(sp.angle) * sp.radius,
          );
          (sp.sprite.material as THREE.SpriteMaterial).opacity +=
            (0.28 - (sp.sprite.material as THREE.SpriteMaterial).opacity) * 0.1;
        });
      } else {
        // IDLE state
        inTubeLeadStick.visible = true;
        inTubeLeadStick.position.set(0.26, 0.78, 0.32);
        inTubeLeadStick.rotation.set(0.09, 0.55, -0.08);
        heroStick.visible = false;

        baguaDisc.rotation.z += 0.008;
        baguaMat.opacity += (0.72 - baguaMat.opacity) * 0.08;

        rig.rotation.z += (0 - rig.rotation.z) * 0.12;
        rig.rotation.x += (0.06 - rig.rotation.x) * 0.12;
        rig.position.x += (0 - rig.position.x) * 0.12;
        rig.position.z += (0 - rig.position.z) * 0.12;
        rig.position.y += (Math.sin(t * 1.6) * 0.05 - rig.position.y) * 0.1;
        if (!isDragging) {
          userYaw += 0.0045;
        }
        rig.rotation.y = userYaw;

        sticks.forEach((s) => {
          s.group.position.y += (s.baseY - s.group.position.y) * 0.12;
          s.group.position.x += (s.baseX - s.group.position.x) * 0.12;
          s.group.position.z += (s.baseZ - s.group.position.z) * 0.12;
        });

        sparks.forEach((sp) => {
          (sp.sprite.material as THREE.SpriteMaterial).opacity *= 0.9;
        });
      }

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      cancelAnimationFrame(animId);
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);

      // Properly release all owned Three.js geometries, materials & textures
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      const disposedTexs = new Set<THREE.Texture>();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
          disposedGeos.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : mesh.material
            ? [mesh.material]
            : [];
        for (const mat of mats) {
          if (disposedMats.has(mat)) continue;
          disposedMats.add(mat);
          const std = mat as THREE.MeshStandardMaterial;
          if (std.map && !disposedTexs.has(std.map)) {
            disposedTexs.add(std.map);
            std.map.dispose();
          }
          mat.dispose();
        }
      });

      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onClickTube]);

  if (webglUnavailable) {
    return (
      <div className="flex h-[265px] w-full flex-col items-center justify-center sm:h-[295px]">
        <button
          type="button"
          onClick={onClickTube}
          className="group flex flex-col items-center justify-center rounded-3xl border-2 border-[#ffe28a]/65 bg-gradient-to-b from-[#6e1c13] via-[#4a120b] to-[#2e0b06] px-8 py-6 text-center shadow-[0_14px_32px_rgba(0,0,0,0.55)] transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#ffe899] cursor-pointer"
        >
          <span className="font-calligraphy text-3xl text-[#ffe89e]">敕令 · 灵签筒</span>
          <span className="mt-2 rounded-full border border-[#ffe899]/55 bg-[#9e2318] px-3.5 py-1 text-xs font-bold text-[#fff8e8]">
            {phase === 'shaking' || phase === 'dropping'
              ? '诚心摇签感应中...'
              : `${stickCodeLabel} · ${stickGradeLabel}（点击求签）`}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      role="button"
      tabIndex={0}
      aria-label="紫檀鎏金 3D 签筒，点击或按回车键摇签问卜"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClickTube?.();
        }
      }}
      className="h-[265px] w-full focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-[#ffe899] sm:h-[295px]"
      title="拖拽可 360° 赏玩紫檀鎏金签筒，点击立即摇签问卜"
    />
  );
}

export default FortuneTube3D;
