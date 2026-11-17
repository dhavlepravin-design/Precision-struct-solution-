import type {
  AllowancesConfig,
  BarDistributionResult,
  BomItem,
  CenterMemberType,
  DoorConfig,
  PricingConfig,
  QuoteBreakdown,
  UnitType,
} from '../types/door';

export const BUSINESS_PHONE_DISPLAY = '+91 70282 46900';
export const BUSINESS_PHONE_RAW = '7028246900';

export const defaultAllowances: AllowancesConfig = {
  topFrameAllowance: 45,
  bottomFrameAllowance: 10,
  topLSection: 0,
  bottomLSection: 0,
  centerMemberAllowance: 150,
  minHorizontalSpacing: 100,
  hingeGap: 4,
  hingeFromEnd: 300,
  tSectionHeight: 65,
  sideFrameAllowance: 40,
};

export const defaultPricing: PricingConfig = {
  baseRatePerSqFt: 450,
  latchLockPrice: 2500,
  mosquitoWindowPrice: 2600,
  toughenedGlassExtraPerSqFt: 50,
  oneWayMirrorExtraPerSqFt: 50,
  installationChargePerSqFt: 40,
  gstPercentage: 18,
  currencySymbol: '₹',
  businessPhone: '+917028246900',
};

export const initialDoorConfig: DoorConfig = {
  unit: 'mm',
  width: 2400,
  height: 2100,
  widthMm: 2400,
  heightMm: 2100,
  folds: 4,
  material: 'material_a',
  horizontalBarCount: 14,
  verticalBars: 'two_center_100mm',
  rectangularTubeOrientation: '25mm_face',
  lockType: 'mortise_lock',
  mortiseModification: 'remove_150mm_center',
  centerMember: 'band_150',
  handleStyle: 'contemporary_pull',
  finishColor: 'white',
  glassType: 'clear_4mm',
  mosquitoWindowCount: 0,
  openPercentage: 0,
};

export function getLatchLeafIndex(folds: number): number {
  return folds <= 1 ? 0 : Math.ceil(folds / 2);
}

export function toMm(value: number, unit: UnitType): number {
  if (isNaN(value) || value <= 0) return 0;
  switch (unit) {
    case 'mm':
      return Math.round(value);
    case 'inches':
      return Math.round(value * 25.4);
    case 'feet':
      return Math.round(value * 304.8);
    default:
      return Math.round(value);
  }
}

export function fromMm(valueMm: number, unit: UnitType): number {
  if (isNaN(valueMm) || valueMm <= 0) return 0;
  switch (unit) {
    case 'mm':
      return Math.round(valueMm);
    case 'inches':
      return Number((valueMm / 25.4).toFixed(1));
    case 'feet':
      return Number((valueMm / 304.8).toFixed(2));
    default:
      return valueMm;
  }
}

export function getUsableHeight(
  heightMm: number,
  allowances: AllowancesConfig,
  centerMemberArg: boolean | number
) {
  const topAllowanceTotal = allowances.topFrameAllowance + allowances.topLSection;
  const bottomAllowanceTotal = allowances.bottomFrameAllowance + allowances.bottomLSection;
  let usableHeight = heightMm - topAllowanceTotal - bottomAllowanceTotal;
  let isCenterMemberSubtracted = false;
  const deduction =
    typeof centerMemberArg === 'boolean'
      ? centerMemberArg
        ? allowances.centerMemberAllowance
        : 0
      : centerMemberArg;
  if (deduction > 0) {
    usableHeight -= deduction;
    isCenterMemberSubtracted = true;
  }
  return {
    usableHeight: Math.max(usableHeight, 200),
    topAllowanceTotal,
    bottomAllowanceTotal,
    isCenterMemberSubtracted,
  };
}

export function getPanelDimensions(config: DoorConfig, allowances: AllowancesConfig) {
  const hingeGapsTotal = (config.folds - 1) * allowances.hingeGap;
  const totalClearWidth = config.widthMm - 2 * allowances.sideFrameAllowance;
  const panelWidth = Math.max((totalClearWidth - hingeGapsTotal) / config.folds, 150);
  return {
    panelWidth: Number(panelWidth.toFixed(1)),
    outerFrameWidth: config.widthMm,
    outerFrameHeight: config.heightMm,
    totalClearWidth,
    hingeGapsTotal,
  };
}

export function getCenterMemberHeightMm(
  centerMember: CenterMemberType,
  allowances: AllowancesConfig
): number {
  if (centerMember === 't_section_65') return allowances.tSectionHeight;
  if (centerMember === 'band_150') return allowances.centerMemberAllowance;
  return 0;
}

