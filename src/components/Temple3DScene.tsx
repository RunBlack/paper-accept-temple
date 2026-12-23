import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CONFERENCE_SHRINES, JOURNAL_SHRINES, SHRINES } from '../data/shrines';
import {
  createBuddhaHaloTexture,
  createCelestialSkyTexture,
  createFloorMandalaTexture,
  createGlowSpriteTexture,
  createGoldenSealFaceTexture,
  createLotusPetalGeometry,
  createLotusPetalTexture,
  createMeritRuneTexture,
  createPlaqueTexture,
} from '../lib/textures3d';
import type { Shrine } from '../types';

interface Temple3DSceneProps {
  selectedShrine: Shrine;
  shrineCounts: Record<string, number>;
  onSelectShrine: (shrine: Shrine) => void;
  onEnterShrine: (shrine: Shrine) => void;
  focusedMode: boolean;
}

interface FrontalPavilion {
  shrine: Shrine;
  plaque: THREE.Sprite;
  haloSprite: THREE.Sprite;
  baseScaleX: number;
  baseScaleY: number;
}

/**
 * Compute exact symmetrical frontal terrace coordinates for 33 tiers:
 * - Tiers 1..30  -> Rows 0..9 (3 columns per row)
 * - Tiers 31..32 -> Row 10 (2 sub-peak columns)
 * - Tier 33      -> Row 11 (1 supreme crown peak)
 */
function getTerraceSlot(idx: number, wingCenterX: number): { x: number; y: number; z: number; row: number } {
  const colSpacing = 4.65;
  const rowSpacing = 1.66;
  const baseY = 1.95;

  if (idx < 30) {
    const row = Math.floor(idx / 3);
    const col = idx % 3; // 0, 1, 2
    const x = wingCenterX + (col - 1) * colSpacing;
    const y = baseY + row * rowSpacing;
    const z = -row * 0.14;
    return { x, y, z, row };
  }
  if (idx < 32) {
    const row = 10;
    const col = idx - 30; // 0, 1
    const x = wingCenterX + (col - 0.5) * (colSpacing * 1.05);
    const y = baseY + row * rowSpacing + 0.12;
    const z = -row * 0.14;
    return { x, y, z, row };
  }
  const row = 11;
  return {
    x: wingCenterX,
    y: baseY + row * rowSpacing + 0.35,
    z: -row * 0.14,
    row,
  };
}

