import {
  calculateBarDistribution,
  calculateQuote,
  getCenterMemberLabel,
  getFinishLabel,
  getGlassLabel,
  getLatchLeafIndex,
  getMaterialLabel,
  getPanelDimensions,
} from './doorMath';
import type {
  AllowancesConfig,
  CustomerDetails,
  DoorConfig,
  PricingConfig,
} from '../types/door';

export interface GeneratedQuotationPhoto {
  dataUrl: string;
  quoteRef: string;
  issuedAt: string;
  fileName: string;
}

export function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawParametricCadOnCanvas(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  config: DoorConfig,
  allowances: AllowancesConfig
) {
  const dist = calculateBarDistribution(config, allowances);
  const { panelWidth } = getPanelDimensions(config, allowances);
  const hasCenter = dist.memberMm > 0;

  const padLeft = 56;
  const padRight = 32;
  const padTop = 44;
  const padBottom = 34;

  const availW = boxW - padLeft - padRight;
  const availH = boxH - padTop - padBottom;
  const scale = Math.min(availW / config.widthMm, availH / config.heightMm);

  const drawW = config.widthMm * scale;
  const drawH = config.heightMm * scale;
  const originX = boxX + padLeft + (availW - drawW) / 2;
  const originY = boxY + padTop + (availH - drawH) / 2;

  const finishFill =
    config.finishColor === 'white'
      ? '#f5f5f4'
      : config.finishColor === 'ivory'
        ? '#f3ebd3'
        : config.finishColor === 'black'
          ? '#1e293b'
          : '#64748b';

  const topFrame = allowances.topFrameAllowance * scale;
  const bottomFrame = allowances.bottomFrameAllowance * scale;
  const sideFrame = allowances.sideFrameAllowance * scale;
  const topL = allowances.topLSection * scale;
  const bottomL = allowances.bottomLSection * scale;

  // Outer Frame
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.fillRect(originX, originY, drawW, drawH);
  ctx.strokeRect(originX, originY, drawW, drawH);

  // Top Header
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(originX, originY, drawW, topFrame);
  ctx.strokeRect(originX, originY, drawW, topFrame);

  // Bottom Threshold
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(originX, originY + drawH - bottomFrame, drawW, bottomFrame);
  ctx.strokeRect(originX, originY + drawH - bottomFrame, drawW, bottomFrame);

  // Side Jambs
  const jambH = drawH - topFrame - bottomFrame;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(originX, originY + topFrame, sideFrame, jambH);
  ctx.strokeRect(originX, originY + topFrame, sideFrame, jambH);
  ctx.fillRect(originX + drawW - sideFrame, originY + topFrame, sideFrame, jambH);
  ctx.strokeRect(originX + drawW - sideFrame, originY + topFrame, sideFrame, jambH);

  // Folding Panels
  const pW = panelWidth * scale;
  const pH = dist.leafHeight * scale;
  const gapPx = allowances.hingeGap * scale;
  const stilePx = 35 * scale;
  const innerW = pW - 2 * stilePx;
  const pY = originY + topFrame + topL;
  const latchIdx = getLatchLeafIndex(config.folds);

  for (let i = 0; i < config.folds; i++) {
    const pX = originX + sideFrame + i * (pW + gapPx);

    // Leaf perimeter
    ctx.fillStyle = finishFill;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.25;
    ctx.fillRect(pX, pY, pW, pH);
    ctx.strokeRect(pX, pY, pW, pH);

    // Glass fill per part
    const glassColor =
      config.glassType === 'no_glass'
        ? '#ffffff'
        : config.glassType === 'one_way_mirror'
          ? '#94a3b8'
          : config.glassType === 'toughened'
            ? '#93c5fd'
            : '#dbeafe';

    dist.parts.forEach((part) => {
      const partStartPx = part.startY * scale;
      const partEndPx = part.endY * scale;
      const partY = pY + pH - partEndPx;
      const partH = partEndPx - partStartPx;
      ctx.fillStyle = glassColor;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.8;
      ctx.fillRect(pX + stilePx, partY, innerW, partH);
      ctx.strokeRect(pX + stilePx, partY, innerW, partH);
    });

    // Center Member
    if (hasCenter) {
      const mPx = dist.memberMm * scale;
      const mY = pY + pH - dist.memberTopY * scale;
      ctx.fillStyle = finishFill;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.2;
      ctx.fillRect(pX + stilePx, mY, innerW, mPx);
      ctx.strokeRect(pX + stilePx, mY, innerW, mPx);

      ctx.fillStyle =
        config.finishColor === 'white' || config.finishColor === 'ivory' ? '#1e293b' : '#f8fafc';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        config.centerMember === 't_section_65' ? '65 T-SEC' : '150 BAND',
        pX + pW / 2,
        mY + mPx / 2
      );
    }

    // Horizontal Bars
    let barThicknessMm = 10;
    if (config.material === 'material_b') barThicknessMm = 20;
    if (config.material === 'material_c') {
      barThicknessMm = config.rectangularTubeOrientation === '25mm_face' ? 25 : 12;
    }
    const barPx = Math.max(2, barThicknessMm * scale);
    dist.parts.forEach((part) => {
      part.barsY.forEach((by) => {
        const yPos = pY + pH - by * scale;
        ctx.fillStyle = finishFill;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 0.7;
        ctx.fillRect(pX + stilePx, yPos - barPx / 2, innerW, barPx);
        ctx.strokeRect(pX + stilePx, yPos - barPx / 2, innerW, barPx);
      });
    });

    // Vertical Bars
    dist.parts.forEach((part) => {
      const segY = pY + pH - part.endY * scale;
      const segH = (part.endY - part.startY) * scale;
      const cx = pX + pW / 2;
      ctx.fillStyle = finishFill;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 0.8;

      if (config.material === 'material_a') {
        if (config.verticalBars === 'one_center') {
          const vw = Math.max(2.5, 10 * scale);
          ctx.fillRect(cx - vw / 2, segY, vw, segH);
          ctx.strokeRect(cx - vw / 2, segY, vw, segH);
        } else if (config.verticalBars === 'two_center_100mm') {
          const vw = Math.max(2.5, 10 * scale);
          const off = 50 * scale;
          ctx.fillRect(cx - off - vw / 2, segY, vw, segH);
          ctx.strokeRect(cx - off - vw / 2, segY, vw, segH);
          ctx.fillRect(cx + off - vw / 2, segY, vw, segH);
          ctx.strokeRect(cx + off - vw / 2, segY, vw, segH);
        }
      } else {
        const vw = Math.max(3, (config.material === 'material_b' ? 20 : 25) * scale);
        ctx.fillRect(cx - vw / 2, segY, vw, segH);
        ctx.strokeRect(cx - vw / 2, segY, vw, segH);
      }
    });

    // Hinges
    dist.hingeYs.forEach((hy) => {
      const hyPx = pY + pH - hy * scale;
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.9;
      ctx.fillRect(pX - 2.5, hyPx - 7, 5, 14);
      ctx.strokeRect(pX - 2.5, hyPx - 7, 5, 14);
    });

    // Fold label at top rail
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 9px "Questrial", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`F${i + 1} (${Math.round(panelWidth)}mm)`, pX + pW / 2, pY - 3);

    // Push-lock Towerbolt marker (top inside stile)
    const tbX = i < latchIdx ? pX + pW - Math.max(5, stilePx * 0.75) : pX + 2;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(tbX, pY + Math.max(8, 70 * scale), Math.max(4, stilePx * 0.65), Math.max(14, 150 * scale));

    // Adjacent center fold 6" pull handle marker (raised slightly above center)
    if (config.folds >= 2 && i === latchIdx - 1) {
      const handleY = pY + pH * 0.44;
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(pX + pW - Math.max(4, stilePx * 0.7), handleY - 12, Math.max(4, stilePx * 0.6), 24);
    }

    // Lock / Handrop (at center of center member) + outside 6" handle Marker on latch leaf
    if (i === latchIdx) {
      const lockY = pY + pH * (hasCenter ? 0.5 : 0.45);
      if (config.lockType === 'mortise_lock') {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(pX + 2, lockY - 14, Math.max(5, stilePx), 28);
      } else {
        // 10" Handrop horizontal bar + vertical drop-hasp schematic centered on center member
        const rodLen = Math.max(28, 250 * scale);
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(pX - 4, lockY - 3, rodLen, 6);
        ctx.fillRect(pX + rodLen * 0.3, lockY, 6, 16);
      }
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        config.lockType === 'mortise_lock'
          ? 'MORTISE (IN) + 6" HANDLES'
          : '10" HANDROP (IN) + 6" HANDLES',
        pX + stilePx + 4,
        lockY - 14
      );
    }
  }

  // Top Overall Width Dimension Line
  const widthLineY = originY - 22;
  ctx.strokeStyle = '#2563eb';
  ctx.fillStyle = '#1d4ed8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(originX, widthLineY);
  ctx.lineTo(originX + drawW, widthLineY);
  ctx.stroke();

  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(originX, widthLineY - 4);
  ctx.lineTo(originX, originY);
  ctx.moveTo(originX + drawW, widthLineY - 4);
  ctx.lineTo(originX + drawW, originY);
  ctx.stroke();
  ctx.setLineDash([]);

  const widthLabel = `WIDTH: ${config.widthMm} mm (${(config.widthMm / 304.8).toFixed(2)} ft)`;
  ctx.font = 'bold 11px "JetBrains Mono", monospace';
  const wLabelW = ctx.measureText(widthLabel).width + 14;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(originX + drawW / 2 - wLabelW / 2, widthLineY - 9, wLabelW, 18);
  ctx.strokeRect(originX + drawW / 2 - wLabelW / 2, widthLineY - 9, wLabelW, 18);
  ctx.fillStyle = '#1d4ed8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(widthLabel, originX + drawW / 2, widthLineY);

  // Left Overall Height Dimension Line
  const heightLineX = originX - 24;
  ctx.strokeStyle = '#2563eb';
  ctx.beginPath();
  ctx.moveTo(heightLineX, originY);
  ctx.lineTo(heightLineX, originY + drawH);
  ctx.stroke();

  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(heightLineX - 4, originY);
  ctx.lineTo(originX, originY);
  ctx.moveTo(heightLineX - 4, originY + drawH);
  ctx.lineTo(originX, originY + drawH);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.save();
  ctx.translate(heightLineX - 12, originY + drawH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `HEIGHT: ${config.heightMm} mm (${(config.heightMm / 304.8).toFixed(2)} ft)`,
    0,
    0
  );
  ctx.restore();

  // Bottom clearance footnote
  ctx.fillStyle = '#64748b';
  ctx.font = '10px "Questrial", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `Outward Opening Exterior Hinges • Top: ${allowances.topFrameAllowance}mm | Threshold: ${allowances.bottomFrameAllowance}mm | Side Jamb: ${allowances.sideFrameAllowance}mm`,
    originX + drawW / 2,
    originY + drawH + 10
  );

  // Guard unused bottomL reference
  void bottomL;
}

