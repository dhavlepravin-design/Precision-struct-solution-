export type UnitType = 'mm' | 'inches' | 'feet';
export type MaterialType = 'material_a' | 'material_b' | 'material_c';
export type VerticalBarOption = 'none' | 'one_center' | 'two_center_100mm';
export type RectangularTubeOrientation = '25mm_face' | '12mm_face';
export type LockType = 'handrop' | 'mortise_lock';
export type CenterMemberType = 'none' | 't_section_65' | 'band_150';
export type FinishColor = 'white' | 'ivory' | 'black' | 'grey';
export type GlassType = 'clear_4mm' | 'toughened' | 'one_way_mirror' | 'no_glass';

export interface DoorConfig {
  unit: UnitType;
  width: number;
  height: number;
  widthMm: number;
  heightMm: number;
  folds: number;
  material: MaterialType;
  horizontalBarCount: number;
  verticalBars: VerticalBarOption;
  rectangularTubeOrientation: RectangularTubeOrientation;
  lockType: LockType;
  mortiseModification: string;
  centerMember: CenterMemberType;
  handleStyle: string;
  finishColor: FinishColor;
  glassType: GlassType;
  mosquitoWindowCount: number;
  openPercentage: number;
}

export interface AllowancesConfig {
  topFrameAllowance: number;
  bottomFrameAllowance: number;
  topLSection: number;
  bottomLSection: number;
  centerMemberAllowance: number;
  minHorizontalSpacing: number;
  hingeGap: number;
  hingeFromEnd: number;
  tSectionHeight: number;
  sideFrameAllowance: number;
}

export interface PricingConfig {
  baseRatePerSqFt: number;
  latchLockPrice: number;
  mosquitoWindowPrice: number;
  toughenedGlassExtraPerSqFt: number;
  oneWayMirrorExtraPerSqFt: number;
  installationChargePerSqFt: number;
  gstPercentage: number;
  currencySymbol: string;
  businessPhone: string;
}

export interface QuoteBreakdown {
  widthFt: number;
  heightFt: number;
  areaSqFt: number;
  areaSqM: number;
  basePrice: number;
  lockPrice: number;
  mosquitoMeshPrice: number;
  glassUpgradePrice: number;
  finishUpgradePrice: number;
  subtotal: number;
  estimatedGst: number;
  totalEstimate: number;
}

export interface BarDistributionPart {
  startY: number;
  endY: number;
  barsY: number[];
}

export interface BarDistributionResult {
  memberMm: number;
  leafHeight: number;
  shutterMm: number;
  innerHeight: number;
  partHeight: number;
  lowerStartY: number;
  lowerEndY: number;
  upperStartY: number;
  upperEndY: number;
  memberBottomY: number;
  memberTopY: number;
  parts: BarDistributionPart[];
  barsPerPart: number[];
  spacing: number;
  isValidSpacing: boolean;
  maxAllowedBars: number;
  hingeYs: number[];
  warning?: string;
}

export interface BomItem {
  component: string;
  section: string;
  lengthMm: number;
  quantity: number;
  notes: string;
}

export interface CustomerDetails {
  name: string;
  phone: string;
  city: string;
}