export function calculateBarDistribution(
  config: DoorConfig,
  allowances: AllowancesConfig
): BarDistributionResult {
  const leafHeight = Math.max(
    config.heightMm -
      (allowances.topFrameAllowance +
        allowances.bottomFrameAllowance +
        allowances.topLSection +
        allowances.bottomLSection),
    200
  );
  const innerHeight = Math.max(leafHeight - 70, 100);
  const memberMm = getCenterMemberHeightMm(config.centerMember, allowances);
  const minSpacing = allowances.minHorizontalSpacing;
  const centerY = leafHeight / 2;
  const partHeight = memberMm > 0 ? Math.max((innerHeight - memberMm) / 2, 50) : innerHeight;

  const rawParts =
    memberMm > 0
      ? [
          { startY: 35, endY: centerY - memberMm / 2 },
          { startY: centerY + memberMm / 2, endY: leafHeight - 35 },
        ]
      : [{ startY: 35, endY: leafHeight - 35 }];

  const totalBars = Math.max(config.horizontalBarCount, 0);
  const barsPerPart =
    rawParts.length === 1
      ? [totalBars]
      : [Math.floor(totalBars / 2), Math.ceil(totalBars / 2)];

  let minFoundSpacing = Infinity;
  const parts = rawParts.map((part, idx) => {
    const span = part.endY - part.startY;
    const count = barsPerPart[idx];
    const step = span / (count + 1);
    if (count > 0) {
      minFoundSpacing = Math.min(minFoundSpacing, step);
    }
    const barsY: number[] = [];
    for (let i = 1; i <= count; i++) {
      barsY.push(part.startY + i * step);
    }
    return { ...part, barsY };
  });

  if (!isFinite(minFoundSpacing)) {
    minFoundSpacing = rawParts.length === 1 ? innerHeight : partHeight;
  }

  const maxAllowedBars = Math.max(Math.floor(partHeight / minSpacing) - 1, 0) * rawParts.length;
  const isValidSpacing = totalBars === 0 || minFoundSpacing >= minSpacing;
  const hingeOffset = Math.min(allowances.hingeFromEnd, leafHeight / 3);
  const hingeYs = [hingeOffset, leafHeight - hingeOffset];

  return {
    memberMm,
    leafHeight,
    shutterMm: 35,
    innerHeight,
    partHeight,
    lowerStartY: parts[0].startY,
    lowerEndY: parts[0].endY,
    upperStartY: parts[parts.length - 1].startY,
    upperEndY: parts[parts.length - 1].endY,
    memberBottomY: centerY - memberMm / 2,
    memberTopY: centerY + memberMm / 2,
    parts,
    barsPerPart,
    spacing: Number(minFoundSpacing.toFixed(1)),
    isValidSpacing,
    maxAllowedBars,
    hingeYs,
    warning: isValidSpacing
      ? undefined
      : `Warning: Spacing (${minFoundSpacing.toFixed(1)} mm) is below the minimum manufacturing constraint of ${minSpacing} mm. Recommended maximum bars for this height: ${maxAllowedBars}.`,
  };
}

export function calculateQuote(config: DoorConfig, pricing: PricingConfig): QuoteBreakdown {
  const widthFt = config.widthMm / 304.8;
  const heightFt = config.heightMm / 304.8;
  const areaSqFt = Number((widthFt * heightFt).toFixed(2));
  const areaSqM = Number(((config.widthMm / 1000) * (config.heightMm / 1000)).toFixed(2));
  const basePrice = Math.round(areaSqFt * pricing.baseRatePerSqFt);
  const lockPrice = config.lockType === 'mortise_lock' ? pricing.latchLockPrice : 0;
  const mosquitoCount = Math.max(0, Math.floor(config.mosquitoWindowCount || 0));
  const mosquitoMeshPrice = mosquitoCount > 0 ? mosquitoCount * pricing.mosquitoWindowPrice : 0;
  let glassUpgradePrice = 0;
  if (config.glassType === 'toughened') {
    glassUpgradePrice = Math.round(areaSqFt * pricing.toughenedGlassExtraPerSqFt);
  } else if (config.glassType === 'one_way_mirror') {
    glassUpgradePrice = Math.round(areaSqFt * pricing.oneWayMirrorExtraPerSqFt);
  }
  const finishUpgradePrice = 0;
  const subtotal = basePrice + lockPrice + mosquitoMeshPrice + glassUpgradePrice + finishUpgradePrice;
  const estimatedGst = Math.round((subtotal * pricing.gstPercentage) / 100);
  const totalEstimate = subtotal + estimatedGst;

  return {
    widthFt: Number(widthFt.toFixed(2)),
    heightFt: Number(heightFt.toFixed(2)),
    areaSqFt,
    areaSqM,
    basePrice,
    lockPrice,
    mosquitoMeshPrice,
    glassUpgradePrice,
    finishUpgradePrice,
    subtotal,
    estimatedGst,
    totalEstimate,
  };
}