export async function generateQuotationPhoto(params: {
  config: DoorConfig;
  allowances: AllowancesConfig;
  pricing: PricingConfig;
  customer: CustomerDetails;
  capturedSnapshot?: string | null;
}): Promise<GeneratedQuotationPhoto> {
  const { config, allowances, pricing, customer, capturedSnapshot } = params;
  const quote = calculateQuote(config, pricing);
  const dist = calculateBarDistribution(config, allowances);

  const W = 1240;
  const H = 1860;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas context for quotation photo.');
  }

  // Wait briefly for web fonts if available
  try {
    await document.fonts.ready;
  } catch {
    // ignore
  }

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const quoteRef = `PSS-${now.getFullYear().toString().slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(
    Math.floor(1000 + Math.random() * 9000)
  )}`;

  // Background paper
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Outer architectural border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  const marginX = 56;
  const contentW = W - marginX * 2;
  let y = 52;

  // =========================================================================
  // 1. COMPANY DETAILS
  // =========================================================================
  drawRoundedRect(ctx, marginX, y, contentW, 152, 12);
  ctx.fillStyle = '#0f172a';
  ctx.fill();

  const logoImg = await loadImageSafe('/logo.png');
  if (logoImg) {
    drawRoundedRect(ctx, marginX + 20, y + 20, 112, 112, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.drawImage(logoImg, marginX + 28, y + 28, 96, 96);
  }

  const companyTextX = logoImg ? marginX + 152 : marginX + 24;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Questrial", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('PRECISION STRUCT SOLUTION', companyTextX, y + 22);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '14px "Questrial", sans-serif';
  ctx.fillText(
    'Custom Mild Steel French Doors · Structural Partitions · Architectural Glazing',
    companyTextX,
    y + 58
  );

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '14px "Questrial", sans-serif';
  ctx.fillText('Pune, Maharashtra, India  |  Phone / WhatsApp: +91 70282 46900', companyTextX, y + 86);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px "Questrial", sans-serif';
  ctx.fillText('Web: https://precisionstructsolution.com', companyTextX, y + 110);

  // Quote Badge on right of header
  ctx.textAlign = 'right';
  ctx.fillStyle = '#60a5fa';
  ctx.font = 'bold 12px "JetBrains Mono", monospace';
  ctx.fillText('OFFICIAL QUOTATION', marginX + contentW - 24, y + 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.fillText(quoteRef, marginX + contentW - 24, y + 44);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '13px "Questrial", sans-serif';
  ctx.fillText(`Date: ${dateStr}`, marginX + contentW - 24, y + 76);
  ctx.fillText('Validity: 15 Days', marginX + contentW - 24, y + 98);

  y += 172;

  // =========================================================================
  // 2. CUSTOMER DETAILS
  // =========================================================================
  drawRoundedRect(ctx, marginX, y, contentW, 108, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 13px "Questrial", sans-serif';
  ctx.fillText('1. CUSTOMER DETAILS', marginX + 20, y + 14);

  const custName = customer.name.trim() || 'Valued Customer';
  const custPhone = customer.phone.trim() || 'Not Provided';
  const custCity = customer.city.trim() || 'Pune, Maharashtra';

  const colW = (contentW - 40) / 3;
  const custFields = [
    { label: 'Customer Name', value: custName },
    { label: 'Phone / WhatsApp', value: custPhone },
    { label: 'Site City / Area', value: custCity },
  ];
  custFields.forEach((f, idx) => {
    const fx = marginX + 20 + idx * colW;
    ctx.fillStyle = '#64748b';
    ctx.font = '12px "Questrial", sans-serif';
    ctx.fillText(f.label, fx, y + 42);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px "Questrial", sans-serif';
    ctx.fillText(f.value.slice(0, 32), fx, y + 62);
  });

  y += 126;

  // =========================================================================
  // 3. FINALISED DESIGN WITH DRAWING
  // =========================================================================
  const designSectionH = 560;
  drawRoundedRect(ctx, marginX, y, contentW, designSectionH, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 13px "Questrial", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('2. FINALISED DOOR DESIGN & TECHNICAL ELEVATION DRAWING', marginX + 20, y + 14);

  // Left CAD Box
  const cadBoxX = marginX + 20;
  const cadBoxY = y + 42;
  const cadBoxW = 630;
  const cadBoxH = capturedSnapshot ? 355 : 496;

  drawRoundedRect(ctx, cadBoxX, cadBoxY, cadBoxW, cadBoxH, 8);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.stroke();

  drawParametricCadOnCanvas(ctx, cadBoxX, cadBoxY, cadBoxW, cadBoxH, config, allowances);

  // Optional Room / 3D Snapshot beneath CAD
  if (capturedSnapshot) {
    const snapImg = await loadImageSafe(capturedSnapshot);
    const snapY = cadBoxY + cadBoxH + 12;
    const snapH = 128;
    drawRoundedRect(ctx, cadBoxX, snapY, cadBoxW, snapH, 8);
    ctx.fillStyle = '#f1f5f9';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
    if (snapImg) {
      ctx.drawImage(snapImg, cadBoxX + 10, snapY + 8, 188, snapH - 16);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px "Questrial", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Attached Site / 3D Preview Snapshot', cadBoxX + 214, snapY + 26);
      ctx.fillStyle = '#475569';
      ctx.font = '12px "Questrial", sans-serif';
      ctx.fillText(
        'Visual reference captured during configuration for site alignment.',
        cadBoxX + 214,
        snapY + 50
      );
      ctx.fillText(
        `${config.folds} Folds · ${config.widthMm} × ${config.heightMm} mm · ${getFinishLabel(config.finishColor)}`,
        cadBoxX + 214,
        snapY + 72
      );
    }
  }

  // Right Spec Table
  const specX = cadBoxX + cadBoxW + 20;
  const specW = contentW - 40 - cadBoxW - 20;
  const specY = y + 42;

  drawRoundedRect(ctx, specX, specY, specW, 496, 8);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px "Questrial", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Finalised Specifications', specX + 16, specY + 14);

  const verticalText =
    config.material === 'material_a'
      ? config.verticalBars === 'none'
        ? 'None (Horizontal Grille)'
        : config.verticalBars === 'one_center'
          ? '1 Center Bar (10×10 mm)'
          : '2 Center Bars (100 mm apart)'
      : '1 Center Vertical Tube per fold';

  const specs = [
    ['Overall Opening', `${config.widthMm} × ${config.heightMm} mm (${quote.widthFt} × ${quote.heightFt} ft)`],
    ['Total Surface Area', `${quote.areaSqFt} sq ft (${quote.areaSqM} m²)`],
    ['Configuration', `${config.folds} Folds · Outward Opening Only`],
    ['Material Profile', getMaterialLabel(config)],
    [
      'Horizontal Bars',
      `${config.horizontalBarCount} bars / fold (${dist.spacing} mm spacing)`,
    ],
    ['Vertical Bars', verticalText],
    ['Center Member', getCenterMemberLabel(config.centerMember)],
    [
      'Lock & Hardware',
      config.lockType === 'mortise_lock'
        ? 'Mortise Lock (In) + 6" Handles (Adj In & Out)'
        : '10" SS Handrop (In) + 6" Handles (Adj In & Out)',
    ],
    ['Towerbolts & Hinges', `${config.folds} SS Push-Lock Towerbolts + ${config.folds * 2} Hinges`],
    ['Powder Coat Finish', getFinishLabel(config.finishColor)],
    ['Glazing Option', getGlassLabel(config.glassType)],
    [
      'Mosquito Windows',
      config.mosquitoWindowCount > 0
        ? `${config.mosquitoWindowCount} Nos (SS 304 Mesh)`
        : 'Not Selected',
    ],
  ];

  let rowY = specY + 46;
  specs.forEach(([k, v], i) => {
    if (i > 0) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(specX + 14, rowY - 5);
      ctx.lineTo(specX + specW - 14, rowY - 5);
      ctx.stroke();
    }
    ctx.fillStyle = '#64748b';
    ctx.font = '12px "Questrial", sans-serif';
    ctx.fillText(k, specX + 16, rowY);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px "Questrial", sans-serif';
    const valLines = wrapText(ctx, v, specW - 150);
    ctx.fillText(valLines[0] || '', specX + 144, rowY);
    rowY += 37;
  });

  y += designSectionH + 18;

  // =========================================================================
  // 4. AMOUNT BREAKDOWN
  // =========================================================================
  const amountH = 426;
  drawRoundedRect(ctx, marginX, y, contentW, amountH, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 13px "Questrial", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('3. QUOTATION AMOUNT BREAKDOWN', marginX + 20, y + 14);

  // Table header
  const tblX = marginX + 20;
  const tblW = contentW - 40;
  let tblY = y + 40;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(tblX, tblY, tblW, 34);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 12px "Questrial", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Description', tblX + 14, tblY + 10);
  ctx.fillText('Calculation / Rate', tblX + 490, tblY + 10);
  ctx.textAlign = 'right';
  ctx.fillText('Amount (INR)', tblX + tblW - 14, tblY + 10);

  tblY += 36;
  const rows: Array<{ title: string; rate: string; amount: string }> = [
    {
      title: 'Base Mild Steel French Door Fabrication',
      rate: `${quote.areaSqFt} sq ft × ₹${pricing.baseRatePerSqFt}/sq ft`,
      amount: `₹${quote.basePrice.toLocaleString('en-IN')}`,
    },
    {
      title: 'Locking Hardware & Pull Handles',
      rate:
        config.lockType === 'mortise_lock'
          ? 'SS 304 Mortise Lock (In) + 6" Handles (Adj In & Both Out)'
          : '10" SS Handrop (In) + 6" Handles (Adj In & Both Out)',
      amount:
        quote.lockPrice > 0 ? `₹${quote.lockPrice.toLocaleString('en-IN')}` : 'Included',
    },
    {
      title: 'Mosquito Protection Mesh Windows',
      rate:
        config.mosquitoWindowCount > 0
          ? `${config.mosquitoWindowCount} Nos × ₹${pricing.mosquitoWindowPrice.toLocaleString('en-IN')}`
          : 'Not Selected',
      amount:
        quote.mosquitoMeshPrice > 0
          ? `₹${quote.mosquitoMeshPrice.toLocaleString('en-IN')}`
          : '₹0',
    },
    {
      title: 'Glazing / Glass Panels',
      rate:
        config.glassType === 'toughened'
          ? `${quote.areaSqFt} sq ft × ₹${pricing.toughenedGlassExtraPerSqFt}/sq ft extra`
          : config.glassType === 'one_way_mirror'
            ? `${quote.areaSqFt} sq ft × ₹${pricing.oneWayMirrorExtraPerSqFt}/sq ft extra`
            : getGlassLabel(config.glassType),
      amount:
        quote.glassUpgradePrice > 0
          ? `₹${quote.glassUpgradePrice.toLocaleString('en-IN')}`
          : 'Included',
    },
    {
      title: 'Architectural Powder Coat Finishing',
      rate: getFinishLabel(config.finishColor),
      amount: 'Included',
    },
  ];

  rows.forEach((row) => {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tblX, tblY + 38);
    ctx.lineTo(tblX + tblW, tblY + 38);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px "Questrial", sans-serif';
    ctx.fillText(row.title, tblX + 14, tblY + 12);

    ctx.fillStyle = '#475569';
    ctx.font = '13px "Questrial", sans-serif';
    ctx.fillText(row.rate, tblX + 490, tblY + 12);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText(row.amount, tblX + tblW - 14, tblY + 12);

    tblY += 40;
  });

  // Subtotal & GST
  tblY += 6;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = '13px "Questrial", sans-serif';
  ctx.fillText('Subtotal Fabrication & Hardware', tblX + 490, tblY);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText(`₹${quote.subtotal.toLocaleString('en-IN')}`, tblX + tblW - 14, tblY);

  tblY += 26;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = '13px "Questrial", sans-serif';
  ctx.fillText(`Goods & Services Tax (${pricing.gstPercentage}% GST)`, tblX + 490, tblY);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText(`₹${quote.estimatedGst.toLocaleString('en-IN')}`, tblX + tblW - 14, tblY);

  // Total Bar + Payment Split
  tblY += 32;
  drawRoundedRect(ctx, tblX, tblY, tblW, 82, 8);
  ctx.fillStyle = '#eff6ff';
  ctx.fill();
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const halfAdvance = Math.round(quote.totalEstimate * 0.5);
  const balanceDispatch = quote.totalEstimate - halfAdvance;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 13px "Questrial", sans-serif';
  ctx.fillText('PAYMENT SCHEDULE SUMMARY', tblX + 18, tblY + 14);

  ctx.fillStyle = '#0f172a';
  ctx.font = '14px "Questrial", sans-serif';
  ctx.fillText(
    `50% Advance on Order: ₹${halfAdvance.toLocaleString('en-IN')}   |   Before Dispatch (Remaining 50% / 100% Clear): ₹${balanceDispatch.toLocaleString('en-IN')}`,
    tblX + 18,
    tblY + 42
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 12px "Questrial", sans-serif';
  ctx.fillText('TOTAL ESTIMATED AMOUNT (INCL. GST)', tblX + tblW - 18, tblY + 14);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText(`₹${quote.totalEstimate.toLocaleString('en-IN')}`, tblX + tblW - 18, tblY + 36);

  y += amountH + 18;

  // =========================================================================
  // 5. TERMS & CONDITIONS
  // =========================================================================
  const termsH = H - y - 48;
  drawRoundedRect(ctx, marginX, y, contentW, termsH, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 13px "Questrial", sans-serif';
  ctx.fillText('4. TERMS & CONDITIONS', marginX + 20, y + 16);

  const terms = [
    '1. Payment Terms: 50% advance payment is required with order confirmation. 100% balance payment must be cleared before dispatch from our Pune manufacturing unit.',
    '2. Transport & Delivery Charges: Transportation, loading/unloading, and site delivery charges are extra at actuals and payable upon/after delivery at site.',
    '3. Delivery & Manufacturing Time: Estimated manufacturing and dispatch timeline is 15 to 20 working days from final site measurement sign-off and receipt of 50% advance.',
    '4. Quotation Validity & Site Measurement: This quotation is valid for 15 days. Final fabrication drawings and cutting start only after physical site aperture verification.',
    '5. Civil Work & Site Readiness: Masonry, plastering, sill/floor levelling, structural lintel support, and post-fit wall finishing/grouting are excluded from scope.',
    '6. Custom Order Cancellation: All French doors are custom-engineered to exact opening dimensions; orders cannot be cancelled or altered once cutting commences.',
    '7. Glass & Handover Responsibility: Safe factory packaging is ensured; post-dispatch transit breakage (if customer transport), unloading mishandling, and post-handover glass breakage are excluded.',
    '8. Workmanship Warranty: 1-year warranty on mild steel welding integrity and powder-coat finish under normal residential/commercial use (excludes physical impact & harsh chemicals).',
  ];

  let ty = y + 44;
  ctx.font = '13px "Questrial", sans-serif';
  terms.forEach((term) => {
    const wrapped = wrapText(ctx, term, contentW - 44);
    wrapped.forEach((line, lIdx) => {
      ctx.fillStyle = lIdx === 0 ? '#0f172a' : '#334155';
      ctx.fillText(line, marginX + 20, ty);
      ty += 18;
    });
    ty += 6;
  });

  // Footer strip inside sheet
  ctx.fillStyle = '#64748b';
  ctx.font = '12px "Questrial", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Generated by Precision Struct Solution, Pune  ·  Enquiries & Orders: +91 70282 46900  ·  https://precisionstructsolution.com',
    W / 2,
    y + termsH - 26
  );

  const safeCust = custName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Customer';
  const fileName = `PrecisionStruct_Quotation_${safeCust}_${config.widthMm}x${config.heightMm}.png`;

  return {
    dataUrl: canvas.toDataURL('image/png'),
    quoteRef,
    issuedAt: dateStr,
    fileName,
  };
}
