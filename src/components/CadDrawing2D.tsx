import React, { useRef } from 'react';
import { AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import {
  calculateBarDistribution,
  getLatchLeafIndex,
  getPanelDimensions,
} from '../utils/doorMath';
import type { AllowancesConfig, DoorConfig } from '../types/door';

interface CadDrawing2DProps {
  config: DoorConfig;
  allowances: AllowancesConfig;
}

export const CadDrawing2D: React.FC<CadDrawing2DProps> = ({ config, allowances }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  const { panelWidth } = getPanelDimensions(config, allowances);
  const totalW = config.widthMm;
  const totalH = config.heightMm;
  const topAllow = allowances.topFrameAllowance;
  const bottomAllow = allowances.bottomFrameAllowance;
  const sideAllow = allowances.sideFrameAllowance;
  const topL = allowances.topLSection;
  const bottomL = allowances.bottomLSection;

  const dist = calculateBarDistribution(config, allowances);
  const hasCenter = dist.memberMm > 0;
  const leafH = dist.leafHeight;
  const innerH = leafH - 70;

  const paddingX = 280;
  const paddingY = 240;
  const viewBoxW = totalW + paddingX;
  const viewBoxH = totalH + paddingY;

  const panelFill =
    config.finishColor === 'white'
      ? '#f5f5f4'
      : config.finishColor === 'ivory'
        ? '#efe6cf'
        : config.finishColor === 'black'
          ? '#1e293b'
          : '#64748b';

  const latchIdx = getLatchLeafIndex(config.folds);

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    const svgText = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PrecisionStruct_FrenchDoor_${totalW}x${totalH}_${config.folds}Folds.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative w-full h-full min-h-[500px] bg-white rounded-xl overflow-hidden border border-slate-200 shadow-sm flex flex-col p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
          <h3 className="text-sm font-bold text-slate-900 truncate">
            2D Technical Elevation Drawing
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            Panel: {panelWidth} × {leafH} mm · {config.folds} Folds
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
              dist.isValidSpacing ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {dist.isValidSpacing ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="tabular-nums">Spacing OK ({dist.spacing} mm)</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="tabular-nums">
                  Alert: {dist.spacing} mm &lt; {allowances.minHorizontalSpacing} mm
                </span>
              </>
            )}
          </span>

          <button
            type="button"
            onClick={handleExportSvg}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition border border-slate-200 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export SVG</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto flex items-center justify-center p-2 bg-slate-50/70 rounded-lg mt-3">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewBoxW} ${viewBoxH}`}
          className="w-full h-full max-h-[580px] select-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse">
              <path
                d="M 100 0 L 0 0 0 100"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="0.6"
                opacity="0.6"
              />
            </pattern>
            <marker
              id="arrow"
              viewBox="0 0 10 10"
              refX="5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
            </marker>
          </defs>

          <rect width={viewBoxW} height={viewBoxH} fill="url(#grid)" />

          {/* Outer Box */}
          <rect
            x={140}
            y={120}
            width={totalW}
            height={totalH}
            fill="#f1f5f9"
            stroke="#64748b"
            strokeWidth="2"
          />

          {/* Top Header Allowance */}
          <rect
            x={140}
            y={120}
            width={totalW}
            height={topAllow}
            fill="#e2e8f0"
            stroke="#94a3b8"
            strokeWidth="1"
          />

          {/* Bottom Threshold Allowance */}
          <rect
            x={140}
            y={120 + totalH - bottomAllow}
            width={totalW}
            height={bottomAllow}
            fill="#cbd5e1"
            stroke="#94a3b8"
            strokeWidth="1"
          />

          {/* Left & Right Side Jambs */}
          <rect
            x={140}
            y={120 + topAllow}
            width={sideAllow}
            height={totalH - topAllow - bottomAllow}
            fill="#e2e8f0"
            stroke="#94a3b8"
            strokeWidth="1"
          />
          <rect
            x={140 + totalW - sideAllow}
            y={120 + topAllow}
            width={sideAllow}
            height={totalH - topAllow - bottomAllow}
            fill="#e2e8f0"
            stroke="#94a3b8"
            strokeWidth="1"
          />

          {/* Folding Panels */}
          {Array.from({ length: config.folds }).map((_, idx) => {
            const pX = 140 + sideAllow + idx * (panelWidth + allowances.hingeGap);
            const pY = 120 + topAllow + topL;
            const pH = totalH - (topAllow + topL) - (bottomAllow + bottomL);
            const innerW = panelWidth - 70;
            const isLatchLeaf = idx === latchIdx;
            const isAdjLeaf = config.folds >= 2 && idx === latchIdx - 1;
            const lockRatioY = hasCenter ? 0.5 : 0.45;
            const handleRatioY = 0.44;

            return (
              <g key={`panel-${idx}`}>
                <rect
                  x={pX}
                  y={pY}
                  width={panelWidth}
                  height={pH}
                  fill={panelFill}
                  stroke="#475569"
                  strokeWidth="1.5"
                />

                {dist.parts.map((part, pIdx) => (
                  <rect
                    key={`glass-${pIdx}`}
                    x={pX + 35}
                    y={pY + pH - part.endY}
                    width={innerW}
                    height={part.endY - part.startY}
                    fill={
                      config.glassType === 'no_glass'
                        ? '#ffffff'
                        : config.glassType === 'one_way_mirror'
                          ? '#94a3b8'
                          : config.glassType === 'toughened'
                            ? '#93c5fd'
                            : '#dbeafe'
                    }
                    stroke="#475569"
                    strokeWidth="1"
                  />
                ))}

                {hasCenter && (
                  <g>
                    <rect
                      x={pX + 35}
                      y={pY + pH - dist.memberTopY}
                      width={innerW}
                      height={dist.memberMm}
                      fill={panelFill}
                      stroke="#475569"
                      strokeWidth="1.5"
                    />
                    <text
                      x={pX + panelWidth / 2}
                      y={pY + pH / 2 + 4}
                      fill={
                        config.finishColor === 'white' || config.finishColor === 'ivory'
                          ? '#1e293b'
                          : '#f8fafc'
                      }
                      fontSize="12"
                      textAnchor="middle"
                      fontFamily="monospace"
                    >
                      {config.centerMember === 't_section_65' ? '65 T-SECTION' : '150 MEMBER'}
                    </text>
                  </g>
                )}

                <text
                  x={pX + panelWidth / 2}
                  y={pY + 35 / 2 + 5}
                  fill={
                    config.finishColor === 'white' || config.finishColor === 'ivory'
                      ? '#475569'
                      : '#cbd5e1'
                  }
                  fontSize="12"
                  textAnchor="middle"
                  fontFamily="sans-serif"
                  fontWeight="bold"
                >
                  FOLD {idx + 1} ({Math.round(panelWidth)} mm)
                </text>

                {dist.parts.flatMap((part, partIdx) =>
                  part.barsY.map((barY, barIdx) => {
                    let thick = 10;
                    if (config.material === 'material_b') thick = 20;
                    if (config.material === 'material_c') {
                      thick = config.rectangularTubeOrientation === '25mm_face' ? 25 : 12;
                    }
                    const yPos = pY + pH - barY;
                    return (
                      <rect
                        key={`bar-${partIdx}-${barIdx}`}
                        x={pX + 35}
                        y={yPos - thick / 2}
                        width={innerW}
                        height={thick}
                        fill={panelFill}
                        stroke="#475569"
                        strokeWidth="1"
                      />
                    );
                  })
                )}

                {dist.parts.map((part, pIdx) => {
                  const segY = pY + pH - part.endY;
                  const segH = part.endY - part.startY;
                  const cx = pX + panelWidth / 2;
                  const styleProps = { fill: panelFill, stroke: '#475569', strokeWidth: 1 };

                  return (
                    <g key={`vert-${pIdx}`}>
                      {config.material === 'material_a' &&
                        config.verticalBars === 'one_center' && (
                          <rect x={cx - 5} y={segY} width={10} height={segH} {...styleProps} />
                        )}

                      {config.material === 'material_a' &&
                        config.verticalBars === 'two_center_100mm' && (
                          <>
                            <rect
                              x={cx - 55}
                              y={segY}
                              width={10}
                              height={segH}
                              {...styleProps}
                            />
                            <rect
                              x={cx + 45}
                              y={segY}
                              width={10}
                              height={segH}
                              {...styleProps}
                            />
                            <line
                              x1={cx - 50}
                              y1={segY + segH / 2}
                              x2={cx + 50}
                              y2={segY + segH / 2}
                              stroke="#2563eb"
                              strokeWidth="1"
                            />
                            <text
                              x={cx}
                              y={segY + segH / 2 - 4}
                              fill="#2563eb"
                              fontSize="10"
                              textAnchor="middle"
                              fontFamily="monospace"
                            >
                              100mm
                            </text>
                          </>
                        )}

                      {(config.material === 'material_b' ||
                        config.material === 'material_c') && (
                        <rect
                          x={cx - (config.material === 'material_b' ? 10 : 12)}
                          y={segY}
                          width={config.material === 'material_b' ? 20 : 25}
                          height={segH}
                          {...styleProps}
                        />
                      )}
                    </g>
                  );
                })}

                {dist.hingeYs.map((hy, hIdx) => {
                  const yPos = pY + pH - hy;
                  return (
                    <g key={`hinge-${hIdx}`}>
                      <rect
                        x={pX - 4}
                        y={yPos - 20}
                        width={8}
                        height={40}
                        rx={2}
                        fill="#cbd5e1"
                        stroke="#1e293b"
                        strokeWidth="1"
                      />
                      <circle cx={pX} cy={yPos} r={2} fill="#0284c7" />
                    </g>
                  );
                })}

                {/* SS Push-Lock Towerbolt (top inside stile toward center latch) */}
                <g>
                  <rect
                    x={idx < latchIdx ? pX + panelWidth - 28 : pX + 6}
                    y={pY + 80}
                    width={22}
                    height={156}
                    rx={4}
                    fill="#cbd5e1"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <rect
                    x={idx < latchIdx ? pX + panelWidth - 24 : pX + 10}
                    y={pY + 114}
                    width={14}
                    height={88}
                    rx={7}
                    fill="#64748b"
                  />
                  <circle
                    cx={idx < latchIdx ? pX + panelWidth - 17 : pX + 17}
                    cy={pY + 170}
                    r={5}
                    fill="#e2e8f0"
                    stroke="#1e293b"
                    strokeWidth="1"
                  />
                </g>

                {isAdjLeaf && (
                  <g>
                    {/* 6" SS Arched Pull Handle slightly above center */}
                    <rect
                      x={pX + panelWidth - 28}
                      y={pY + pH * handleRatioY - 75}
                      width={22}
                      height={150}
                      rx={4}
                      fill="#e2e8f0"
                      stroke="#1d4ed8"
                      strokeWidth="2"
                    />
                    <text
                      x={pX + panelWidth - 36}
                      y={pY + pH * handleRatioY - 82}
                      fill="#1d4ed8"
                      fontSize="11"
                      textAnchor="end"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      6" HANDLE (IN + OUT)
                    </text>
                  </g>
                )}

                {isLatchLeaf && (
                  <g>
                    {/* 6" SS Arched Pull Handle outside on latch stile (slightly above center) */}
                    <rect
                      x={pX + 6}
                      y={pY + pH * handleRatioY - 75}
                      width={22}
                      height={150}
                      rx={4}
                      fill="#e2e8f0"
                      stroke="#0f766e"
                      strokeWidth="2"
                    />
                    {config.lockType === 'mortise_lock' ? (
                      <g>
                        <rect
                          x={pX + 12}
                          y={pY + pH * lockRatioY - 105}
                          width={34}
                          height={210}
                          rx={6}
                          fill="#cbd5e1"
                          stroke="#1d4ed8"
                          strokeWidth="2"
                        />
                        <circle
                          cx={pX + 29}
                          cy={pY + pH * lockRatioY + 55}
                          r={8}
                          fill="#d97706"
                        />
                      </g>
                    ) : (
                      <g>
                        {/* 10" (250mm) Horizontal Handrop Rod + Brackets + Drop-Hasp at center member */}
                        <rect
                          x={pX - 25}
                          y={pY + pH * lockRatioY - 7}
                          width={250}
                          height={14}
                          rx={5}
                          fill="#cbd5e1"
                          stroke="#1d4ed8"
                          strokeWidth="2"
                        />
                        <rect
                          x={pX + 6}
                          y={pY + pH * lockRatioY - 34}
                          width={22}
                          height={68}
                          rx={2}
                          fill="#94a3b8"
                          stroke="#1e293b"
                          strokeWidth="1.5"
                        />
                        <rect
                          x={pX + 115}
                          y={pY + pH * lockRatioY - 34}
                          width={22}
                          height={68}
                          rx={2}
                          fill="#94a3b8"
                          stroke="#1e293b"
                          strokeWidth="1.5"
                        />
                        <rect
                          x={pX + 54}
                          y={pY + pH * lockRatioY - 4}
                          width={30}
                          height={102}
                          rx={3}
                          fill="#e2e8f0"
                          stroke="#1d4ed8"
                          strokeWidth="2"
                        />
                      </g>
                    )}
                    <text
                      x={pX + 52}
                      y={pY + pH * lockRatioY - 46}
                      fill="#1d4ed8"
                      fontSize="11"
                      textAnchor="start"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {config.lockType === 'mortise_lock'
                        ? 'MORTISE LOCK (IN) + 6" HANDLE (OUT)'
                        : '10" HANDROP (CENTER) + 6" HANDLE (OUT)'}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Total Width Dimension */}
          <g>
            <line
              x1={140}
              y1={85}
              x2={140 + totalW}
              y2={85}
              stroke="#2563eb"
              strokeWidth="2"
              markerStart="url(#arrow)"
              markerEnd="url(#arrow)"
            />
            <line
              x1={140}
              y1={75}
              x2={140}
              y2={120}
              stroke="#2563eb"
              strokeWidth="1"
              strokeDasharray="3,3"
            />
            <line
              x1={140 + totalW}
              y1={75}
              x2={140 + totalW}
              y2={120}
              stroke="#2563eb"
              strokeWidth="1"
              strokeDasharray="3,3"
            />
            <rect
              x={140 + totalW / 2 - 110}
              y={70}
              width={220}
              height={26}
              rx={5}
              fill="#ffffff"
              stroke="#2563eb"
              strokeWidth="1"
            />
            <text
              x={140 + totalW / 2}
              y={87}
              fill="#1d4ed8"
              fontSize="14"
              textAnchor="middle"
              fontFamily="monospace"
              fontWeight="bold"
            >
              TOTAL WIDTH: {totalW} mm ({(totalW / 304.8).toFixed(2)} ft)
            </text>
          </g>

          {/* Total Height Dimension */}
          <g>
            <line
              x1={95}
              y1={120}
              x2={95}
              y2={120 + totalH}
              stroke="#2563eb"
              strokeWidth="2"
              markerStart="url(#arrow)"
              markerEnd="url(#arrow)"
            />
            <line
              x1={85}
              y1={120}
              x2={140}
              y2={120}
              stroke="#2563eb"
              strokeWidth="1"
              strokeDasharray="3,3"
            />
            <line
              x1={85}
              y1={120 + totalH}
              x2={140}
              y2={120 + totalH}
              stroke="#2563eb"
              strokeWidth="1"
              strokeDasharray="3,3"
            />
            <text
              x={80}
              y={120 + totalH / 2}
              fill="#1d4ed8"
              fontSize="14"
              textAnchor="middle"
              fontFamily="monospace"
              fontWeight="bold"
              transform={`rotate(-90 80 ${120 + totalH / 2})`}
            >
              TOTAL HEIGHT: {totalH} mm ({(totalH / 304.8).toFixed(2)} ft)
            </text>
          </g>

          {/* Usable Panel Height Dimension */}
          <g>
            <line
              x1={140 + totalW + 35}
              y1={120 + topAllow}
              x2={140 + totalW + 35}
              y2={120 + totalH - bottomAllow}
              stroke="#0284c7"
              strokeWidth="2"
              markerStart="url(#arrow)"
              markerEnd="url(#arrow)"
            />
            <text
              x={140 + totalW + 55}
              y={120 + totalH / 2}
              fill="#0369a1"
              fontSize="13"
              textAnchor="middle"
              fontFamily="monospace"
              transform={`rotate(90 ${140 + totalW + 55} ${120 + totalH / 2})`}
            >
              USABLE PANEL HEIGHT: {innerH} mm
            </text>
          </g>
        </svg>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-3">
        <div className="flex items-center gap-4 tabular-nums">
          <span>Top Frame: {topAllow}mm</span>
          <span>Bottom Threshold: {bottomAllow}mm</span>
          <span>Side Jamb: {sideAllow}mm</span>
        </div>
        <div className="text-blue-700 font-medium">Precision Struct Solution · Pune, MH</div>
      </div>
    </div>
  );
};