export function generateBomList(config: DoorConfig, allowances: AllowancesConfig): BomItem[] {
  const { panelWidth } = getPanelDimensions(config, allowances);
  const dist = calculateBarDistribution(config, allowances);
  const hasCenterMember = dist.memberMm > 0;
  const items: BomItem[] = [];

  items.push({
    component: 'Outer Frame - Top Header',
    section: '40 × 40 mm MS Outer Box',
    lengthMm: config.widthMm,
    quantity: 1,
    notes: 'Mitred ends for weather sealed perimeter',
  });
  items.push({
    component: 'Outer Frame - Side Jambs',
    section: '40 × 40 mm MS Outer Box',
    lengthMm: config.heightMm,
    quantity: 2,
    notes: 'Pre-drilled anchor holes for wall installation',
  });
  items.push({
    component: 'Outer Frame - Bottom Threshold',
    section: '40 × 10 mm MS Flat Threshold',
    lengthMm: config.widthMm,
    quantity: 1,
    notes: 'Low profile threshold channel (10mm allowance)',
  });

  const stileLength =
    config.heightMm -
    (allowances.topFrameAllowance +
      allowances.bottomFrameAllowance +
      allowances.topLSection +
      allowances.bottomLSection);

  items.push({
    component: 'Panel Vertical Stiles',
    section: '35 × 20 mm MS Perimeter Shutter Tube',
    lengthMm: Math.round(stileLength),
    quantity: config.folds * 2,
    notes: '2 vertical members per folding leaf',
  });
  items.push({
    component: 'Panel Top & Bottom Rails',
    section: '35 × 20 mm MS Perimeter Shutter Tube',
    lengthMm: Math.round(panelWidth),
    quantity: config.folds * 2,
    notes: 'Cross-members welded into stiles',
  });

  if (hasCenterMember) {
    items.push({
      component:
        config.centerMember === 't_section_65'
          ? 'Center Horizontal T-Section Member'
          : 'Center Horizontal 150 mm Solid Member',
      section:
        config.centerMember === 't_section_65'
          ? `${dist.memberMm} mm high MS T-Section`
          : `${dist.memberMm} mm high MS Flat Member (solid, no glass)`,
      lengthMm: Math.round(panelWidth - 70),
      quantity: config.folds,
      notes: `One per leaf at exact center (${Math.round(dist.leafHeight / 2)} mm from leaf bottom); divides leaf into 2 parts of ${Math.round(dist.partHeight)} mm`,
    });
  }

  if (config.horizontalBarCount > 0) {
    let barSection = '10 × 10 mm Solid MS Square Bar';
    if (config.material === 'material_b') {
      barSection = '20 × 20 mm Hollow MS Square Tube';
    } else if (config.material === 'material_c') {
      barSection =
        config.rectangularTubeOrientation === '25mm_face'
          ? '25 × 12 mm MS Rectangular Tube (25mm Face Forward)'
          : '25 × 12 mm MS Rectangular Tube (12mm Face Forward)';
    }
    items.push({
      component: 'Horizontal Intermediate Grille Bars',
      section: barSection,
      lengthMm: Math.round(panelWidth - 40),
      quantity: config.horizontalBarCount * config.folds,
      notes: hasCenterMember
        ? `Split by center member: ${dist.barsPerPart[1]} upper + ${dist.barsPerPart[0]} lower per leaf, ${config.folds} leaves`
        : `Evenly spaced across ${config.folds} panels`,
    });
  }

  const verticalSegments = hasCenterMember ? 2 : 1;
  const verticalCutLen = Math.round(hasCenterMember ? dist.partHeight : dist.innerHeight);
  const verticalNote = hasCenterMember
    ? 'Divided at center member: upper + lower piece per leaf'
    : 'Centered on each folding leaf';

  if (config.material === 'material_a') {
    if (config.verticalBars === 'one_center') {
      items.push({
        component: 'Center Vertical Bar',
        section: '10 × 10 mm Solid MS Square Bar',
        lengthMm: verticalCutLen,
        quantity: config.folds * verticalSegments,
        notes: verticalNote,
      });
    } else if (config.verticalBars === 'two_center_100mm') {
      items.push({
        component: 'Twin Center Vertical Bars',
        section: '10 × 10 mm Solid MS Square Bar',
        lengthMm: verticalCutLen,
        quantity: config.folds * 2 * verticalSegments,
        notes: hasCenterMember
          ? 'Pair spaced 100mm apart, divided at center member'
          : 'Pair spaced 100mm apart at leaf center',
      });
    }
  } else if (config.material === 'material_b') {
    items.push({
      component: 'Center Vertical Tube',
      section: '20 × 20 mm Hollow MS Square Tube',
      lengthMm: verticalCutLen,
      quantity: config.folds * verticalSegments,
      notes: hasCenterMember ? verticalNote : '1 center vertical tube per fold',
    });
  } else {
    items.push({
      component: 'Center Vertical Rectangular Tube',
      section: '25 × 12 mm MS Rectangular Tube',
      lengthMm: verticalCutLen,
      quantity: config.folds * verticalSegments,
      notes: hasCenterMember ? verticalNote : '1 center vertical tube per fold',
    });
  }

  const latchIdx = getLatchLeafIndex(config.folds);
  const hasAdjacentFold = config.folds >= 2 && latchIdx > 0;
  const pullHandleQty = hasAdjacentFold ? 3 : 1;

  if (config.lockType === 'mortise_lock') {
    const lockLocation =
      config.centerMember === 'band_150'
        ? 'Lock box fitted on 150 mm center member'
        : config.centerMember === 't_section_65'
          ? 'Lock box fitted at 65 mm T-section center member height'
          : 'Lock box fitted at leaf center (no center member)';
    items.push({
      component: 'Laxmi SS 304 Mortise Lock (inside plate + key + lever)',
      section: 'SS 304 Mortise Lock, brass key cylinder & inside lever handle',
      lengthMm: 250,
      quantity: 1,
      notes: `Inside face of latch leaf (F${latchIdx + 1}). ${lockLocation}`,
    });
  } else {
    items.push({
      component: '10 inch SS Handrop / Aldrop Lock Assembly',
      section: '250 mm Heavy-Duty SS 304 Sliding Bolt, Brass Rivet Plates, Slotted Drop-Hasp & Staple',
      lengthMm: 250,
      quantity: 1,
      notes: hasAdjacentFold
        ? `Mounted on inside face of latch leaf (F${latchIdx + 1}) locking into keeper on adjacent fold (F${latchIdx})`
        : `Mounted on inside face of leaf (F${latchIdx + 1})`,
    });
  }

  items.push({
    component: '6 inch Arched SS Pull Handle (150 mm)',
    section: '150 × 22 mm SS 304 Arched Flat-Strap D-Pull Handle (4 Screws each)',
    lengthMm: 150,
    quantity: pullHandleQty,
    notes: hasAdjacentFold
      ? `1 inside adjacent fold (F${latchIdx}) beside ${config.lockType === 'mortise_lock' ? 'mortise lock' : 'handrop'} + 2 outside on both center folds (F${latchIdx} & F${latchIdx + 1})`
      : 'Mounted on outside face of door leaf',
  });

  items.push({
    component: 'Towerbolt Push-Lock (SS Scalloped Plate & Cup)',
    section: 'SS 304 Flush Push-Lock Towerbolt (156 mm Plate, Recessed Oval Cup & Pin)',
    lengthMm: 156,
    quantity: config.folds,
    notes: 'One on every fold, inside face at the top, on the stile toward the center latch',
  });

  items.push({
    component: 'Heavy-Duty Bearing Butt Hinges',
    section: '100 mm Stainless Steel / MS Ball Bearing Hinge',
    lengthMm: 100,
    quantity: config.folds * 2,
    notes: `2 per joint: ${allowances.hingeFromEnd} mm from top and ${allowances.hingeFromEnd} mm from bottom of each leaf. No hinge at center.`,
  });

  return items;
}

