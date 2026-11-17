import React from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Grid,
  Info,
  KeyRound,
  Layers,
  Palette,
  Ruler,
} from 'lucide-react';
import {
  calculateBarDistribution,
  fromMm,
  getUsableHeight,
  toMm,
} from '../utils/doorMath';
import { NumericInput } from './NumericInput';
import type { AllowancesConfig, DoorConfig, PricingConfig, UnitType } from '../types/door';

interface ConfigWizardProps {
  config: DoorConfig;
  allowances: AllowancesConfig;
  pricing: PricingConfig;
  onChange: (patch: Partial<DoorConfig>) => void;
  activeStep: number;
  setActiveStep: (step: number) => void;
}

export const ConfigWizard: React.FC<ConfigWizardProps> = ({
  config,
  allowances,
  pricing,
  onChange,
  activeStep,
  setActiveStep,
}) => {
  const steps = [
    { id: 1, title: 'Dimensions', icon: Ruler },
    { id: 2, title: 'Folds', icon: Layers },
    { id: 3, title: 'Material', icon: Box },
    { id: 4, title: 'Members', icon: Grid },
    { id: 5, title: 'Hardware', icon: KeyRound },
    { id: 6, title: 'Finish & Glass', icon: Palette },
  ];

  const handleUnitChange = (unit: UnitType) => {
    onChange({
      unit,
      width: fromMm(config.widthMm, unit),
      height: fromMm(config.heightMm, unit),
    });
  };

  const handleWidthChange = (val: number) => {
    onChange({ width: val, widthMm: toMm(val, config.unit) });
  };

  const handleHeightChange = (val: number) => {
    onChange({ height: val, heightMm: toMm(val, config.unit) });
  };

  const dist = calculateBarDistribution(config, allowances);
  const { usableHeight } = getUsableHeight(config.heightMm, allowances, dist.memberMm);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 md:p-6 shadow-sm flex flex-col justify-between text-slate-900">
      <div>
        {/* Stepper Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-5 overflow-x-auto gap-1.5 scrollbar-none">
          {steps.map((step) => {
            const Icon = step.icon;
            const completed = activeStep > step.id;
            const current = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  current
                    ? 'bg-blue-600 text-white shadow-sm'
                    : completed
                      ? 'bg-slate-100 text-blue-700 hover:bg-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>
                  {step.id}. {step.title}
                </span>
                {completed && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
              </button>
            );
          })}
        </div>

        {/* Step 1: Dimensions */}
        {activeStep === 1 && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Step 1: Door Dimensions</h3>
                <p className="text-xs text-slate-500">
                  Enter outer masonry opening width and height
                </p>
              </div>
              <div className="flex bg-slate-100 p-1 rounded-lg text-xs border border-slate-200 shrink-0">
                {(['mm', 'inches', 'feet'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => handleUnitChange(unit)}
                    className={`px-3 py-1 rounded-md font-medium transition uppercase whitespace-nowrap ${
                      config.unit === unit
                        ? 'bg-blue-600 text-white font-semibold shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-slate-700">
                  <span className="font-semibold">Outer Width</span>
                  <span className="text-blue-700 font-mono tabular-nums font-medium">
                    {config.widthMm} mm / {(config.widthMm / 304.8).toFixed(2)} ft
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <NumericInput
                    value={config.width}
                    onValue={handleWidthChange}
                    ariaLabel="Outer Door Width"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base font-mono tabular-nums text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <span className="text-xs text-slate-500 font-mono uppercase">{config.unit}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {[1800, 2100, 2400, 3000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        onChange({ width: fromMm(preset, config.unit), widthMm: preset })
                      }
                      className="px-2 py-1 rounded bg-white text-[11px] font-mono tabular-nums text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-400 transition whitespace-nowrap"
                    >
                      {preset} mm ({(preset / 304.8).toFixed(1)}ft)
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-slate-700">
                  <span className="font-semibold">Outer Height</span>
                  <span className="text-blue-700 font-mono tabular-nums font-medium">
                    {config.heightMm} mm / {(config.heightMm / 304.8).toFixed(2)} ft
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <NumericInput
                    value={config.height}
                    onValue={handleHeightChange}
                    ariaLabel="Outer Door Height"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base font-mono tabular-nums text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <span className="text-xs text-slate-500 font-mono uppercase">{config.unit}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {[2100, 2400, 2700].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        onChange({ height: fromMm(preset, config.unit), heightMm: preset })
                      }
                      className="px-2 py-1 rounded bg-white text-[11px] font-mono tabular-nums text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-400 transition whitespace-nowrap"
                    >
                      {preset} mm ({(preset / 304.8).toFixed(1)}ft)
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Standard allowances applied: Top frame {allowances.topFrameAllowance}mm, Bottom
                threshold {allowances.bottomFrameAllowance}mm. Clear height inside center member:{' '}
                <strong className="text-slate-900 tabular-nums">{usableHeight} mm</strong>.
              </span>
            </div>
          </div>
        )}

        {/* Step 2: Folds */}
        {activeStep === 2 && (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Step 2: Number of Folds (Panels)
              </h3>
              <p className="text-xs text-slate-500">
                Number of concertina leaves determines panel width automatically.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[2, 3, 4, 5, 6].map((folds) => {
                const selected = config.folds === folds;
                const estPanel = Math.round(
                  (config.widthMm - 80 - (folds - 1) * allowances.hingeGap) / folds
                );
                return (
                  <button
                    key={folds}
                    type="button"
                    onClick={() => onChange({ folds })}
                    className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition text-center ${
                      selected
                        ? 'bg-blue-50 border-blue-600 text-slate-900 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-2xl font-bold font-mono tabular-nums text-blue-600">
                      {folds}
                    </span>
                    <span className="text-xs font-semibold">{folds} Folds</span>
                    <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                      ~{estPanel} mm/leaf
                    </span>
                    {selected && (
                      <span className="text-[11px] text-emerald-700 font-semibold">Selected</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong>Precision Outward Opening Guarantee:</strong> All panels fold towards the
                exterior. Exterior hinge placement ensures 100% unobstructed internal room space
                when open.
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Material */}
        {activeStep === 3 && (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Step 3: Manufacturing Material
              </h3>
              <p className="text-xs text-slate-500">
                Engineered mild steel profiles manufactured at Precision Struct Solution, Pune
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    material: 'material_a',
                    horizontalBarCount: config.horizontalBarCount || 14,
                  })
                }
                className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-3 ${
                  config.material === 'material_a'
                    ? 'bg-blue-50 border-blue-600 text-slate-900 shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                      Material A
                    </span>
                    {config.material === 'material_a' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-1">
                    10 × 10 mm Square MS Bar
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Solid square mild steel bar (NOT round bar). Classic French Georgian aesthetic
                    with slim, crisp lines.
                  </p>
                </div>
                <div className="text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200">
                  Standard ~14 bars/fold · Min 100mm spacing rule enforced
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChange({ material: 'material_b' })}
                className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-3 ${
                  config.material === 'material_b'
                    ? 'bg-blue-50 border-blue-600 text-slate-900 shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                      Material B
                    </span>
                    {config.material === 'material_b' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-1">
                    20 × 20 mm Square MS Tube
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Hollow box section with 1 center vertical tube per fold. Modern industrial
                    warehouse styling.
                  </p>
                </div>
                <div className="text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200">
                  Includes 1 vertical center tube · 0 to 14 horizontal bars
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChange({ material: 'material_c' })}
                className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-3 ${
                  config.material === 'material_c'
                    ? 'bg-blue-50 border-blue-600 text-slate-900 shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                      Material C
                    </span>
                    {config.material === 'material_c' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-1">
                    25 × 12 mm Rectangular Tube
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Contemporary slim architectural profile. Configurable face orientation (25mm
                    front vs 12mm front).
                  </p>
                </div>
                <div className="text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-200">
                  Slimline rectilinear tube · 1 vertical center tube
                </div>
              </button>
            </div>

            {config.material === 'material_c' && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-800">
                  Rectangular Tube Orientation:
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onChange({ rectangularTubeOrientation: '25mm_face' })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition whitespace-nowrap ${
                      config.rectangularTubeOrientation === '25mm_face'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                    }`}
                  >
                    25mm Broad Face Front
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ rectangularTubeOrientation: '12mm_face' })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition whitespace-nowrap ${
                      config.rectangularTubeOrientation === '12mm_face'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                    }`}
                  >
                    12mm Slim Edge Front
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Structural Members */}
        {activeStep === 4 && (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Step 4: Horizontal & Vertical Member Arrangement
              </h3>
              <p className="text-xs text-slate-500">
                Customize grille density with automatic minimum {allowances.minHorizontalSpacing}mm
                spacing check
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Horizontal Members per Leaf (0 to 14)
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-base font-mono tabular-nums font-bold text-blue-700">
                    {config.horizontalBarCount} Bars
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    (Spacing: {dist.spacing} mm)
                  </span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={14}
                step={1}
                value={config.horizontalBarCount}
                aria-label="Horizontal members per leaf"
                onChange={(e) => onChange({ horizontalBarCount: Number(e.target.value) })}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />

              <div className="flex justify-between text-[11px] text-slate-500">
                <span>0 (Open glass look)</span>
                <span>Standard: 14 bars</span>
                <span>Max: 14</span>
              </div>

              {!dist.isValidSpacing && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Spacing ({dist.spacing} mm) is below {allowances.minHorizontalSpacing}mm
                    minimum rule. Recommended max: {dist.maxAllowedBars} bars.
                  </span>
                  <button
                    type="button"
                    onClick={() => onChange({ horizontalBarCount: dist.maxAllowedBars })}
                    className="ml-auto underline text-xs font-bold text-blue-700 hover:text-blue-900 whitespace-nowrap"
                  >
                    Set {dist.maxAllowedBars} Bars
                  </button>
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-800">
                  Center Horizontal Member (exact center of each leaf):
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Divides every leaf into upper and lower parts. Glass, horizontal and vertical bars
                  split cleanly at the member.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: 'none',
                      title: 'No Center Member',
                      sub: 'Continuous single grille, no divider',
                    },
                    {
                      id: 't_section_65',
                      title: `${allowances.tSectionHeight} mm T-Section`,
                      sub: 'Slim horizontal T-section at center',
                    },
                    {
                      id: 'band_150',
                      title: `${allowances.centerMemberAllowance} mm Solid Member`,
                      sub: 'Wide solid band at handle/lock height',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ centerMember: opt.id })}
                    className={`p-3 rounded-xl border text-left transition ${
                      config.centerMember === opt.id
                        ? 'bg-blue-50 border-blue-600 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.title}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{opt.sub}</div>
                  </button>
                ))}
              </div>

              {dist.memberMm > 0 && (
                <div className="text-xs text-slate-600 font-mono tabular-nums">
                  Each part: {Math.round(dist.partHeight)} mm · Bars: {dist.barsPerPart[1]} upper +{' '}
                  {dist.barsPerPart[0]} lower
                </div>
              )}
            </div>

            {config.material === 'material_a' ? (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Vertical 10 × 10 mm Member Option:
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        id: 'none',
                        title: '1. No Vertical Bars',
                        sub: 'Horizontal ladder grille only',
                      },
                      {
                        id: 'one_center',
                        title: '2. One Center Bar',
                        sub: 'Single 10×10 mm bar centered per fold',
                      },
                      {
                        id: 'two_center_100mm',
                        title: '3. Twin Center Bars',
                        sub: 'Two 10×10 mm bars spaced 100mm apart',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange({ verticalBars: opt.id })}
                      className={`p-3 rounded-xl border text-left transition ${
                        config.verticalBars === opt.id
                          ? 'bg-blue-50 border-blue-600 text-slate-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold">{opt.title}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
                For{' '}
                <strong>
                  {config.material === 'material_b'
                    ? '20×20 mm Square Tube'
                    : '25×12 mm Rectangular Tube'}
                </strong>
                , one vertical tube is automatically centered on every fold as standard.
              </div>
            )}
          </div>
        )}

        {/* Step 5: Hardware */}
        {activeStep === 5 && (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Step 5: 10" Handrop, 6" Handles & Mortise Lock
              </h3>
              <p className="text-xs text-slate-500">
                Choose 10" SS Handrop or Mortise Lock inside the latch leaf, paired with 6" SS
                arched pull handles on the adjacent inside fold and outside both center folds
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => onChange({ lockType: 'handrop' })}
                className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-3 ${
                  config.lockType === 'handrop'
                    ? 'bg-blue-50 border-blue-600 text-slate-900 shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                      Choice A
                    </span>
                    {config.lockType === 'handrop' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-1">
                    10 inch SS Handrop + 6 inch Handles
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    10" (~250 mm) SS Handrop with drop-hasp & keeper fitted from inside on latch
                    leaf, plus 6" SS arched pull handle inside the adjacent fold and outside on
                    both center folds.
                  </p>
                </div>
                <div className="text-xs font-semibold text-emerald-700">Included in Base Price</div>
              </button>

              <button
                type="button"
                onClick={() => onChange({ lockType: 'mortise_lock' })}
                className={`p-4 rounded-xl border text-left transition flex flex-col justify-between gap-3 ${
                  config.lockType === 'mortise_lock'
                    ? 'bg-blue-50 border-blue-600 text-slate-900 shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                      Choice B
                    </span>
                    {config.lockType === 'mortise_lock' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-1 tabular-nums">
                    Mortise Lock + 6 inch Handles (+₹{pricing.latchLockPrice.toLocaleString('en-IN')})
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Laxmi SS 304 mortise lock with key & lever inside the latch leaf, plus 6" SS
                    arched pull handle inside the adjacent fold beside the lock and outside on
                    both center folds.
                  </p>
                </div>
                <div className="text-xs font-semibold text-blue-700 tabular-nums">
                  +₹{pricing.latchLockPrice.toLocaleString('en-IN')} Extra Hardware
                </div>
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-blue-200 text-xs text-slate-700">
              <strong>Hardware Placement ({config.folds >= 2 ? 'Center Meeting Folds' : 'Single Fold'}):</strong>{' '}
              {config.lockType === 'mortise_lock'
                ? 'Laxmi Mortise Lock mounted inside the latch leaf at center height'
                : '10" SS Handrop (with brass-rivet guide brackets, drop-hasp & padlock staple) mounted inside the latch leaf at center height'}
              {config.folds >= 2
                ? `, with a 6" SS arched pull handle beside it inside the adjacent fold and 6" SS pull handles fitted outside on both center folds.`
                : ' and a 6" SS arched pull handle fitted outside.'}{' '}
              {config.lockType === 'mortise_lock' && config.centerMember === 'none'
                ? 'Tip: Select a 65 mm T-section or 150 mm member in Step 4 to mount the lock on a solid horizontal bar.'
                : config.centerMember !== 'none'
                  ? `Mounted at ${config.centerMember === 'band_150' ? '150 mm solid member' : '65 mm T-section'} height.`
                  : ''}
            </div>
          </div>
        )}

        {/* Step 6: Finish & Glass */}
        {activeStep === 6 && (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Step 6: Finishes, Glass & Accessories
              </h3>
              <p className="text-xs text-slate-500">
                Powder coat colours (White, Ivory, Black, Grey) and glass options
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Architectural Powder Coat Finish:
              </span>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'white', name: 'White', hex: '#f5f5f4', sub: 'Popular' },
                    { id: 'ivory', name: 'Ivory', hex: '#efe6cf', sub: '' },
                    { id: 'black', name: 'Black', hex: '#18181b', sub: '' },
                    { id: 'grey', name: 'Grey', hex: '#71717a', sub: '' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChange({ finishColor: c.id })}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-2 text-center transition ${
                      config.finishColor === c.id
                        ? 'bg-blue-50 border-blue-600 text-slate-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className="w-6 h-6 rounded-full border border-slate-400 shadow-xs"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="text-xs">{c.name}</span>
                    {c.sub && (
                      <span className="text-[11px] text-blue-700 font-medium">{c.sub}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-slate-800">Glass Option:</span>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'clear_4mm', name: '4 mm Clear Glass', price: 'Included' },
                    {
                      id: 'toughened',
                      name: '4 mm Toughened Glass',
                      price: `+₹${pricing.toughenedGlassExtraPerSqFt}/sq ft`,
                    },
                    {
                      id: 'one_way_mirror',
                      name: 'One-Way Mirror Glass',
                      price: `+₹${pricing.oneWayMirrorExtraPerSqFt}/sq ft`,
                    },
                    { id: 'no_glass', name: 'Open Grille (No Glass)', price: 'Standard' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onChange({ glassType: g.id })}
                    className={`p-3 rounded-xl border text-left transition ${
                      config.glassType === g.id
                        ? 'bg-blue-50 border-blue-600 text-slate-900 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs">{g.name}</div>
                    <div className="text-[11px] text-blue-700 mt-1 tabular-nums">{g.price}</div>
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                config.mosquitoWindowCount > 0
                  ? 'bg-blue-50 border-blue-600 text-slate-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <div>
                <span className="text-xs font-bold text-slate-900">
                  Mosquito Windows (SS 304 High-Tensile Mesh)
                </span>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Select quantity · +₹{pricing.mosquitoWindowPrice.toLocaleString('en-IN')} per
                  window
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease mosquito window count"
                  onClick={() =>
                    onChange({
                      mosquitoWindowCount: Math.max(0, (config.mosquitoWindowCount || 0) - 1),
                    })
                  }
                  className="w-8 h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 text-base font-bold leading-none"
                >
                  -
                </button>
                <span className="w-8 text-center text-sm font-mono tabular-nums font-bold text-blue-700">
                  {config.mosquitoWindowCount || 0}
                </span>
                <button
                  type="button"
                  aria-label="Increase mosquito window count"
                  onClick={() =>
                    onChange({
                      mosquitoWindowCount: Math.min(20, (config.mosquitoWindowCount || 0) + 1),
                    })
                  }
                  className="w-8 h-8 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 text-base font-bold leading-none"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Step Footer Navigation */}
      <div className="flex items-center justify-between pt-4 mt-6 border-t border-slate-200">
        <button
          type="button"
          onClick={() => setActiveStep(Math.max(1, activeStep - 1))}
          disabled={activeStep === 1}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-xs font-semibold transition whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Step</span>
        </button>

        <div className="text-xs text-slate-500 font-medium tabular-nums">
          Step {activeStep} of {steps.length}
        </div>

        <button
          type="button"
          onClick={() => setActiveStep(Math.min(steps.length, activeStep + 1))}
          disabled={activeStep === steps.length}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold transition shadow-xs whitespace-nowrap"
        >
          <span>{activeStep === steps.length ? 'Configuration Complete' : 'Next Step'}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
