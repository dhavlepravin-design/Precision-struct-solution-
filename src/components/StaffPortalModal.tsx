import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Download,
  Lock,
  Printer,
  Settings,
  X,
} from 'lucide-react';
import { generateBomList } from '../utils/doorMath';
import { NumericInput } from './NumericInput';
import type { AllowancesConfig, DoorConfig, PricingConfig } from '../types/door';

interface StaffPortalModalProps {
  config: DoorConfig;
  allowances: AllowancesConfig;
  pricing: PricingConfig;
  onUpdateAllowances: (next: AllowancesConfig) => void;
  onUpdatePricing: (next: PricingConfig) => void;
  onClose: () => void;
}

export const StaffPortalModal: React.FC<StaffPortalModalProps> = ({
  config,
  allowances,
  pricing,
  onUpdateAllowances,
  onUpdatePricing,
  onClose,
}) => {
  const [authenticated, setAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState(false);
  const [draftAllowances, setDraftAllowances] = useState<AllowancesConfig>({ ...allowances });
  const [draftPricing, setDraftPricing] = useState<PricingConfig>({ ...pricing });
  const [activeTab, setActiveTab] = useState<'bom' | 'pricing' | 'allowances'>('bom');
  const [savedToast, setSavedToast] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode === 'precision2026' || passcode === 'admin123') {
      setAuthenticated(true);
      setAuthError(false);
    } else {
      setAuthError(true);
    }
  };

  const handleSave = () => {
    onUpdateAllowances(draftAllowances);
    onUpdatePricing(draftPricing);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  const bom = generateBomList(config, draftAllowances);
  const totalLinearMeters = bom.reduce(
    (sum, item) => sum + (item.lengthMm / 1000) * item.quantity,
    0
  );
  const estimatedWeightKg = Math.round(totalLinearMeters * 1.85);

  const handleExportCsv = () => {
    const header = ['Component', 'Material Section', 'Length (mm)', 'Quantity', 'Notes'];
    const rows = bom.map((item) => [
      `"${item.component}"`,
      `"${item.section}"`,
      item.lengthMm,
      item.quantity,
      `"${item.notes}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PSS_Cutting_List_${config.widthMm}x${config.heightMm}_${config.folds}Folds.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Precision Struct Solution · Staff Management Portal
              </h2>
              <p className="text-xs text-slate-500">
                Manufacturing allowances, rates, BOM cutting lists & workshop specifications
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Staff Portal"
            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!authenticated ? (
          <form
            onSubmit={handleLogin}
            className="p-8 max-w-md mx-auto w-full flex flex-col gap-4 text-center"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Staff Access Required</h3>
              <p className="text-xs text-slate-500 mt-1">
                Enter staff passcode (<code className="font-mono text-slate-700">precision2026</code>
                ) to view BOM cutting lists or modify workshop pricing.
              </p>
            </div>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter Staff Passcode"
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2.5 text-sm text-center font-mono focus:outline-none focus:border-blue-600"
            />
            {authError && (
              <p className="text-xs text-rose-600 font-medium">
                Incorrect passcode. Try precision2026.
              </p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm transition"
            >
              Unlock Portal
            </button>
          </form>
        ) : (
          <>
            <div className="flex items-center justify-between px-5 pt-3 border-b border-slate-200 bg-slate-50/60">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('bom')}
                  className={`flex items-center gap-1.5 px-4 py-2 border-b-2 text-xs font-semibold transition whitespace-nowrap ${
                    activeTab === 'bom'
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Workshop Cutting List (BOM)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('pricing')}
                  className={`flex items-center gap-1.5 px-4 py-2 border-b-2 text-xs font-semibold transition whitespace-nowrap ${
                    activeTab === 'pricing'
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Rate & Pricing Config</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('allowances')}
                  className={`flex items-center gap-1.5 px-4 py-2 border-b-2 text-xs font-semibold transition whitespace-nowrap ${
                    activeTab === 'allowances'
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Manufacturing Allowances</span>
                </button>
              </div>

              {savedToast && (
                <div className="flex items-center gap-1 text-emerald-700 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Changes Saved Live</span>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {activeTab === 'bom' && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 tabular-nums">
                        Cutting Schedule: {config.widthMm} × {config.heightMm} mm ({config.folds}{' '}
                        Folds)
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        Profile: {config.material.toUpperCase()} · Est. Steel Weight: ~
                        {estimatedWeightKg} kg · Total Linear Length:{' '}
                        {totalLinearMeters.toFixed(1)} m
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition border border-slate-200"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Sheet</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-700 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-200">
                        <tr>
                          <th className="p-3">#</th>
                          <th className="p-3">Component</th>
                          <th className="p-3">Section Specification</th>
                          <th className="p-3 text-right">Cut Length (mm)</th>
                          <th className="p-3 text-center">Qty</th>
                          <th className="p-3">Manufacturing Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white font-mono">
                        {bom.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 transition">
                            <td className="p-3 text-slate-500 tabular-nums">{idx + 1}</td>
                            <td className="p-3 font-sans font-medium text-slate-900">
                              {item.component}
                            </td>
                            <td className="p-3 text-blue-700">{item.section}</td>
                            <td className="p-3 text-right font-bold text-slate-900 tabular-nums">
                              {item.lengthMm} mm
                            </td>
                            <td className="p-3 text-center font-bold text-emerald-700 tabular-nums">
                              {item.quantity}
                            </td>
                            <td className="p-3 font-sans text-slate-600 text-[11px]">
                              {item.notes}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'pricing' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-2">
                    <label className="text-xs font-semibold text-slate-900">
                      Base Fabrication Rate (₹ / sq ft)
                    </label>
                    <NumericInput
                      value={draftPricing.baseRatePerSqFt}
                      onValue={(val) =>
                        setDraftPricing({ ...draftPricing, baseRatePerSqFt: val })
                      }
                      className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-mono tabular-nums focus:outline-none focus:border-blue-600"
                    />
                    <span className="text-[11px] text-slate-500">Standard rate: ₹450 / sq ft</span>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-2">
                    <label className="text-xs font-semibold text-slate-900">
                      Mortise / Latch Lock Extra (₹)
                    </label>
                    <NumericInput
                      value={draftPricing.latchLockPrice}
                      onValue={(val) =>
                        setDraftPricing({ ...draftPricing, latchLockPrice: val })
                      }
                      className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-mono tabular-nums focus:outline-none focus:border-blue-600"
                    />
                    <span className="text-[11px] text-slate-500">Standard rate: ₹2,500 extra</span>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-2">
                    <label className="text-xs font-semibold text-slate-900">
                      Mosquito Net Window Extra (₹)
                    </label>
                    <NumericInput
                      value={draftPricing.mosquitoWindowPrice}
                      onValue={(val) =>
                        setDraftPricing({ ...draftPricing, mosquitoWindowPrice: val })
                      }
                      className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-mono tabular-nums focus:outline-none focus:border-blue-600"
                    />
                    <span className="text-[11px] text-slate-500">Standard rate: ₹2,600 extra</span>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-2">
                    <label className="text-xs font-semibold text-slate-900">
                      Company WhatsApp Contact Number
                    </label>
                    <input
                      type="text"
                      value={draftPricing.businessPhone}
                      onChange={(e) =>
                        setDraftPricing({ ...draftPricing, businessPhone: e.target.value })
                      }
                      className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:border-blue-600"
                    />
                    <span className="text-[11px] text-slate-500">
                      Include country code (e.g. +91 70282 46900)
                    </span>
                  </div>
                </div>
              )}

              {activeTab === 'allowances' && (
                <div className="flex flex-col gap-4">
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900">
                    <strong>Allowances Specification:</strong> Used to compute internal clear
                    opening heights, door leaf heights, and spacing without double-subtracting.
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-2">
                      <label className="text-xs font-semibold text-slate-900">
                        Top Frame Allowance (mm)
                      </label>
                      <NumericInput
                        value={draftAllowances.topFrameAllowance}
                        onValue={(val) =>
                          setDraftAllowances({ ...draftAllowances, topFrameAllowance: val })
                        }
                        className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-2">
                      <label className="text-xs font-semibold text-slate-900">
                        Bottom Threshold Allowance (mm)
                      </label>
                      <NumericInput
                        value={draftAllowances.bottomFrameAllowance}
                        onValue={(val) =>
                          setDraftAllowances({ ...draftAllowances, bottomFrameAllowance: val })
                        }
                        className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-2">
                      <label className="text-xs font-semibold text-slate-900">
                        Side Frame Jamb Allowance (mm)
                      </label>
                      <NumericInput
                        value={draftAllowances.sideFrameAllowance}
                        onValue={(val) =>
                          setDraftAllowances({ ...draftAllowances, sideFrameAllowance: val })
                        }
                        className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-2">
                      <label className="text-xs font-semibold text-slate-900">
                        Min Horizontal Bar Spacing (mm)
                      </label>
                      <NumericInput
                        value={draftAllowances.minHorizontalSpacing}
                        onValue={(val) =>
                          setDraftAllowances({ ...draftAllowances, minHorizontalSpacing: val })
                        }
                        className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs"
              >
                Apply Workshop Changes Live
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