export function getFinishLabel(finishColor: DoorConfig['finishColor']): string {
  switch (finishColor) {
    case 'white':
      return 'White (Powder Coat)';
    case 'ivory':
      return 'Ivory (Powder Coat)';
    case 'black':
      return 'Black (Powder Coat)';
    case 'grey':
      return 'Grey (Powder Coat)';
  }
}

export function getMaterialLabel(config: DoorConfig): string {
  if (config.material === 'material_a') return '10 × 10 mm Solid MS Square Bar';
  if (config.material === 'material_b') return '20 × 20 mm MS Square Tube';
  return `25 × 12 mm MS Rectangular Tube (${
    config.rectangularTubeOrientation === '25mm_face' ? '25mm Front' : '12mm Front'
  })`;
}

export function getGlassLabel(glassType: DoorConfig['glassType']): string {
  switch (glassType) {
    case 'clear_4mm':
      return '4 mm Clear Glass';
    case 'toughened':
      return '4 mm Toughened Glass';
    case 'one_way_mirror':
      return 'One-Way Mirror Glass';
    case 'no_glass':
      return 'Open Grille (No Glass)';
  }
}

export function getCenterMemberLabel(centerMember: CenterMemberType): string {
  if (centerMember === 'band_150') return '150 mm Solid Member at Center';
  if (centerMember === 't_section_65') return '65 mm T-Section at Center';
  return 'None';
}

