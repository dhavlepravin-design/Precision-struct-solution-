import * as THREE from 'three';
import {
  calculateBarDistribution,
  getLatchLeafIndex,
  getPanelDimensions,
} from '../utils/doorMath';
import type { AllowancesConfig, DoorConfig, FinishColor } from '../types/door';

export function getFinishHexColor(finishColor: FinishColor): number {
  switch (finishColor) {
    case 'white':
      return 0xf2f2f0;
    case 'ivory':
      return 0xeae0c8;
    case 'black':
      return 0x18181b;
    case 'grey':
      return 0x71717a;
    default:
      return 0xf2f2f0;
  }
}

function createFlushBoltGroup(
  stainlessMat: THREE.Material,
  chromeMat: THREE.Material,
  recessMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  // Scalloped outer faceplate (24 mm wide x 156 mm tall) with oval recessed pocket cutout
  const plateShape = new THREE.Shape();
  plateShape.moveTo(-0.012, -0.064);
  plateShape.lineTo(-0.0082, -0.064);
  plateShape.absarc(0, -0.07, 0.0082, Math.PI, 0, false);
  plateShape.lineTo(0.012, -0.064);
  plateShape.lineTo(0.012, 0.064);
  plateShape.lineTo(0.0082, 0.064);
  plateShape.absarc(0, 0.07, 0.0082, 0, Math.PI, false);
  plateShape.lineTo(-0.012, 0.064);
  plateShape.closePath();

  // Deep pill-shaped center cup cutout (15 mm x 88 mm)
  const cupHole = new THREE.Path();
  cupHole.moveTo(-0.0075, -0.0365);
  cupHole.lineTo(-0.0075, 0.0365);
  cupHole.absarc(0, 0.0365, 0.0075, Math.PI, 0, true);
  cupHole.lineTo(0.0075, -0.0365);
  cupHole.absarc(0, -0.0365, 0.0075, 0, Math.PI, true);
  plateShape.holes.push(cupHole);

  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.0042,
    bevelEnabled: true,
    bevelSize: 0.0007,
    bevelThickness: 0.0007,
    bevelSegments: 2,
    curveSegments: 18,
  });
  const plateMesh = new THREE.Mesh(plateGeo, stainlessMat);
  plateMesh.position.set(0, 0, 0.0012);
  group.add(plateMesh);

  // Recessed brushed steel inner pocket floor (giving genuine cavity depth)
  const cupFloorShape = new THREE.Shape();
  cupFloorShape.moveTo(-0.0082, -0.037);
  cupFloorShape.lineTo(-0.0082, 0.037);
  cupFloorShape.absarc(0, 0.037, 0.0082, Math.PI, 0, true);
  cupFloorShape.lineTo(0.0082, -0.037);
  cupFloorShape.absarc(0, -0.037, 0.0082, 0, Math.PI, true);
  const cupFloorMat = new THREE.MeshStandardMaterial({
    color: 0x626870,
    roughness: 0.35,
    metalness: 0.85,
  });
  const cupFloor = new THREE.Mesh(
    new THREE.ExtrudeGeometry(cupFloorShape, { depth: 0.001, bevelEnabled: false }),
    cupFloorMat
  );
  cupFloor.position.set(0, 0, 0.0008);
  group.add(cupFloor);

  // Vertical track channel & flat slider bar inside recessed pocket
  const trackGroove = new THREE.Mesh(new THREE.BoxGeometry(0.0056, 0.058, 0.0008), recessMat);
  trackGroove.position.set(0, 0.002, 0.0019);
  group.add(trackGroove);

  const sliderStrip = new THREE.Mesh(new THREE.BoxGeometry(0.0046, 0.05, 0.0012), chromeMat);
  sliderStrip.position.set(0, 0.001, 0.0024);
  group.add(sliderStrip);

  // Stamped upper catch tab inside slot (seen above pin in reference photos)
  const topTab = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0016, 16), stainlessMat);
  topTab.rotation.x = Math.PI / 2;
  topTab.position.set(0, 0.017, 0.003);
  group.add(topTab);

  // Cylindrical push-lock pin / thumb peg with base collar & chamfered flat end
  const pinY = -0.011;
  const collarGeo = new THREE.CylinderGeometry(0.0056, 0.0056, 0.0028, 22);
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, stainlessMat);
  collar.position.set(0, pinY, 0.0038);
  group.add(collar);

  const pinGeo = new THREE.CylinderGeometry(0.0046, 0.0046, 0.018, 24);
  pinGeo.rotateX(Math.PI / 2);
  const pin = new THREE.Mesh(pinGeo, stainlessMat);
  pin.position.set(0, pinY, 0.0135);
  group.add(pin);

  const pinTipGeo = new THREE.CylinderGeometry(0.0039, 0.0046, 0.0014, 24);
  pinTipGeo.rotateX(Math.PI / 2);
  const pinTip = new THREE.Mesh(pinTipGeo, chromeMat);
  pinTip.position.set(0, pinY, 0.023);
  group.add(pinTip);

  // Top & bottom countersunk washered Allen hex-socket screws
  const washerGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.0012, 20);
  washerGeo.rotateX(Math.PI / 2);
  const hexSocketGeo = new THREE.CylinderGeometry(0.002, 0.002, 0.0014, 6);
  hexSocketGeo.rotateX(Math.PI / 2);

  [-0.0695, 0.0695].forEach((screwY) => {
    const washer = new THREE.Mesh(washerGeo, chromeMat);
    washer.position.set(0, screwY, 0.0061);
    group.add(washer);

    const hex = new THREE.Mesh(hexSocketGeo, recessMat);
    hex.position.set(0, screwY, 0.0064);
    group.add(hex);
  });

  return group;
}

