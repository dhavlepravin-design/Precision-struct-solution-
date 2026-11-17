import { useState } from 'react';
import { Box, ChevronRight, FileText, Ruler, Sliders } from 'lucide-react';
import { ArRoomModal } from './components/ArRoomModal';
import { CadDrawing2D } from './components/CadDrawing2D';
import { ConfigWizard } from './components/ConfigWizard';
import { QuotationPanel } from './components/QuotationPanel';
import { ReferencesGalleryModal } from './components/ReferencesGalleryModal';
import { StaffPortalModal } from './components/StaffPortalModal';
import { ThreeDoorViewer } from './components/ThreeDoorViewer';
import { VrInspectModal } from './components/VrInspectModal';
import { WixEmbedModal } from './components/WixEmbedModal';
import {
  calculateQuote,
  defaultAllowances,
  defaultPricing,
  initialDoorConfig,
} from './utils/doorMath';
import type { AllowancesConfig, DoorConfig, PricingConfig } from './types/door';

export default function App() {
  const [allowances, setAllowances] = useState<AllowancesConfig>(defaultAllowances);
  const [pricing, setPricing] = useState<PricingConfig>(defaultPricing);
  const [config, setConfig] = useState<DoorConfig>(initialDoorConfig);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [panelTab, setPanelTab] = useState<'wizard' | 'quote'>('wizard');
  const [activeStep, setActiveStep] = useState<number>(1);
  const [showArModal, setShowArModal] = useState(false);
  const [showVrModal, setShowVrModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [showWixModal, setShowWixModal] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [capturedSnapshot, setCapturedSnapshot] = useState<string | null>(null);

  const updateConfig = (partial: Partial<DoorConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  };

  const quote = calculateQuote(config, pricing);
  const displayPhone =
    pricing.businessPhone.replace(/[^0-9]/g, '') === '917028246900'
      ? '+91 70282 46900'
      : pricing.businessPhone;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-6">
          {/* Zone 1: Brand */}
          <a
            href="#top"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <img
              src="/logo.png"
              alt="Precision Struct Solution"
              className="h-9 w-auto object-contain shrink-0"
            />
            <span>Precision Struct Solution</span>
          </a>

          {/* Zone 2: Concise Navigation Links */}
          <nav
            aria-label="Workspace Tools"
            className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setShowGalleryModal(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition whitespace-nowrap shrink-0"
            >
              Door References
            </button>
            <button
              type="button"
              onClick={() => setShowArModal(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition whitespace-nowrap shrink-0"
            >
              AR Room View
            </button>
            <button
              type="button"
              onClick={() => setShowVrModal(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition whitespace-nowrap shrink-0"
            >
              VR Mode
            </button>
            <button
              type="button"
              onClick={() => setShowWixModal(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition whitespace-nowrap shrink-0"
            >
              Website & HTML
            </button>
            <button
              type="button"
              onClick={() => setShowStaffModal(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition whitespace-nowrap shrink-0"
            >
              Staff Mode
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowWixModal(true)}
              className="md:hidden px-2.5 py-2 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              HTML / Link
            </button>
            <button
              type="button"
              onClick={() => setShowArModal(true)}
              className="md:hidden px-2.5 py-2 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              AR View
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('quote')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition whitespace-nowrap shrink-0"
            >
              Get Quote
            </button>
          </div>
        </div>
      </header>

      <main
        id="top"
        className="max-w-7xl mx-auto w-full flex-1 p-3 md:p-6 lg:p-8 flex flex-col gap-5"
      >
        {/* Summary Bar */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <div>
              <span className="text-slate-500 block text-[11px]">Configuration</span>
              <span className="font-bold text-slate-900 text-sm">
                {config.folds}-Fold French Door
              </span>
            </div>

            <div className="h-7 w-px bg-slate-200 hidden sm:block" />

            <div>
              <span className="text-slate-500 block text-[11px]">Opening Size</span>
              <span className="font-mono tabular-nums text-blue-700 font-bold">
                {config.widthMm} × {config.heightMm} mm ({quote.widthFt} × {quote.heightFt} ft)
              </span>
            </div>

            <div className="h-7 w-px bg-slate-200 hidden sm:block" />

            <div>
              <span className="text-slate-500 block text-[11px]">Material Profile</span>
              <span className="text-slate-800 font-medium">
                {config.material === 'material_a'
                  ? '10×10 mm Solid MS Bar'
                  : config.material === 'material_b'
                    ? '20×20 mm MS Tube'
                    : '25×12 mm MS Rectangular Tube'}
              </span>
            </div>

            <div className="h-7 w-px bg-slate-200 hidden sm:block" />

            <div>
              <span className="text-slate-500 block text-[11px]">Kinematics</span>
              <span className="text-emerald-700 font-medium">100% Outward Folding Only</span>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
            <div>
              <div className="text-[11px] font-semibold text-slate-600 tabular-nums">
                Estimated Price ({quote.areaSqFt} sq ft)
              </div>
              <div className="text-xl font-extrabold text-slate-900 flex items-baseline gap-1 tabular-nums">
                <span className="text-blue-700 text-sm">₹</span>
                <span>{quote.totalEstimate.toLocaleString('en-IN')}</span>
                <span className="text-[11px] text-slate-500 font-normal">incl. GST</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPanelTab('quote')}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition flex items-center gap-1 whitespace-nowrap"
            >
              <span>View Quote</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Main Workspace Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1">
          {/* Left Stage: 3D / 2D CAD */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center bg-slate-200/70 p-1 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md font-semibold transition whitespace-nowrap ${
                    viewMode === '3d'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Box className="w-4 h-4 text-blue-600" />
                  <span>Interactive 3D Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('2d')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md font-semibold transition whitespace-nowrap ${
                    viewMode === '2d'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Ruler className="w-4 h-4 text-blue-600" />
                  <span>2D CAD Elevation Drawing</span>
                </button>
              </div>

              <div className="text-xs text-slate-500 hidden sm:block">
                {viewMode === '3d'
                  ? 'Drag to orbit · Scroll to zoom · Outward fold slider below'
                  : 'Vector architectural elevation with allowances'}
              </div>
            </div>

            <div className="w-full h-[540px] md:h-[620px]">
              {viewMode === '3d' ? (
                <ThreeDoorViewer
                  config={config}
                  allowances={allowances}
                  pricing={pricing}
                  onOpenPercentageChange={(pct) => updateConfig({ openPercentage: pct })}
                  onCaptureSnapshot={(url) => {
                    setCapturedSnapshot(url);
                    setPanelTab('quote');
                  }}
                />
              ) : (
                <CadDrawing2D config={config} allowances={allowances} />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between text-xs text-slate-600 px-1 gap-2">
              <span>
                Outward Opening Only · Exterior Hinges · Zero Interior Room Encroachment
              </span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setShowGalleryModal(true)}
                  className="md:hidden text-slate-700 hover:text-slate-900 font-semibold underline"
                >
                  References
                </button>
                <button
                  type="button"
                  onClick={() => setShowWixModal(true)}
                  className="md:hidden text-slate-700 hover:text-slate-900 font-semibold underline"
                >
                  Download HTML
                </button>
                <button
                  type="button"
                  onClick={() => setShowStaffModal(true)}
                  className="md:hidden text-slate-700 hover:text-slate-900 font-semibold underline"
                >
                  Staff Mode
                </button>
                <button
                  type="button"
                  onClick={() => setShowArModal(true)}
                  className="text-blue-700 hover:text-blue-800 font-semibold underline whitespace-nowrap"
                >
                  Test in your room camera
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: Wizard / Quote */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="grid grid-cols-2 bg-slate-200/70 p-1 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPanelTab('wizard')}
                className={`py-2 rounded-md transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  panelTab === 'wizard'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 text-blue-600" />
                <span>1. Customize Door</span>
              </button>
              <button
                type="button"
                onClick={() => setPanelTab('quote')}
                className={`py-2 rounded-md transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  panelTab === 'quote'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>2. Quote & Enquiry</span>
              </button>
            </div>

            {panelTab === 'wizard' ? (
              <ConfigWizard
                config={config}
                allowances={allowances}
                pricing={pricing}
                onChange={updateConfig}
                activeStep={activeStep}
                setActiveStep={setActiveStep}
              />
            ) : (
              <QuotationPanel
                config={config}
                allowances={allowances}
                pricing={pricing}
                capturedRoomSnapshot={capturedSnapshot}
              />
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-5 px-4 text-xs text-slate-600">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          <div>
            <span className="font-bold text-slate-900">Precision Struct Solution</span> · Pune,
            Maharashtra, India · Custom French Doors, Steel Partitions & Structural Glazing
          </div>
          <div className="flex flex-wrap items-center gap-4 text-slate-700 tabular-nums">
            <span>Base Fabrication: ₹{pricing.baseRatePerSqFt}/sq ft</span>
            <span>Delivery: 15–20 Working Days</span>
            <span>WhatsApp / Call: {displayPhone}</span>
          </div>
        </div>
      </footer>

      {showArModal && (
        <ArRoomModal
          config={config}
          allowances={allowances}
          onClose={() => setShowArModal(false)}
          onSaveSnapshot={(url) => {
            setCapturedSnapshot(url);
            setPanelTab('quote');
          }}
        />
      )}

      {showVrModal && (
        <VrInspectModal
          config={config}
          allowances={allowances}
          onClose={() => setShowVrModal(false)}
        />
      )}

      {showStaffModal && (
        <StaffPortalModal
          config={config}
          allowances={allowances}
          pricing={pricing}
          onUpdateAllowances={setAllowances}
          onUpdatePricing={setPricing}
          onClose={() => setShowStaffModal(false)}
        />
      )}

      {showWixModal && <WixEmbedModal onClose={() => setShowWixModal(false)} />}

      {showGalleryModal && (
        <ReferencesGalleryModal
          onApplyConfig={updateConfig}
          onClose={() => setShowGalleryModal(false)}
        />
      )}
    </div>
  );
}
