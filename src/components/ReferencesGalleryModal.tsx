import React, { useState } from 'react';
import { ArrowRight, Camera, Check, X } from 'lucide-react';
import type { DoorConfig } from '../types/door';

interface ReferencesGalleryModalProps {
  onApplyConfig: (patch: Partial<DoorConfig>) => void;
  onClose: () => void;
}

interface ReferenceCase {
  id: string;
  title: string;
  location: string;
  description: string;
  dimensions: string;
  folds: number;
  materialName: string;
  bars: number;
  finish: string;
  config: Partial<DoorConfig>;
}

const REFERENCE_CASES: ReferenceCase[] = [
  {
    id: 'ref-1',
    title: 'Koregaon Park Villa 4-Fold French Door',
    location: 'Pune, Maharashtra',
    description:
      'Manufactured using 10 × 10 mm solid square MS bars (14 horizontal bars per fold) with twin center vertical bars spaced 100 mm apart. Fitted with mortise lock and 150 mm center member in matte black powder coat.',
    dimensions: '2400 mm × 2100 mm (7.9 ft × 6.9 ft)',
    folds: 4,
    materialName: '10 × 10 mm Solid MS Square Bar',
    bars: 14,
    finish: 'Black Powder Coat',
    config: {
      widthMm: 2400,
      heightMm: 2100,
      width: 2400,
      height: 2100,
      unit: 'mm',
      folds: 4,
      material: 'material_a',
      horizontalBarCount: 14,
      verticalBars: 'two_center_100mm',
      lockType: 'mortise_lock',
      centerMember: 'band_150',
      finishColor: 'black',
      glassType: 'clear_4mm',
    },
  },
  {
    id: 'ref-2',
    title: 'Baner Penthouse Toughened Glass Balcony Door',
    location: 'Pune, Maharashtra',
    description:
      '3-Fold outward accordion folding partition built with 20 × 20 mm square MS tube, 8 intermediate horizontal tubes, 4 mm toughened glass, 10" SS handrop lock inside, and 6" SS arched handles inside adjacent fold & outside both center folds.',
    dimensions: '2100 mm × 2400 mm (6.9 ft × 7.9 ft)',
    folds: 3,
    materialName: '20 × 20 mm Square MS Tube',
    bars: 8,
    finish: 'Black Powder Coat',
    config: {
      widthMm: 2100,
      heightMm: 2400,
      width: 2100,
      height: 2400,
      unit: 'mm',
      folds: 3,
      material: 'material_b',
      horizontalBarCount: 8,
      lockType: 'handrop',
      centerMember: 'none',
      finishColor: 'black',
      glassType: 'toughened',
    },
  },
  {
    id: 'ref-3',
    title: 'Kalyani Nagar Garden Terrace 6-Fold Bi-Fold',
    location: 'Pune, Maharashtra',
    description:
      'Wide panoramic 6-fold concertina door using 25 × 12 mm rectangular MS tube (25mm broad face forward), 10 horizontal bars, integrated SS 304 mosquito protection mesh, and charcoal grey finish.',
    dimensions: '3600 mm × 2400 mm (11.8 ft × 7.9 ft)',
    folds: 6,
    materialName: '25 × 12 mm Rectangular MS Tube',
    bars: 10,
    finish: 'Grey Powder Coat',
    config: {
      widthMm: 3600,
      heightMm: 2400,
      width: 3600,
      height: 2400,
      unit: 'mm',
      folds: 6,
      material: 'material_c',
      rectangularTubeOrientation: '25mm_face',
      horizontalBarCount: 10,
      lockType: 'mortise_lock',
      centerMember: 't_section_65',
      finishColor: 'grey',
      glassType: 'clear_4mm',
      mosquitoWindowCount: 1,
    },
  },
  {
    id: 'ref-4',
    title: 'Kothrud Heritage French Terrace Door',
    location: 'Pune, Maharashtra',
    description:
      '2-Fold patio French door crafted with 10 × 10 mm square MS bars, 1 center vertical bar, ivory powder coat, and heavy-duty mortise latch lock.',
    dimensions: '1800 mm × 2100 mm (5.9 ft × 6.9 ft)',
    folds: 2,
    materialName: '10 × 10 mm Solid MS Square Bar',
    bars: 12,
    finish: 'Ivory Powder Coat',
    config: {
      widthMm: 1800,
      heightMm: 2100,
      width: 1800,
      height: 2100,
      unit: 'mm',
      folds: 2,
      material: 'material_a',
      horizontalBarCount: 12,
      verticalBars: 'one_center',
      lockType: 'mortise_lock',
      centerMember: 'band_150',
      finishColor: 'ivory',
      glassType: 'clear_4mm',
    },
  },
];

export const ReferencesGalleryModal: React.FC<ReferencesGalleryModalProps> = ({
  onApplyConfig,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState('ref-1');
  const active = REFERENCE_CASES.find((c) => c.id === selectedId) || REFERENCE_CASES[0];

  const handleApply = (item: ReferenceCase) => {
    onApplyConfig(item.config);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Real Manufacturing References & Case Studies
              </h2>
              <p className="text-xs text-slate-500">
                Precision Struct Solution, Pune · Load proven site presets into the 3D configurator
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close References Gallery"
            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-5 flex flex-col gap-2.5">
            {REFERENCE_CASES.map((item) => {
              const isSelected = item.id === active.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`p-3.5 rounded-xl border text-left transition ${
                    isSelected
                      ? 'bg-blue-50 border-blue-600 text-slate-900 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{item.title}</span>
                    {isSelected && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {item.location} · {item.folds} Folds · {item.dimensions}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-7 bg-slate-50 rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3">
              {/* Crisp parametric architectural elevation thumbnail */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-center h-44">
                <div
                  className="h-full border-4 grid gap-0.5 p-0.5 bg-slate-100"
                  style={{
                    width: '210px',
                    borderColor:
                      active.config.finishColor === 'ivory'
                        ? '#e5dcc5'
                        : active.config.finishColor === 'grey'
                          ? '#64748b'
                          : '#18181b',
                    gridTemplateColumns: `repeat(${active.folds}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: active.folds }).map((_, idx) => (
                    <div
                      key={idx}
                      className="border-2 bg-sky-100/70 flex flex-col justify-between p-0.5"
                      style={{
                        borderColor:
                          active.config.finishColor === 'ivory'
                            ? '#e5dcc5'
                            : active.config.finishColor === 'grey'
                              ? '#64748b'
                              : '#18181b',
                      }}
                    >
                      {Array.from({ length: Math.min(active.bars, 8) }).map((__, b) => (
                        <div key={b} className="w-full h-[1.5px] bg-slate-600/70" />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-blue-700 font-semibold">{active.location}</div>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">{active.title}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{active.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-slate-200">
                <div>
                  <span className="text-slate-500 block text-[11px]">Dimensions</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {active.dimensions}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Material Profile</span>
                  <span className="font-semibold text-slate-900">{active.materialName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Bars / Leaf</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {active.bars} Horizontal Bars
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Finish</span>
                  <span className="font-semibold text-slate-900">{active.finish}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleApply(active)}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs flex items-center justify-center gap-2 transition"
            >
              <span>Load This Reference into 3D Configurator</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold"
          >
            Close Gallery
          </button>
        </div>
      </div>
    </div>
  );
};