function createArchedPullHandle6Inch(
  ssMat: THREE.Material,
  chromeMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  // Cross-section profile in (x = +Z protrusion, y = vertical height 150 mm)
  const strapProfile = new THREE.Shape();
  strapProfile.moveTo(0, -0.075);
  strapProfile.lineTo(0, -0.055);
  strapProfile.bezierCurveTo(0.002, -0.042, 0.024, -0.024, 0.024, 0);
  strapProfile.bezierCurveTo(0.024, 0.024, 0.002, 0.042, 0, 0.055);
  strapProfile.lineTo(0, 0.075);
  strapProfile.lineTo(0.0032, 0.075);
  strapProfile.lineTo(0.0032, 0.055);
  strapProfile.bezierCurveTo(0.0052, 0.041, 0.0272, 0.023, 0.0272, 0);
  strapProfile.bezierCurveTo(0.0272, -0.023, 0.0052, -0.041, 0.0032, -0.055);
  strapProfile.lineTo(0.0032, -0.075);
  strapProfile.closePath();

  const strapGeo = new THREE.ExtrudeGeometry(strapProfile, {
    depth: 0.022,
    bevelEnabled: false,
    curveSegments: 24,
  });
  strapGeo.translate(0, 0, -0.011);
  strapGeo.rotateY(-Math.PI / 2);

  const strapMesh = new THREE.Mesh(strapGeo, ssMat);
  strapMesh.castShadow = true;
  group.add(strapMesh);

  // 4 Phillips mounting screw heads (2 on top pad, 2 on bottom pad)
  const screwGeo = new THREE.CylinderGeometry(0.0028, 0.0028, 0.0018, 16);
  screwGeo.rotateX(Math.PI / 2);
  [-0.065, 0.065].forEach((sy) => {
    [-0.0055, 0.0055].forEach((sx) => {
      const screw = new THREE.Mesh(screwGeo, chromeMat);
      screw.position.set(sx, sy, 0.0038);
      group.add(screw);
    });
  });

  return group;
}

function createHandropBracketPlate(
  ssMat: THREE.Material,
  brassMat: THREE.Material
): THREE.Group {
  const plateGroup = new THREE.Group();

  // Rectangular backplate (24mm x 70mm x 3mm), facing -Z locally
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.07, 0.003), ssMat);
  backPlate.position.set(0, 0, -0.0015);
  backPlate.castShadow = true;
  plateGroup.add(backPlate);

  // Brass dome rivets top & bottom
  const rivetGeo = new THREE.SphereGeometry(0.0046, 16, 12);
  [-0.023, 0.023].forEach((ry) => {
    const rivet = new THREE.Mesh(rivetGeo, brassMat);
    rivet.scale.set(1, 1, 0.55);
    rivet.position.set(0, ry, -0.0032);
    plateGroup.add(rivet);
  });

  // Cylindrical SS guide collar wrapping the sliding rod at z = -0.014
  const collarGeo = new THREE.CylinderGeometry(0.0105, 0.0105, 0.022, 20);
  collarGeo.rotateZ(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, ssMat);
  collar.position.set(0, 0, -0.014);
  collar.castShadow = true;
  plateGroup.add(collar);

  // Connecting bridge strap from backplate to collar
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.012), ssMat);
  neck.position.set(0, 0, -0.008);
  plateGroup.add(neck);

  return plateGroup;
}