export function Temple3DScene({
  selectedShrine,
  shrineCounts,
  onSelectShrine,
  onEnterShrine,
  focusedMode,
}: Temple3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredShrine, setHoveredShrine] = useState<Shrine | null>(null);

  const selectedIdRef = useRef(selectedShrine.id);
  selectedIdRef.current = selectedShrine.id;

  const focusedModeRef = useRef(focusedMode);
  focusedModeRef.current = focusedMode;

  const onSelectRef = useRef(onSelectShrine);
  onSelectRef.current = onSelectShrine;

  const onEnterRef = useRef(onEnterShrine);
  onEnterRef.current = onEnterShrine;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#4b280e', 0.0065);

    // Radiant Golden Celestial Sky Backdrop
    const skyTex = createCelestialSkyTexture();
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(150, 32, 24),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
    );
    skyDome.position.set(0, 14, 0);
    scene.add(skyDome);

    // LOCKED Symmetrical Frontal Camera (主界面固定庄严正视视角，不旋转不晃动)
    const camera = new THREE.PerspectiveCamera(
      41,
      container.clientWidth / container.clientHeight,
      0.1,
      240,
    );
    const updateCameraFraming = () => {
      const aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.aspect = aspect;
      const dist = aspect < 1.45 ? 52 : aspect < 1.65 ? 46.5 : 43.5;
      camera.position.set(0, 13.8, dist);
      camera.lookAt(0, 13.8, 0);
      camera.updateProjectionMatrix();
    };
    updateCameraFraming();

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.42;
    container.appendChild(renderer.domElement);

    // Warm Golden Buddha-Light Illumination
    scene.add(new THREE.HemisphereLight('#fff6d6', '#9a541a', 1.6));
    const sunLight = new THREE.DirectionalLight('#ffe8a3', 2.35);
    sunLight.position.set(10, 42, 32);
    scene.add(sunLight);

    const warmFill = new THREE.DirectionalLight('#ffc068', 1.15);
    warmFill.position.set(-14, 20, 18);
    scene.add(warmFill);

    // Sacred Ground Mandala Plaza
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(46, 64),
      new THREE.MeshStandardMaterial({
        map: createFloorMandalaTexture(),
        roughness: 0.36,
        metalness: 0.28,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.1;
    scene.add(floor);

    // Shared Palace Architectural Materials
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#f5cc58',
      metalness: 0.86,
      roughness: 0.2,
      emissive: '#8c5d0b',
      emissiveIntensity: 0.4,
    });
    const terraceStoneMat = new THREE.MeshStandardMaterial({
      color: '#5c3a1e',
      metalness: 0.22,
      roughness: 0.44,
    });
    const confRoofMat = new THREE.MeshStandardMaterial({
      color: '#d99c2b',
      metalness: 0.7,
      roughness: 0.25,
      emissive: '#593607',
      emissiveIntensity: 0.28,
    });
    const jourRoofMat = new THREE.MeshStandardMaterial({
      color: '#c9a444',
      metalness: 0.72,
      roughness: 0.24,
      emissive: '#4d390a',
      emissiveIntensity: 0.28,
    });
    const confPillarMat = new THREE.MeshStandardMaterial({
      color: '#b82e24',
      roughness: 0.38,
    });
    const jourPillarMat = new THREE.MeshStandardMaterial({
      color: '#28725b',
      roughness: 0.36,
      metalness: 0.22,
    });

    const summitY = 19.6;

    // =========================================================================
    // 1. CENTER AXIS: Buddha-Light Merit Pillar + Summit Blooming Lotus & Seal
    // =========================================================================
    const godRayMat = new THREE.MeshBasicMaterial({
      color: '#ffdf85',
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const centralPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.95, 3.2, 29, 32, 1, true),
      godRayMat,
    );
    centralPillar.position.set(0, 14.0, -2.5);
    scene.add(centralPillar);

    // Summit Rotating Buddha Halo behind Lotus
    const summitHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createBuddhaHaloTexture(),
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    summitHalo.position.set(0, summitY + 2.4, -6.5);
    summitHalo.scale.set(16.5, 16.5, 1);
    scene.add(summitHalo);

    // 3D Sculpted 3-Layer Blooming Lotus + Rotating Imperial "敕令·必中" Gold Seal
    const summitSanctum = new THREE.Group();
    summitSanctum.position.set(0, summitY + 1.1, -1.5);
    summitSanctum.scale.setScalar(0.72);

    const lotusGroup = new THREE.Group();
    lotusGroup.position.y = -2.1;
    const petalGeo = createLotusPetalGeometry(16, 28);
    const outerPetalMat = new THREE.MeshStandardMaterial({
      map: createLotusPetalTexture(false),
      emissive: '#7a3510',
      emissiveIntensity: 0.34,
      roughness: 0.3,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });
    const innerPetalMat = new THREE.MeshStandardMaterial({
      map: createLotusPetalTexture(true),
      emissive: '#a66318',
      emissiveIntensity: 0.42,
      roughness: 0.26,
      metalness: 0.22,
      side: THREE.DoubleSide,
    });

    [
      { count: 6, radius: 0.65, tilt: 0.34, scale: 0.86, y: 0.25, phase: 0, mat: innerPetalMat },
      { count: 9, radius: 1.05, tilt: 0.72, scale: 1.08, y: 0.1, phase: Math.PI / 9, mat: outerPetalMat },
      { count: 12, radius: 1.35, tilt: 1.12, scale: 1.28, y: -0.05, phase: 0, mat: outerPetalMat },
    ].forEach((layer) => {
      for (let i = 0; i < layer.count; i++) {
        const angle = (i / layer.count) * Math.PI * 2 + layer.phase;
        const pivot = new THREE.Group();
        pivot.position.set(Math.cos(angle) * layer.radius, layer.y, Math.sin(angle) * layer.radius);
        pivot.rotation.y = -angle + Math.PI / 2;

        const petal = new THREE.Mesh(petalGeo, layer.mat);
        petal.rotation.x = layer.tilt;
        petal.scale.setScalar(layer.scale);
        pivot.add(petal);
        lotusGroup.add(pivot);
      }
    });
    const lotusPod = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.72, 0.55, 24), goldMat);
    lotusPod.position.y = 0.28;
    lotusGroup.add(lotusPod);
    summitSanctum.add(lotusGroup);

    const sealFaceA = createGoldenSealFaceTexture('敕令', '必中');
    const sealFaceB = createGoldenSealFaceTexture('学术', '飞升');
    const sealMats = [
      new THREE.MeshStandardMaterial({ map: sealFaceA, metalness: 0.65, roughness: 0.22 }),
      new THREE.MeshStandardMaterial({ map: sealFaceB, metalness: 0.65, roughness: 0.22 }),
      goldMat,
      goldMat,
      new THREE.MeshStandardMaterial({ map: sealFaceA, metalness: 0.65, roughness: 0.22 }),
      new THREE.MeshStandardMaterial({ map: sealFaceB, metalness: 0.65, roughness: 0.22 }),
    ];
    const imperialSeal = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.7, 2.7), sealMats);
    imperialSeal.position.y = 1.25;
    summitSanctum.add(imperialSeal);
    scene.add(summitSanctum);

    // Rising Golden Merit Runes inside the Central Light Corridor
    const runeWords = ['Accept', 'Oral', 'SOTA', 'Strong Accept', 'Minor Rev.', 'No OOM', 'Best Paper', '顺利毕业'];
    const runeTextures = runeWords.map((w) => createMeritRuneTexture(w));
    const meritRunes: { sprite: THREE.Sprite; speed: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: runeTextures[i % runeTextures.length],
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      sp.position.set(((i % 3) - 1) * 0.95, 7.2 + (i / 12) * 11.5, -1.8);
      sp.scale.set(2.4, 0.9, 1);
      scene.add(sp);
      meritRunes.push({ sprite: sp, speed: 0.015 + (i % 3) * 0.005 });
    }

    // =========================================================================
    // 2. BOTTOM CENTER: Museum-Grade Grand Paper Incense Censer (万卷论文大香炉)
    // =========================================================================
    const plazaCenser = new THREE.Group();
    plazaCenser.position.set(0, 1.55, 3.2);

    const censerDais = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.55, 16), terraceStoneMat);
    censerDais.position.y = 0.1;
    plazaCenser.add(censerDais);

    const censerDaisRim = new THREE.Mesh(new THREE.TorusGeometry(3.24, 0.09, 12, 48), goldMat);
    censerDaisRim.rotation.x = Math.PI / 2;
    censerDaisRim.position.y = 0.38;
    plazaCenser.add(censerDaisRim);

    const texLoader = new THREE.TextureLoader();
    const censerTex = texLoader.load(`${import.meta.env.BASE_URL}censer-bronze.png`);
    censerTex.colorSpace = THREE.SRGBColorSpace;
    const censerSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: censerTex, transparent: true, depthWrite: false }),
    );
    censerSprite.position.set(0, 3.1, 0);
    censerSprite.scale.set(5.8, 5.8, 1);
    censerSprite.renderOrder = 5;
    plazaCenser.add(censerSprite);

    // 3 Mountain-Shaped Golden Incense Sticks (Center Tall, Sides Lower)
    const plazaEmberMat = new THREE.MeshBasicMaterial({ color: '#ff7b29' });
    const plazaStickSpecs = [
      { x: -0.62, h: 2.35 },
      { x: 0.0, h: 3.1 },
      { x: 0.62, h: 2.35 },
    ];
    plazaStickSpecs.forEach((st) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, st.h, 10), goldMat);
      stick.position.set(st.x, 3.8 + st.h / 2, 0.1);
      plazaCenser.add(stick);

      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), plazaEmberMat);
      ember.position.set(st.x, 3.8 + st.h, 0.1);
      plazaCenser.add(ember);
    });

    const plazaSmokeTex = createGlowSpriteTexture('rgba(255,244,214,0.45)', 'rgba(235,205,155,0.12)');
    const plazaSmokes: { sp: THREE.Sprite; ox: number; baseY: number; life: number; maxLife: number }[] = [];
    for (let i = 0; i < 15; i++) {
      const st = plazaStickSpecs[i % 3];
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: plazaSmokeTex, transparent: true, opacity: 0, depthWrite: false }),
      );
      plazaCenser.add(sp);
      plazaSmokes.push({
        sp,
        ox: st.x,
        baseY: 3.8 + st.h + 0.1,
        life: (i / 15) * 100,
        maxLife: 100,
      });
    }

    const censerPlaque = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createPlaqueTexture('万卷论文大香炉', '点击香炉 · 直达上香', '#fff8e4', true),
        transparent: true,
        depthTest: false,
      }),
    );
    censerPlaque.position.set(0, 0.95, 2.2);
    censerPlaque.scale.set(3.9, 1.15, 1);
    censerPlaque.renderOrder = 20;
    plazaCenser.add(censerPlaque);

    const censerHitBox = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 7.6, 4.0),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    censerHitBox.position.y = 3.6;
    censerHitBox.userData = { shrineId: '__plaza_censer__' };
    plazaCenser.add(censerHitBox);
    scene.add(plazaCenser);

    // =========================================================================
    // 3. LEFT & RIGHT 33-HALL FRONTAL GOLDEN PALACE TERRACES (全部正面向前，清晰不重叠)
    // =========================================================================
    const LEFT_WING_X = -11.45;
    const RIGHT_WING_X = 11.45;

    // Shared compact 3D pavilion roof/platform geometries behind each frontal nameplate
    const platGeo = new THREE.BoxGeometry(3.85, 0.16, 1.4);
    const roofGeo = new THREE.ConeGeometry(2.15, 0.58, 4);
    const pillarMiniGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.95, 8);
    const hitCardGeo = new THREE.BoxGeometry(4.15, 1.65, 1.6);
    const glowTex = createGlowSpriteTexture('rgba(255, 232, 148, 0.95)', 'rgba(245, 185, 62, 0.35)');

    const pavilions: FrontalPavilion[] = [];
    const hitMeshesAll: THREE.Object3D[] = [censerHitBox];

    const buildFrontalWing = (list: Shrine[], wingCenterX: number, isConf: boolean) => {
      const rMat = isConf ? confRoofMat : jourRoofMat;
      const pMat = isConf ? confPillarMat : jourPillarMat;

      list.forEach((shrine, idx) => {
        const slot = getTerraceSlot(idx, wingCenterX);
        const isApex = shrine.tier === 33;

        const group = new THREE.Group();
        group.position.set(slot.x, slot.y, slot.z);

        // Subtle 3D architectural eave & golden terrace platform framing the plaque
        const plat = new THREE.Mesh(platGeo, goldMat);
        plat.position.set(0, -0.62, -0.2);
        group.add(plat);

        const roof = new THREE.Mesh(roofGeo, rMat);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(isApex ? 1.22 : 1.05, 1, 0.65);
        roof.position.set(0, 0.78, -0.25);
        group.add(roof);

        [-1.55, 1.55].forEach((px) => {
          const pil = new THREE.Mesh(pillarMiniGeo, pMat);
          pil.position.set(px, -0.1, -0.22);
          group.add(pil);
        });

        // Selection / Hover golden halo behind the pavilion
        const haloSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        haloSprite.position.set(0, 0.05, -0.1);
        haloSprite.scale.set(5.4, 2.8, 1);
        group.add(haloSprite);

        // Frontal Ebony & Champagne-Gold Nameplate facing straight toward the viewer!
        const badgeShort = shrine.badge.split('·')[0].trim();
        const plaqueTex = createPlaqueTexture(
          shrine.name,
          `第${shrine.tier}重 · ${badgeShort}`,
          isApex ? '#fff5c8' : '#fff8e8',
          isApex,
        );
        const plaque = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: plaqueTex,
            transparent: true,
          }),
        );
        const baseScaleX = isApex ? 4.55 : 4.02;
        const baseScaleY = isApex ? 1.35 : 1.18;
        plaque.position.set(0, 0.02, 0.32);
        plaque.scale.set(baseScaleX, baseScaleY, 1);
        plaque.renderOrder = 6;
        group.add(plaque);

        // Crisp front hit box for effortless hover & click
        const hitBox = new THREE.Mesh(hitCardGeo, new THREE.MeshBasicMaterial({ visible: false }));
        hitBox.position.set(0, 0.08, 0.25);
        hitBox.userData = { shrineId: shrine.id };
        group.add(hitBox);
        hitMeshesAll.push(hitBox);

        scene.add(group);
        pavilions.push({ shrine, plaque, haloSprite, baseScaleX, baseScaleY });
      });
    };

    buildFrontalWing(CONFERENCE_SHRINES, LEFT_WING_X, true);
    buildFrontalWing(JOURNAL_SHRINES, RIGHT_WING_X, false);

    // Gentle Floating Golden Buddha-Light Dust Motes
    const dustCount = 220;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 52;
      dustPositions[i * 3 + 1] = Math.random() * 30;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        size: 0.34,
        map: glowTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        color: '#ffe699',
      }),
    );
    scene.add(dustPoints);

    // =========================================================================
    // 4. HOVER & CLICK RAYCASTING ONLY (No camera dragging or movement!)
    // =========================================================================
    let hoveredId: string | null = null;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const updatePointerNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!focusedModeRef.current) return;
      updatePointerNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshesAll, false);
      const nextId = hits.length > 0 ? (hits[0].object.userData.shrineId as string) : null;

      if (nextId !== hoveredId) {
        hoveredId = nextId;
        renderer.domElement.style.cursor = nextId ? 'pointer' : 'default';
        if (nextId === '__plaza_censer__') {
          setHoveredShrine(null);
        } else {
          setHoveredShrine(SHRINES.find((s) => s.id === nextId) ?? null);
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      if (!focusedModeRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshesAll, false);
      if (hits.length > 0) {
        const shrineId = hits[0].object.userData.shrineId as string;
        if (shrineId === '__plaza_censer__') {
          const current = SHRINES.find((s) => s.id === selectedIdRef.current) ?? SHRINES[0];
          onEnterRef.current(current);
          return;
        }
        const found = SHRINES.find((s) => s.id === shrineId);
        if (found) {
          onSelectRef.current(found);
          onEnterRef.current(found);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      if (!container) return;
      updateCameraFraming();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();

      // Subtle living sanctuary animations (camera stays 100% rock steady!)
      (summitHalo.material as THREE.SpriteMaterial).rotation = elapsed * 0.1;
      lotusGroup.rotation.y = -elapsed * 0.15;
      imperialSeal.rotation.y = elapsed * 0.45;
      imperialSeal.position.y = 1.25 + Math.sin(elapsed * 1.5) * 0.16;

      meritRunes.forEach((r) => {
        r.sprite.position.y += r.speed;
        if (r.sprite.position.y > 18.8) {
          r.sprite.position.y = 7.2;
        }
      });

      plazaSmokes.forEach((p, idx) => {
        p.life += 0.75;
        if (p.life >= p.maxLife) {
          p.life = 0;
          p.sp.position.set(p.ox, p.baseY, 0.1);
        }
        const prog = p.life / p.maxLife;
        p.sp.position.y = p.baseY + prog * 4.8;
        p.sp.position.x = p.ox + Math.sin(elapsed * 1.5 + prog * 4.5 + idx) * (0.18 + prog * 0.65);
        const sz = 0.7 + prog * 2.0;
        p.sp.scale.set(sz, sz, 1);
        const fade = prog < 0.18 ? prog / 0.18 : 1 - (prog - 0.18) / 0.82;
        (p.sp.material as THREE.SpriteMaterial).opacity = fade * 0.5;
      });

      pavilions.forEach((p) => {
        const isSel = p.shrine.id === selectedIdRef.current;
        const isHov = p.shrine.id === hoveredId;
        const targetGlow = isHov ? 0.85 : isSel ? 0.6 : 0;
        const haloMat = p.haloSprite.material as THREE.SpriteMaterial;
        haloMat.opacity += (targetGlow - haloMat.opacity) * 0.16;

        const scaleMul = isHov ? 1.1 : isSel ? 1.05 : 1.0;
        p.plaque.scale.x += (p.baseScaleX * scaleMul - p.plaque.scale.x) * 0.18;
        p.plaque.scale.y += (p.baseScaleY * scaleMul - p.plaque.scale.y) * 0.18;
      });

      const posArr = dustGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < dustCount; i++) {
        posArr[i * 3 + 1] += 0.014;
        if (posArr[i * 3 + 1] > 30) {
          posArr[i * 3 + 1] = 0;
        }
      }
      dustGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      renderer.forceContextLoss();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden">
      <div ref={mountRef} className="h-full w-full" />

      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, rgba(255, 224, 130, 0.1) 0%, transparent 58%, rgba(24, 12, 5, 0.42) 100%)',
        }}
      />

      {focusedMode && hoveredShrine && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 -translate-x-1/2 rounded-2xl border border-[#ffe28a]/50 bg-[#241308]/90 px-5 py-2.5 text-center shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-xl">
          <div className="flex items-center justify-center gap-2.5">
            <span className="font-venue rounded-md bg-[#ffe28a]/18 px-2 py-0.5 text-[11px] font-bold text-[#ffe699]">
              {hoveredShrine.ladder === 'conference' ? '顶会' : '顶刊'} · 第 {hoveredShrine.tier} 重天
            </span>
            <span className="font-venue text-base font-bold text-[#fff8e8]">{hoveredShrine.name}</span>
            <span className="text-xs text-[#e5cba1]">
              香火 {(shrineCounts[hoveredShrine.id] ?? hoveredShrine.baseIncense).toLocaleString()}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#f3cf7a]">{hoveredShrine.blessing}</p>
        </div>
      )}
    </div>
  );
}