export function buildWhatsAppSummary(
  config: DoorConfig,
  quote: QuoteBreakdown,
  customerLine?: string
): string {
  const materialLabel = getMaterialLabel(config);
  const lockLabel =
    config.lockType === 'mortise_lock'
      ? `Mortise Lock (${
          config.centerMember === 'band_150'
            ? 'on 150mm Center Member'
            : config.centerMember === 't_section_65'
              ? 'at 65mm T-Section Center Member'
              : 'No Center Member'
        }) + 6" SS Pull Handles (Adj. Fold Inside & Both Center Folds Outside)`
      : '10" SS Handrop Lock (Inside) + 6" SS Pull Handles (Adj. Fold Inside & Both Center Folds Outside)';
  const finishLabel = getFinishLabel(config.finishColor);
  const glassLabel = getGlassLabel(config.glassType);
  const verticalLabel =
    config.material === 'material_a'
      ? config.verticalBars === 'none'
        ? 'None'
        : config.verticalBars === 'one_center'
          ? '1 Center Bar (10×10 mm)'
          : '2 Center Bars (100 mm Spacing)'
      : '1 Center Vertical Tube per fold';

  return [
    '*PRECISION STRUCT SOLUTION - FRENCH DOOR ENQUIRY*',
    'Pune, Maharashtra, India | +91 70282 46900',
    '----------------------------------------',
    customerLine ? `Customer: ${customerLine}` : '',
    `Dimensions: ${config.widthMm} mm × ${config.heightMm} mm (${quote.widthFt} ft × ${quote.heightFt} ft)`,
    `Panel Count: ${config.folds} Folds (Outward Opening)`,
    `Material: ${materialLabel}`,
    `Horizontal Bars: ${config.horizontalBarCount} bars per fold`,
    `Vertical Bars: ${verticalLabel}`,
    `Lock & Handle: ${lockLabel}`,
    `Center Member: ${getCenterMemberLabel(config.centerMember)}`,
    `Hinges: Top & bottom only (${defaultAllowances.hingeFromEnd} mm from each end)`,
    `Finish: ${finishLabel}`,
    `Glass Option: ${glassLabel}`,
    config.mosquitoWindowCount > 0
      ? `Mosquito Windows: ${config.mosquitoWindowCount} nos (SS 304 Mesh)`
      : 'Mosquito Windows: None',
    '----------------------------------------',
    `Total Area: ${quote.areaSqFt} sq ft (${quote.areaSqM} m²)`,
    `Base Fabrication: ₹${quote.basePrice.toLocaleString('en-IN')} (₹450/sq ft)`,
    quote.lockPrice > 0 ? `Lock Hardware: ₹${quote.lockPrice.toLocaleString('en-IN')}` : '',
    quote.mosquitoMeshPrice > 0
      ? `Mosquito Windows (${config.mosquitoWindowCount} × ₹2,600): ₹${quote.mosquitoMeshPrice.toLocaleString('en-IN')}`
      : '',
    quote.glassUpgradePrice > 0
      ? `Glass Upgrade: ₹${quote.glassUpgradePrice.toLocaleString('en-IN')}`
      : '',
    `Subtotal: ₹${quote.subtotal.toLocaleString('en-IN')}`,
    `Estimated GST (18%): ₹${quote.estimatedGst.toLocaleString('en-IN')}`,
    `*TOTAL ESTIMATED QUOTE:* ₹${quote.totalEstimate.toLocaleString('en-IN')}`,
    '----------------------------------------',
    'Terms: 50% advance, 100% before dispatch. Transport extra at actuals upon delivery. Delivery: 15–20 working days.',
    'Website: https://precisionstructsolution.com',
  ]
    .filter(Boolean)
    .join('\n');
}