function createHandrop10Inch(
  ssMat: THREE.Material,
  chromeMat: THREE.Material,
  brassMat: THREE.Material,
  recessMat: THREE.Material,
  needsSubPlate: boolean
): THREE.Group {
  const group = new THREE.Group();

  // Optional slim backing plate when centerMember is 'none' so right bracket rests cleanly
  if (needsSubPlate) {
    const subPlate = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.074, 0.003), ssMat);
    subPlate.position.set(0.056, 0, -0.0005);
    group.add(subPlate);
  }

  // 10-inch (~250 mm) horizontal cylindrical SS bolt rod extending across center seam into keeper (-X)
  const rodLength = 0.25;
  const rodCenterX = 0.058; // spans from -0.067 (through adj fold keeper at -0.039) to +0.183 on latch leaf
  const rodGeo = new THREE.CylinderGeometry(0.0072, 0.0072, rodLength, 24);
  rodGeo.rotateZ(Math.PI / 2);
  const rod = new THREE.Mesh(rodGeo, chromeMat);
  rod.position.set(rodCenterX, 0, -0.014);
  rod.castShadow = true;
  group.add(rod);

  // Rounded end-caps on rod
  [-rodLength / 2, rodLength / 2].forEach((rx) => {
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 16, 12), chromeMat);
    tip.position.set(rodCenterX + rx, 0, -0.014);
    group.add(tip);
  });

  // Two vertical riveted guide brackets on latch leaf
  const leftBracket = createHandropBracketPlate(ssMat, brassMat);
  leftBracket.position.set(0.0, 0, 0);
  group.add(leftBracket);

  const rightBracket = createHandropBracketPlate(ssMat, brassMat);
  rightBracket.position.set(0.105, 0, 0);
  group.add(rightBracket);

  // Hinged curved SS drop-hasp (hanging vertically from rod at x = 0.052)
  const haspX = 0.052;
  const haspLoopGeo = new THREE.CylinderGeometry(0.0108, 0.0108, 0.032, 20);
  haspLoopGeo.rotateZ(Math.PI / 2);
  const haspLoop = new THREE.Mesh(haspLoopGeo, ssMat);
  haspLoop.position.set(haspX, 0, -0.014);
  haspLoop.castShadow = true;
  group.add(haspLoop);

  // Drop-hasp vertical strap contour extruded in YZ (fits cleanly inside 150 mm center member)
  const haspShape = new THREE.Shape();
  haspShape.moveTo(-0.014, 0.006);
  haspShape.lineTo(-0.014, -0.018);
  haspShape.bezierCurveTo(-0.014, -0.032, -0.022, -0.04, -0.022, -0.062);
  haspShape.lineTo(-0.022, -0.073);
  haspShape.lineTo(-0.0185, -0.073);
  haspShape.lineTo(-0.0185, -0.062);
  haspShape.bezierCurveTo(-0.0185, -0.039, -0.0105, -0.031, -0.0105, -0.018);
  haspShape.lineTo(-0.0105, 0.006);
  haspShape.closePath();

  const haspGeo = new THREE.ExtrudeGeometry(haspShape, {
    depth: 0.032,
    bevelEnabled: false,
    curveSegments: 16,
  });
  haspGeo.translate(0, 0, -0.016);
  haspGeo.rotateY(-Math.PI / 2);
  const haspBlade = new THREE.Mesh(haspGeo, ssMat);
  haspBlade.position.set(haspX, 0, 0);
  haspBlade.castShadow = true;
  group.add(haspBlade);

  // Vertical rounded slot cutout indicator on drop-hasp front & back
  const slotBox = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.028, 0.0046), recessMat);
  slotBox.position.set(haspX, -0.049, -0.02);
  group.add(slotBox);

  // L-bracket padlock staple plate mounted on leaf below rod, projecting through slot
  const staplePlate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.003), ssMat);
  staplePlate.position.set(haspX - 0.008, -0.049, -0.0015);
  group.add(staplePlate);

  const stapleRivet = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 10), brassMat);
  stapleRivet.scale.set(1, 1, 0.55);
  stapleRivet.position.set(haspX - 0.015, -0.049, -0.0032);
  group.add(stapleRivet);

  const stapleLug = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.024, 0.028), ssMat);
  stapleLug.position.set(haspX, -0.049, -0.016);
  stapleLug.castShadow = true;
  group.add(stapleLug);

  const stapleHoleGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.0055, 16);
  stapleHoleGeo.rotateZ(Math.PI / 2);
  const stapleHole = new THREE.Mesh(stapleHoleGeo, recessMat);
  stapleHole.position.set(haspX, -0.049, -0.023);
  group.add(stapleHole);

  return group;
}

