import * as THREE from 'three';
import type { ModelType } from '../types/store';

export interface BuiltHardware {
  group: THREE.Group;
  lidPivot: THREE.Group | null;
  chassisMaterials: THREE.MeshStandardMaterial[];
  fanGroups: THREE.Group[];
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function createBrushedBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 118 + Math.floor(Math.sin(y * 0.7) * 8 + ((y * 37) % 13));
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createKeyboardTexture(isThinkPad: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 220;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isThinkPad ? '#111317' : '#181B22';
  ctx.fillRect(0, 0, 512, 220);

  const rows = [14, 14, 13, 12, 8];
  const rowH = 34;
  const startY = 18;

  rows.forEach((count, rIdx) => {
    const y = startY + rIdx * (rowH + 6);
    const padX = 16;
    const totalW = 512 - padX * 2;
    const gap = 5;
    const keyW = (totalW - gap * (count - 1)) / count;

    for (let c = 0; c < count; c++) {
      let x = padX + c * (keyW + gap);
      let w = keyW;
      if (rIdx === 4 && c === 3) {
        w = keyW * 2.1;
      } else if (rIdx === 4 && c > 3) {
        x += keyW * 1.1;
        w = keyW * 0.78;
      }
      ctx.fillStyle = isThinkPad ? '#1E222A' : '#262B36';
      ctx.beginPath();
      ctx.roundRect(x, y, Math.min(w, 512 - padX - x), rowH, 4);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Tiny subtle legend bar
      ctx.fillStyle = 'rgba(226,232,240,0.55)';
      ctx.fillRect(x + 6, y + 8, Math.min(10, Math.max(4, w * 0.25)), 2);
    }
  });

  if (isThinkPad) {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(246, 114, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.arc(246, 114, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScreenTexture(
  modelType: ModelType,
  labelTitle: string,
  specLine: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 768, 480);
  if (modelType === 'macbook') {
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.5, '#1E3A8A');
    grad.addColorStop(1, '#4C1D95');
  } else if (modelType === 'thinkpad') {
    grad.addColorStop(0, '#0B0F17');
    grad.addColorStop(0.6, '#1E293B');
    grad.addColorStop(1, '#312E81');
  } else if (modelType === 'desktop') {
    grad.addColorStop(0, '#0B1220');
    grad.addColorStop(0.6, '#111827');
    grad.addColorStop(1, '#1D4ED8');
  } else {
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.55, '#1D4ED8');
    grad.addColorStop(1, '#4338CA');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 480);

  // Subtle geometric ambient arcs
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.arc(620, 120, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(219,39,119,0.16)';
  ctx.beginPath();
  ctx.arc(160, 410, 180, 0, Math.PI * 2);
  ctx.fill();

  // Glassy window card
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.roundRect(72, 76, 624, 300, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Window header dots
  ['#EF4444', '#F59E0B', '#22C55E'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(104 + i * 22, 106, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Brand headline
  ctx.fillStyle = '#93C5FD';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('PERFECT COMPUTER · SION MUMBAI', 104, 165);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 40px system-ui, sans-serif';
  ctx.fillText(labelTitle.slice(0, 28), 104, 225);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillText(specLine.slice(0, 42), 104, 268);

  // Warranty strip
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.roundRect(104, 304, 256, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('12-Month Warranty · COD', 124, 331);

  // Bottom dock bar
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(224, 412, 320, 42, 12);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i === 1 ? '#60A5FA' : i === 4 ? '#EC4899' : 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.roundRect(248 + i * 48, 422, 22, 22, 6);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.12)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export function buildHardwareModel(
  modelType: ModelType,
  finishHex: string,
  labelTitle: string,
  specLine: string,
  maxAnisotropy: number,
): BuiltHardware {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const chassisMaterials: THREE.MeshStandardMaterial[] = [];
  const fanGroups: THREE.Group[] = [];
  let lidPivot: THREE.Group | null = null;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    t.anisotropy = Math.min(8, maxAnisotropy);
    textures.push(t);
    return t;
  };

  const bumpTex = trackTex(createBrushedBumpTexture());
  const shadowTex = trackTex(createContactShadowTexture());

  // Grounded soft radial contact shadow disc
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.55, 40)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.95,
      }),
    ),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.004;
  group.add(shadowPlane);

  const isThinkPad = modelType === 'thinkpad';
  const bodyColor = new THREE.Color(finishHex);

  const chassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: bodyColor,
      metalness: isThinkPad ? 0.25 : 0.78,
      roughness: isThinkPad ? 0.58 : 0.26,
      bumpMap: bumpTex,
      bumpScale: isThinkPad ? 0.002 : 0.003,
    }),
  );
  chassisMaterials.push(chassisMat);

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.35,
      roughness: 0.48,
    }),
  );

  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.05,
      roughness: 0.9,
    }),
  );

  const portMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.9,
      roughness: 0.2,
    }),
  );

  if (modelType === 'desktop') {
    const towerGroup = new THREE.Group();
    towerGroup.position.set(-0.92, 0, 0.05);

    // 4 rubber feet sitting flush at y=0
    const footGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.07, 16));
    const footOffsets: [number, number][] = [
      [-0.36, -0.72],
      [0.36, -0.72],
      [-0.36, 0.72],
      [0.36, 0.72],
    ];
    for (const [fx, fz] of footOffsets) {
      const foot = new THREE.Mesh(footGeo, rubberMat);
      foot.position.set(fx, 0.035, fz);
      foot.castShadow = true;
      towerGroup.add(foot);
    }

    // Main steel tower chassis
    const towerBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 1.9, 1.72)),
      chassisMat,
    );
    towerBody.position.set(0, 1.02, 0);
    towerBody.castShadow = true;
    towerBody.receiveShadow = true;
    towerGroup.add(towerBody);

    // Front brushed airflow bezel
    const frontBezel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.97, 1.88, 0.08)),
      darkTrimMat,
    );
    frontBezel.position.set(0, 1.02, 0.87);
    towerGroup.add(frontBezel);

    // Tempered glass side panel
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false,
      }),
    );
    const glassPanel = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.52, 1.66)),
      glassMat,
    );
    glassPanel.rotation.y = Math.PI / 2;
    glassPanel.position.set(0.482, 1.02, 0);
    glassPanel.renderOrder = 3;
    towerGroup.add(glassPanel);

    // Visible cooling fan rings on right side / inside front
    const fanBladeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.4,
      }),
    );
    for (let i = 0; i < 2; i++) {
      const fg = new THREE.Group();
      fg.position.set(0.455, 0.72 + i * 0.62, 0.56);
      fg.rotation.z = Math.PI / 2;
      const ring = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.22, 0.025, 10, 24)),
        fanBladeMat,
      );
      ring.rotation.x = Math.PI / 2;
      fg.add(ring);
      const hub = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16)),
        portMetalMat,
      );
      fg.add(hub);
      towerGroup.add(fg);
      fanGroups.push(fg);
    }

    // Top power button + USB ports bar
    const topBtn = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x2563eb, emissiveIntensity: 0.8 })),
    );
    topBtn.position.set(0.24, 1.98, 0.66);
    towerGroup.add(topBtn);

    group.add(towerGroup);

    // Companion 24" IPS Monitor
    const monGroup = new THREE.Group();
    monGroup.position.set(0.88, 0, -0.15);
    monGroup.rotation.y = -0.22;

    const basePlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 0.045, 0.68)),
      darkTrimMat,
    );
    basePlate.position.set(0, 0.0225, 0);
    basePlate.castShadow = true;
    monGroup.add(basePlate);

    const standStem = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.92, 0.08)),
      darkTrimMat,
    );
    standStem.position.set(0, 0.48, -0.16);
    standStem.castShadow = true;
    monGroup.add(standStem);

    const monFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.38, 1.42, 0.09)),
      darkTrimMat,
    );
    monFrame.position.set(0, 1.15, -0.02);
    monFrame.castShadow = true;
    monGroup.add(monFrame);

    const screenTex = trackTex(createScreenTexture(modelType, labelTitle, specLine));
    const monScreen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.26, 1.3)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: screenTex,
          emissiveMap: screenTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.38,
          roughness: 0.14,
          metalness: 0.1,
        }),
      ),
    );
    monScreen.position.set(0, 1.15, 0.028);
    monGroup.add(monScreen);

    group.add(monGroup);
  } else if (modelType === 'accessory') {
    // Sleek studio display platter
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.9, 2.02, 0.12, 48)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.15,
          roughness: 0.45,
        }),
      ),
    );
    plinth.position.y = 0.06;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    group.add(plinth);

    // 1. NVMe M.2 SSD Stick
    const ssdGroup = new THREE.Group();
    ssdGroup.position.set(-0.92, 0.18, 0.15);
    ssdGroup.rotation.y = 0.28;
    const pcb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.04, 1.35)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.3 })),
    );
    pcb.castShadow = true;
    ssdGroup.add(pcb);
    const controller = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.035, 0.32)),
      portMetalMat,
    );
    controller.position.set(0, 0.035, -0.35);
    ssdGroup.add(controller);
    const nand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 0.03, 0.45)),
      darkTrimMat,
    );
    nand.position.set(0, 0.032, 0.16);
    ssdGroup.add(nand);
    const goldPins = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.02, 0.11)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.25 })),
    );
    goldPins.position.set(0, 0, 0.68);
    ssdGroup.add(goldPins);
    group.add(ssdGroup);

    // 2. Sculpted Wireless Ergonomic Mouse
    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(0.08, 0.12, 0.25);
    const mouseBody = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.52, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2)),
      chassisMat,
    );
    mouseBody.scale.set(0.82, 0.68, 1.35);
    mouseBody.castShadow = true;
    mouseGroup.add(mouseBody);
    const scrollWheel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 18)),
      portMetalMat,
    );
    scrollWheel.rotation.z = Math.PI / 2;
    scrollWheel.position.set(0, 0.31, 0.34);
    mouseGroup.add(scrollWheel);
    group.add(mouseGroup);

    // 3. Compact 65W GaN Fast Charger Brick
    const chargerGroup = new THREE.Group();
    chargerGroup.position.set(0.95, 0.46, -0.15);
    chargerGroup.rotation.y = -0.35;
    const brickShape = makeRoundedRectShape(0.62, 0.68, 0.1);
    const brickGeo = trackGeo(
      new THREE.ExtrudeGeometry(brickShape, {
        depth: 0.46,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 3,
      }),
    );
    brickGeo.center();
    const brick = new THREE.Mesh(brickGeo, darkTrimMat);
    brick.castShadow = true;
    chargerGroup.add(brick);
    const usbcPort = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.055, 0.04)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.5 })),
    );
    usbcPort.position.set(0, 0.14, 0.255);
    chargerGroup.add(usbcPort);
    group.add(chargerGroup);
  } else {
    // Composite Laptop / MacBook / ThinkPad
    const baseW = modelType === 'macbook' ? 3.25 : 3.16;
    const baseD = modelType === 'macbook' ? 2.22 : 2.16;
    const baseH = modelType === 'macbook' ? 0.11 : 0.135;

    // 4 subtle grounded rubber feet
    const footGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.085, 0.028, 12));
    for (const [fx, fz] of [
      [-baseW * 0.42, -baseD * 0.39],
      [baseW * 0.42, -baseD * 0.39],
      [-baseW * 0.42, baseD * 0.39],
      [baseW * 0.42, baseD * 0.39],
    ]) {
      const f = new THREE.Mesh(footGeo, rubberMat);
      f.position.set(fx, 0.014, fz);
      group.add(f);
    }

    // Extruded beveled unibody base
    const baseShape = makeRoundedRectShape(baseW, baseD, 0.12);
    const baseGeo = trackGeo(
      new THREE.ExtrudeGeometry(baseShape, {
        depth: baseH,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.018,
        bevelSegments: 3,
      }),
    );
    baseGeo.rotateX(Math.PI / 2);
    const baseMesh = new THREE.Mesh(baseGeo, chassisMat);
    baseMesh.position.y = 0.028 + baseH;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    group.add(baseMesh);

    // Recessed keyboard well + procedural QWERTY canvas texture
    const kbTex = trackTex(createKeyboardTexture(isThinkPad));
    const kbMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(baseW * 0.84, baseD * 0.46)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: kbTex,
          roughness: 0.72,
          metalness: 0.1,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      ),
    );
    kbMesh.rotation.x = -Math.PI / 2;
    kbMesh.position.set(0, 0.028 + baseH + 0.018, -baseD * 0.13);
    group.add(kbMesh);

    // Glass trackpad
    const trackpad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(baseW * 0.34, 0.008, baseD * 0.28)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: isThinkPad ? 0x1e2430 : 0x64748b,
          roughness: 0.22,
          metalness: 0.55,
        }),
      ),
    );
    trackpad.position.set(0, 0.028 + baseH + 0.016, baseD * 0.29);
    group.add(trackpad);

    // Side USB-C / HDMI port accents
    const portGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.036, 0.12));
    [-0.55, -0.32].forEach((pz) => {
      const pL = new THREE.Mesh(portGeo, portMetalMat);
      pL.position.set(-baseW / 2 - 0.012, 0.028 + baseH * 0.55, pz);
      group.add(pL);
      const pR = new THREE.Mesh(portGeo, portMetalMat);
      pR.position.set(baseW / 2 + 0.012, 0.028 + baseH * 0.55, pz);
      group.add(pR);
    });

    // Cylindrical hinge connecting base to lid
    const hinge = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.055, baseW * 0.72, 16)),
      darkTrimMat,
    );
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, 0.028 + baseH + 0.01, -baseD / 2 + 0.04);
    group.add(hinge);

    // Articulated lid pivot
    lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.028 + baseH + 0.01, -baseD / 2 + 0.04);

    const lidShape = makeRoundedRectShape(baseW, baseD, 0.12);
    const lidGeo = trackGeo(
      new THREE.ExtrudeGeometry(lidShape, {
        depth: 0.065,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      }),
    );
    const lidBack = new THREE.Mesh(lidGeo, chassisMat);
    lidBack.position.set(0, baseD / 2, -0.065);
    lidBack.castShadow = true;
    lidPivot.add(lidBack);

    // Display glass bezel
    const bezel = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(baseW - 0.1, baseD - 0.1)),
      darkTrimMat,
    );
    bezel.position.set(0, baseD / 2, 0.014);
    lidPivot.add(bezel);

    // Active Retina/FHD display surface
    const screenTex = trackTex(createScreenTexture(modelType, labelTitle, specLine));
    const screenMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(baseW - 0.24, baseD - 0.28)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: screenTex,
          emissiveMap: screenTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.42,
          roughness: 0.14,
          metalness: 0.08,
        }),
      ),
    );
    screenMesh.position.set(0, baseD / 2 + 0.02, 0.018);
    lidPivot.add(screenMesh);

    // Webcam notch / lens dot
    const camDot = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.024, 12)),
      portMetalMat,
    );
    camDot.position.set(0, baseD - 0.095, 0.02);
    lidPivot.add(camDot);

    // Subtle metallic emblem plate on back of lid
    const backBadge = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.22, 24)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: isThinkPad ? 0xef4444 : 0xe2e8f0,
          metalness: 0.85,
          roughness: 0.18,
        }),
      ),
    );
    backBadge.rotation.y = Math.PI;
    backBadge.position.set(0, baseD / 2 + 0.05, -0.079);
    lidPivot.add(backBadge);

    // Slight open laptop pose (~108°)
    lidPivot.rotation.x = -0.28;
    group.add(lidPivot);
  }

  return {
    group,
    lidPivot,
    chassisMaterials,
    fanGroups,
    disposables: { geometries, materials, textures },
  };
}

export function disposeBuiltHardware(built: BuiltHardware): void {
  built.disposables.geometries.forEach((g) => g.dispose());
  built.disposables.materials.forEach((m) => m.dispose());
  built.disposables.textures.forEach((t) => t.dispose());
}