function createHandropKeeper(ssMat: THREE.Material, brassMat: THREE.Material): THREE.Group {
  return createHandropBracketPlate(ssMat, brassMat);
}

export function updateDoorKinematics(
  panels: THREE.Group[],
  config: DoorConfig,
  allowances: AllowancesConfig,
  openPercentage: number
): void {
  if (!panels || panels.length === 0) return;
  const scale = 0.001;
  const { panelWidth } = getPanelDimensions(config, allowances);
  const wM = panelWidth * scale;
  const gapM = allowances.hingeGap * scale;
  const clearWidthM = config.widthMm * scale - 2 * (allowances.sideFrameAllowance * scale);
  const leftEdge = -clearWidthM / 2;
  const rightEdge = clearWidthM / 2;
  const totalFolds = panels.length;
  const splitIdx = getLatchLeafIndex(totalFolds);

  const leftIndices: number[] = [];
  const rightIndices: number[] = [];
  for (let i = 0; i < splitIdx; i++) leftIndices.push(i);
  for (let i = totalFolds - 1; i >= splitIdx; i--) rightIndices.push(i);

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const smooth = (v: number) => v * v * (3 - 2 * v);
  const t = clamp01(openPercentage / 100);
  const phase1 = smooth(clamp01(t / 0.5));
  const phase2 = smooth(clamp01((t - 0.5) / 0.5));
  const maxSwingRad = (95 * Math.PI) / 180;
  const stackOffset = 0.04;

  const computeAngles = (count: number) =>
    count <= 1
      ? { phi: 0, psi: maxSwingRad * phase1 }
      : { phi: Math.PI * phase1, psi: maxSwingRad * phase2 };

  // Left outward folding stack
  {
    const { phi, psi } = computeAngles(leftIndices.length);
    let rotY = -psi;
    let curX = leftEdge;
    let curZ = 0;
    leftIndices.forEach((panelIdx, stackOrder) => {
      if (stackOrder > 0) {
        rotY += stackOrder % 2 === 1 ? -phi : phi;
      }
      const panel = panels[panelIdx];
      const offset = stackOrder * stackOffset * (phi / Math.PI);
      panel.position.set(curX - Math.sin(psi) * offset, 0, curZ + Math.cos(psi) * offset);
      panel.rotation.y = rotY;
      curX += Math.cos(rotY) * (wM + gapM);
      curZ -= Math.sin(rotY) * (wM + gapM);
    });
  }

  // Right outward folding stack
  {
    const { phi, psi } = computeAngles(rightIndices.length);
    let rotY = psi;
    let curX = rightEdge;
    let curZ = 0;
    rightIndices.forEach((panelIdx, stackOrder) => {
      if (stackOrder > 0) {
        rotY += stackOrder % 2 === 1 ? phi : -phi;
      }
      const cosR = Math.cos(rotY);
      const sinR = -Math.sin(rotY);
      const nextX = curX - cosR * wM;
      const nextZ = curZ - sinR * wM;
      const panel = panels[panelIdx];
      const offset = stackOrder * stackOffset * (phi / Math.PI);
      panel.position.set(nextX + Math.sin(psi) * offset, 0, nextZ + Math.cos(psi) * offset);
      panel.rotation.y = rotY;
      curX = nextX - cosR * gapM;
      curZ = nextZ - sinR * gapM;
    });
  }
}

export function buildDoorAssembly(
  config: DoorConfig,
  allowances: AllowancesConfig,
  includeFloorGrid = true
): { assembly: THREE.Group; panels: THREE.Group[] } {
  const panels: THREE.Group[] = [];
  const assembly = new THREE.Group();
  assembly.name = 'DoorAssembly';

  const scale = 0.001;
  const totalWidthM = config.widthMm * scale;
  const totalHeightM = config.heightMm * scale;
  const topAllowM = allowances.topFrameAllowance * scale;
  const bottomAllowM = allowances.bottomFrameAllowance * scale;
  const bottomLSectionM = allowances.bottomLSection * scale;
  const sideAllowM = allowances.sideFrameAllowance * scale;
  const frameDepth = 0.05;

  const { panelWidth } = getPanelDimensions(config, allowances);
  const leafWidthM = panelWidth * scale;
  const gapM = allowances.hingeGap * scale;
  const dist = calculateBarDistribution(config, allowances);
  const hasCenterMember = dist.memberMm > 0;
  const leafHeightM = dist.leafHeight * scale;

  const frameColor = getFinishHexColor(config.finishColor);
  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColor,
    roughness: 0.45,
    metalness: 0.65,
  });
  const hingeMat = new THREE.MeshStandardMaterial({
    color: 0x52525b,
    roughness: 0.25,
    metalness: 0.9,
  });
  const ssMat = new THREE.MeshStandardMaterial({
    color: 0xbec4c7,
    roughness: 0.26,
    metalness: 0.92,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe8eaed,
    roughness: 0.08,
    metalness: 0.98,
  });
  const recessMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f24,
    roughness: 0.7,
    metalness: 0.3,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8a44d,
    roughness: 0.32,
    metalness: 0.85,
  });

  let glassMat: THREE.Material;
  if (config.glassType === 'no_glass') {
    glassMat = new THREE.MeshBasicMaterial({ visible: false });
  } else if (config.glassType === 'one_way_mirror') {
    glassMat = new THREE.MeshStandardMaterial({
      color: 0xb8c2cc,
      roughness: 0.04,
      metalness: 0.95,
      transparent: true,
      opacity: 0.8,
      envMapIntensity: 1.6,
      depthWrite: false,
    });
  } else {
    const isToughened = config.glassType === 'toughened';
    glassMat = new THREE.MeshStandardMaterial({
      color: isToughened ? 0xd6e8fa : 0xe2f0fc,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: isToughened ? 0.34 : 0.28,
      depthWrite: false,
    });
  }

  // Outer Frame
  const outerGroup = new THREE.Group();
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(totalWidthM, topAllowM, frameDepth), frameMat);
  topBar.position.set(0, totalHeightM - topAllowM / 2, 0);
  topBar.castShadow = true;
  topBar.receiveShadow = true;
  outerGroup.add(topBar);

  const bottomThreshold = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidthM, bottomAllowM, frameDepth),
    frameMat
  );
  bottomThreshold.position.set(0, bottomAllowM / 2, 0);
  bottomThreshold.receiveShadow = true;
  outerGroup.add(bottomThreshold);

  const sideJambHeight = totalHeightM - topAllowM - bottomAllowM;
  const leftJamb = new THREE.Mesh(
    new THREE.BoxGeometry(sideAllowM, sideJambHeight, frameDepth),
    frameMat
  );
  leftJamb.position.set(-totalWidthM / 2 + sideAllowM / 2, bottomAllowM + sideJambHeight / 2, 0);
  leftJamb.castShadow = true;
  leftJamb.receiveShadow = true;
  outerGroup.add(leftJamb);

  const rightJamb = leftJamb.clone();
  rightJamb.position.x = totalWidthM / 2 - sideAllowM / 2;
  outerGroup.add(rightJamb);

  assembly.add(outerGroup);

  const startX = -(totalWidthM - 2 * sideAllowM) / 2;
  const panelBaseY = bottomAllowM + bottomLSectionM;

  let barHeightM = 0.01;
  let barDepthM = 0.01;
  if (config.material === 'material_b') {
    barHeightM = 0.02;
    barDepthM = 0.02;
  } else if (config.material === 'material_c') {
    if (config.rectangularTubeOrientation === '25mm_face') {
      barHeightM = 0.025;
      barDepthM = 0.012;
    } else {
      barHeightM = 0.012;
      barDepthM = 0.025;
    }
  }

  const latchIdx = getLatchLeafIndex(config.folds);
  const adjIdx = config.folds >= 2 ? latchIdx - 1 : -1;

  for (let idx = 0; idx < config.folds; idx++) {
    const panel = new THREE.Group();
    panel.name = `Panel_${idx + 1}`;
    const stileW = 0.035;
    const stileD = 0.035;

    const stileGeo = new THREE.BoxGeometry(stileW, leafHeightM, stileD);
    const leftStile = new THREE.Mesh(stileGeo, frameMat);
    leftStile.position.set(stileW / 2, leafHeightM / 2, 0);
    leftStile.castShadow = true;
    panel.add(leftStile);

    const rightStile = new THREE.Mesh(stileGeo, frameMat);
    rightStile.position.set(leafWidthM - stileW / 2, leafHeightM / 2, 0);
    rightStile.castShadow = true;
    panel.add(rightStile);

    const railGeo = new THREE.BoxGeometry(leafWidthM - 2 * stileW, stileW, stileD);
    const topRail = new THREE.Mesh(railGeo, frameMat);
    topRail.position.set(leafWidthM / 2, leafHeightM - stileW / 2, 0);
    topRail.castShadow = true;
    panel.add(topRail);

    const bottomRail = new THREE.Mesh(railGeo, frameMat);
    bottomRail.position.set(leafWidthM / 2, stileW / 2, 0);
    bottomRail.castShadow = true;
    panel.add(bottomRail);

    if (config.glassType !== 'no_glass') {
      dist.parts.forEach((part) => {
        const partH = (part.endY - part.startY) * scale;
        const pane = new THREE.Mesh(
          new THREE.BoxGeometry(leafWidthM - 2 * stileW, partH, 0.006),
          glassMat
        );
        pane.position.set(leafWidthM / 2, part.startY * scale + partH / 2, 0);
        panel.add(pane);
      });
    }

    if (hasCenterMember) {
      const mH = dist.memberMm * scale;
      const mW = leafWidthM - 2 * stileW;
      const mY = leafHeightM / 2;
      if (config.centerMember === 'band_150') {
        const band = new THREE.Mesh(new THREE.BoxGeometry(mW, mH, stileD), frameMat);
        band.position.set(leafWidthM / 2, mY, 0);
        band.castShadow = true;
        band.receiveShadow = true;
        panel.add(band);
      } else {
        const flange = new THREE.Mesh(new THREE.BoxGeometry(mW, mH, 0.006), frameMat);
        flange.position.set(leafWidthM / 2, mY, stileD / 2 - 0.003);
        flange.castShadow = true;
        panel.add(flange);

        const web = new THREE.Mesh(new THREE.BoxGeometry(mW, 0.006, stileD), frameMat);
        web.position.set(leafWidthM / 2, mY, 0);
        web.castShadow = true;
        panel.add(web);
      }
    }

    const innerSpan = leafWidthM - 2 * stileW;
    dist.parts.forEach((part) => {
      part.barsY.forEach((barYmm) => {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(innerSpan, barHeightM, barDepthM),
          frameMat
        );
        bar.position.set(leafWidthM / 2, barYmm * scale, 0);
        bar.castShadow = true;
        panel.add(bar);
      });
    });

    dist.parts.forEach((part) => {
      const segH = (part.endY - part.startY) * scale;
      const segCenterY = part.startY * scale + segH / 2;
      if (config.material === 'material_a') {
        if (config.verticalBars === 'one_center') {
          const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.01, segH, 0.01), frameMat);
          vBar.position.set(leafWidthM / 2, segCenterY, 0);
          vBar.castShadow = true;
          panel.add(vBar);
        } else if (config.verticalBars === 'two_center_100mm') {
          const offset = 0.05;
          const vGeo = new THREE.BoxGeometry(0.01, segH, 0.01);
          const leftV = new THREE.Mesh(vGeo, frameMat);
          leftV.position.set(leafWidthM / 2 - offset, segCenterY, 0);
          leftV.castShadow = true;
          panel.add(leftV);
          const rightV = new THREE.Mesh(vGeo, frameMat);
          rightV.position.set(leafWidthM / 2 + offset, segCenterY, 0);
          rightV.castShadow = true;
          panel.add(rightV);
        }
      } else {
        const vTube = new THREE.Mesh(
          new THREE.BoxGeometry(barHeightM, segH, barDepthM),
          frameMat
        );
        vTube.position.set(leafWidthM / 2, segCenterY, 0);
        vTube.castShadow = true;
        panel.add(vTube);
      }
    });

    const hingeXs: number[] = [];
    if (idx !== latchIdx) hingeXs.push(0);
    if (idx === config.folds - 1) hingeXs.push(leafWidthM);
    hingeXs.forEach((hx) => {
      dist.hingeYs.forEach((hyMm) => {
        const hinge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.007, 0.007, 0.045, 16),
          hingeMat
        );
        hinge.position.set(hx, hyMm * scale, 0.031);
        panel.add(hinge);
      });
    });

    // Handrop & Mortise Lock sit at the exact center of the 150 mm / 65 mm center member;
    // 6" handles sit slightly upward ("little bit up side") for natural reach.
    const lockCenterY = hasCenterMember
      ? leafHeightM / 2
      : Math.min(leafHeightM - 0.28, leafHeightM / 2 + 0.08);
    const handleOutY = Math.min(leafHeightM - 0.25, leafHeightM / 2 + 0.09);
    const needsHandropSubPlate = !hasCenterMember;

    // Center Latch Leaf (inside Handrop OR Mortise Lock + outside 6" arched pull handle)
    if (idx === latchIdx) {
      const stileX = 0.0175;

      // Outside (+Z): 6-inch SS arched pull handle on latch leaf meeting stile
      const outPullLatch = createArchedPullHandle6Inch(ssMat, chromeMat);
      outPullLatch.position.set(stileX, handleOutY, stileD / 2);
      panel.add(outPullLatch);

      // Inside (-Z): either Laxmi Mortise Lock OR 10-inch SS Handrop
      if (config.lockType === 'mortise_lock') {
        const dir = 1;

        const roseGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.008, 24);
        const rose = new THREE.Mesh(roseGeo, ssMat);
        rose.rotation.x = Math.PI / 2;
        rose.position.set(stileX, lockCenterY + 0.045, -0.0215);
        panel.add(rose);

        const neckGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.032, 12);
        const neck = new THREE.Mesh(neckGeo, chromeMat);
        neck.rotation.x = Math.PI / 2;
        neck.position.set(stileX, lockCenterY + 0.045, -0.0375);
        panel.add(neck);

        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.022, 0.016), chromeMat);
        bridge.position.set(stileX + dir * 0.026, lockCenterY + 0.045, -0.0535);
        panel.add(bridge);

        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.15, 24), ssMat);
        grip.position.set(stileX + dir * 0.046, lockCenterY + 0.045 - 0.066, -0.0535);
        grip.castShadow = true;
        panel.add(grip);

        [0.077, -0.077].forEach((capOffset) => {
          const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.0118, 0.0118, 0.006, 24),
            chromeMat
          );
          cap.position.set(
            stileX + dir * 0.046,
            lockCenterY + 0.045 - 0.066 + capOffset,
            -0.0535
          );
          panel.add(cap);
        });

        const plateW = 0.045;
        const plateH = 0.25;
        const cornerR = 0.02;
        const plateShape = new THREE.Shape();
        plateShape.moveTo(-0.0025, -plateH / 2);
        plateShape.lineTo(plateW / 2 - cornerR, -plateH / 2);
        plateShape.quadraticCurveTo(plateW / 2, -plateH / 2, plateW / 2, -0.105);
        plateShape.lineTo(plateW / 2, plateH / 2 - cornerR);
        plateShape.quadraticCurveTo(plateW / 2, plateH / 2, plateW / 2 - cornerR, plateH / 2);
        plateShape.lineTo(-0.0025, plateH / 2);
        plateShape.quadraticCurveTo(-plateW / 2, plateH / 2, -plateW / 2, plateH / 2 - cornerR);
        plateShape.lineTo(-plateW / 2, -0.105);
        plateShape.quadraticCurveTo(-plateW / 2, -plateH / 2, -0.0025, -plateH / 2);

        const lockPlate = new THREE.Mesh(
          new THREE.ExtrudeGeometry(plateShape, { depth: 0.005, bevelEnabled: false }),
          ssMat
        );
        lockPlate.position.set(stileX + 0.004, lockCenterY - 0.02, -0.0225);
        lockPlate.castShadow = true;
        panel.add(lockPlate);

        const cylinder = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0105, 0.0105, 0.01, 24),
          brassMat
        );
        cylinder.rotation.x = Math.PI / 2;
        cylinder.position.set(stileX + 0.004, lockCenterY - 0.07, -0.0275);
        panel.add(cylinder);

        const keyhole = new THREE.Mesh(
          new THREE.BoxGeometry(0.0025, 0.009, 0.002),
          new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 })
        );
        keyhole.position.set(stileX + 0.004, lockCenterY - 0.07, -0.033);
        panel.add(keyhole);

        [-0.1, 0.1].forEach((sy) => {
          [-0.011, 0.011].forEach((sx) => {
            const screw = new THREE.Mesh(
              new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 12),
              chromeMat
            );
            screw.rotation.x = Math.PI / 2;
            screw.position.set(stileX + 0.004 + sx, lockCenterY - 0.02 + sy, -0.0235);
            panel.add(screw);
          });
        });
      } else {
        // 10-inch SS Handrop (Aldrop) centered on the 150 mm center member
        const handrop = createHandrop10Inch(
          ssMat,
          chromeMat,
          brassMat,
          recessMat,
          needsHandropSubPlate
        );
        handrop.position.set(stileX, lockCenterY, -stileD / 2);
        panel.add(handrop);
      }
    }

    // Adjacent Center Fold (when folds >= 2): 6" SS arched pull handle on BOTH inside & outside
    if (idx === adjIdx) {
      const adjStileX = leafWidthM - 0.0175;

      // Outside (+Z): 6-inch SS arched pull handle slightly upward across center seam
      const outPullAdj = createArchedPullHandle6Inch(ssMat, chromeMat);
      outPullAdj.position.set(adjStileX, handleOutY, stileD / 2);
      panel.add(outPullAdj);

      // Inside (-Z): keeper for handrop centered on 150 mm member + 6" SS arched pull handle above it
      if (config.lockType !== 'mortise_lock') {
        const keeper = createHandropKeeper(ssMat, brassMat);
        keeper.position.set(adjStileX, lockCenterY, -stileD / 2);
        panel.add(keeper);
      }

      const inPullAdj = createArchedPullHandle6Inch(ssMat, chromeMat);
      inPullAdj.rotation.y = Math.PI;
      const adjInsideHandleY =
        config.lockType === 'mortise_lock' ? handleOutY : lockCenterY + 0.135;
      inPullAdj.position.set(adjStileX, adjInsideHandleY, -stileD / 2);
      panel.add(inPullAdj);
    }

    // SS Flush Bolt on every panel (top inside)
    const boltX = idx < latchIdx ? leafWidthM - 0.0175 : 0.0175;
    const boltY = leafHeightM - 0.035 - 0.12;
    const bolt = createFlushBoltGroup(ssMat, chromeMat, recessMat);
    bolt.rotation.y = Math.PI;
    bolt.position.set(boltX, boltY, -0.035 / 2);
    bolt.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.castShadow = true;
    });
    panel.add(bolt);

    panel.position.set(startX + idx * (leafWidthM + gapM), panelBaseY, 0);
    assembly.add(panel);
    panels.push(panel);
  }

  if (includeFloorGrid) {
    const shadowFloorGeo = new THREE.PlaneGeometry(totalWidthM * 2.5, totalWidthM * 2.5);
    shadowFloorGeo.rotateX(-Math.PI / 2);
    const shadowFloor = new THREE.Mesh(
      shadowFloorGeo,
      new THREE.ShadowMaterial({ opacity: 0.35 })
    );
    shadowFloor.position.y = 0;
    shadowFloor.receiveShadow = true;
    assembly.add(shadowFloor);

    const grid = new THREE.GridHelper(totalWidthM * 2.2, 20, 0x94a3b8, 0xe2e8f0);
    grid.position.y = -0.001;
    assembly.add(grid);
  }

  updateDoorKinematics(panels, config, allowances, config.openPercentage);
  return { assembly, panels };
}
