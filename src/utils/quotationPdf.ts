import { jsPDF } from 'jspdf';
import {
  calculateBarDistribution,
  calculateQuote,
  getCenterMemberLabel,
  getFinishLabel,
  getGlassLabel,
  getMaterialLabel,
} from './doorMath';
import {
  drawParametricCadOnCanvas,
  loadImageSafe,
} from './quotationImage';
import type {
  AllowancesConfig,
  CustomerDetails,
  DoorConfig,
  PricingConfig,
} from '../types/door';

export interface GeneratedQuotationPdfResult {
  quoteRef: string;
  issuedAt: string;
  fileName: string;
}

function formatInrPdf(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-IN')}`;
}

async function renderLogoDataUrl(): Promise<string | null> {
  const img = await loadImageSafe('/logo.png');
  if (!img) return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);
  ctx.drawImage(img, 12, 12, 232, 232);
  return c.toDataURL('image/png');
}

function renderCadDataUrl(
  config: DoorConfig,
  allowances: AllowancesConfig,
  widthPx: number,
  heightPx: number
): string {
  const c = document.createElement('canvas');
  c.width = widthPx;
  c.height = heightPx;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, widthPx, heightPx);
  drawParametricCadOnCanvas(ctx, 0, 0, widthPx, heightPx, config, allowances);
  return c.toDataURL('image/png');
}

export async function generateAndDownloadQuotationPdf(params: {
  config: DoorConfig;
  allowances: AllowancesConfig;
  pricing: PricingConfig;
  customer: CustomerDetails;
  capturedSnapshot?: string | null;
  quoteRefOverride?: string;
}): Promise<GeneratedQuotationPdfResult> {
  const { config, allowances, pricing, customer, capturedSnapshot, quoteRefOverride } = params;
  const quote = calculateQuote(config, pricing);
  const dist = calculateBarDistribution(config, allowances);

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const quoteRef =
    quoteRefOverride ||
    `PSS-${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}${String(now.getDate()).padStart(2, '0')}-${String(
      Math.floor(1000 + Math.random() * 9000)
    )}`;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = 210;
  const marginX = 10;
  const contentW = pageW - marginX * 2; // 190 mm

  // White paper & subtle outer border
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, 297, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.rect(5, 5, 200, 287);

  // =========================================================================
  // 1. COMPANY HEADER BANNER (y = 9 .. 35)
  // =========================================================================
  let y = 9;
  doc.setFillColor(15, 23, 42); // #0f172a
  doc.roundedRect(marginX, y, contentW, 26, 2.5, 2.5, 'F');

  const logoDataUrl = await renderLogoDataUrl();
  let companyTextX = marginX + 5;
  if (logoDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(marginX + 3.5, y + 3.5, 19, 19, 2, 2, 'F');
    doc.addImage(logoDataUrl, 'PNG', marginX + 4.5, y + 4.5, 17, 17);
    companyTextX = marginX + 26;
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('PRECISION STRUCT SOLUTION', companyTextX, y + 8.5);

  doc.setTextColor(147, 197, 253);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(
    'Custom Mild Steel French Doors · Structural Partitions · Architectural Glazing',
    companyTextX,
    y + 13.5
  );

  doc.setTextColor(226, 232, 240);
  doc.setFontSize(7.8);
  doc.text(
    'Pune, Maharashtra, India  |  Phone / WhatsApp: +91 70282 46900',
    companyTextX,
    y + 18.2
  );

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(7.2);
  doc.text('Web: https://precisionstructsolution.com', companyTextX, y + 22.5);

  // Right Quote Badge
  doc.setTextColor(96, 165, 250);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('OFFICIAL QUOTATION', marginX + contentW - 4, y + 7.5, { align: 'right' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(quoteRef, marginX + contentW - 4, y + 13, { align: 'right' });

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Date: ${dateStr}`, marginX + contentW - 4, y + 18, { align: 'right' });
  doc.text('Validity: 15 Days', marginX + contentW - 4, y + 22.2, { align: 'right' });

  // =========================================================================
  // 2. CUSTOMER DETAILS (y = 38 .. 57)
  // =========================================================================
  y = 38;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(marginX, y, contentW, 19, 2, 2, 'FD');

  doc.setTextColor(29, 78, 216);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('1. CUSTOMER DETAILS', marginX + 4, y + 5.2);

  const custName = customer.name.trim() || 'Valued Customer';
  const custPhone = customer.phone.trim() || 'Not Provided';
  const custCity = customer.city.trim() || 'Pune, Maharashtra';

  const colW = (contentW - 8) / 3;
  const custFields = [
    { label: 'Customer Name', value: custName },
    { label: 'Phone / WhatsApp', value: custPhone },
    { label: 'Site City / Area', value: custCity },
  ];

  custFields.forEach((f, idx) => {
    const fx = marginX + 4 + idx * colW;
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.text(f.label, fx, y + 10.2);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.text(f.value.slice(0, 32), fx, y + 15.2);
  });

  // =========================================================================
  // 3. FINALISED DESIGN & TECHNICAL ELEVATION DRAWING (y = 60 .. 144)
  // =========================================================================
  y = 60;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(marginX, y, contentW, 84, 2, 2, 'FD');

  doc.setTextColor(29, 78, 216);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('2. FINALISED DOOR DESIGN & TECHNICAL ELEVATION DRAWING', marginX + 4, y + 5.2);

  const cadBoxX = marginX + 3.5;
  const cadBoxY = y + 8;
  const cadBoxW = 96;
  const cadBoxH = capturedSnapshot ? 52 : 73;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(cadBoxX, cadBoxY, cadBoxW, cadBoxH, 1.5, 1.5, 'FD');

  // High-DPI CAD image scaled neatly inside CAD box
  const cadDataUrl = renderCadDataUrl(
    config,
    allowances,
    1200,
    capturedSnapshot ? 650 : 910
  );
  if (cadDataUrl) {
    doc.addImage(cadDataUrl, 'PNG', cadBoxX + 1, cadBoxY + 1, cadBoxW - 2, cadBoxH - 2);
  }

  // Optional 3D / AR Snapshot beneath CAD
  if (capturedSnapshot) {
    const snapY = cadBoxY + cadBoxH + 2;
    const snapH = 19;
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(cadBoxX, snapY, cadBoxW, snapH, 1.5, 1.5, 'FD');

    try {
      doc.addImage(capturedSnapshot, 'PNG', cadBoxX + 1.5, snapY + 1.5, 26, snapH - 3);
    } catch {
      // ignore invalid dataUrl format edge cases
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('Attached Site / 3D Preview Snapshot', cadBoxX + 30, snapY + 6.5);

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.text(
      'Captured visual preview for site opening verification.',
      cadBoxX + 30,
      snapY + 11
    );
    doc.text(
      `${config.folds} Folds · ${config.widthMm} x ${config.heightMm} mm · ${getFinishLabel(config.finishColor)}`,
      cadBoxX + 30,
      snapY + 15.2
    );
  }

  // Right Specifications Table
  const specX = cadBoxX + cadBoxW + 3.5;
  const specW = contentW - 7 - cadBoxW - 3.5; // 83.5 mm
  const specY = y + 8;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(specX, specY, specW, 73, 1.5, 1.5, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Finalised Specifications', specX + 3, specY + 5);

  const verticalText =
    config.material === 'material_a'
      ? config.verticalBars === 'none'
        ? 'None (Horizontal Grille)'
        : config.verticalBars === 'one_center'
          ? '1 Center Bar (10x10 mm)'
          : '2 Center Bars (100 mm gap)'
      : '1 Center Vertical Tube/fold';

  const specs: Array<[string, string]> = [
    [
      'Opening Size',
      `${config.widthMm} x ${config.heightMm} mm (${quote.widthFt} x ${quote.heightFt} ft)`,
    ],
    ['Surface Area', `${quote.areaSqFt} sq ft (${quote.areaSqM} m2)`],
    ['Configuration', `${config.folds} Folds · Outward Opening Only`],
    ['Material Profile', getMaterialLabel(config).replace('×', 'x')],
    ['Horizontal Bars', `${config.horizontalBarCount}/fold (${dist.spacing} mm gap)`],
    ['Vertical Bars', verticalText],
    ['Center Member', getCenterMemberLabel(config.centerMember)],
    [
      'Lock & Handles',
      config.lockType === 'mortise_lock'
        ? 'Mortise (In) + 6" Handles (Adj/Out)'
        : '10" Handrop (In) + 6" Handles (Adj/Out)',
    ],
    ['Towerbolts', `${config.folds} SS Push-Lock + ${config.folds * 2} Hinges`],
    ['Finish', getFinishLabel(config.finishColor)],
    ['Glazing', getGlassLabel(config.glassType)],
    [
      'Mosquito Mesh',
      config.mosquitoWindowCount > 0
        ? `${config.mosquitoWindowCount} Nos (SS 304 Mesh)`
        : 'Not Selected',
    ],
  ];

  let rowY = specY + 10.5;
  specs.forEach(([k, v], idx) => {
    if (idx > 0) {
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(specX + 2.5, rowY - 3.3, specX + specW - 2.5, rowY - 3.3);
    }
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.text(k, specX + 3, rowY);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.9);
    const wrappedVal = doc.splitTextToSize(v, specW - 31) as string[];
    doc.text(wrappedVal[0] || '', specX + 28, rowY);
    rowY += 5.2;
  });

  // =========================================================================
  // 4. QUOTATION AMOUNT BREAKDOWN (y = 147 .. 216)
  // =========================================================================
  y = 147;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, y, contentW, 69, 2, 2, 'FD');

  doc.setTextColor(29, 78, 216);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('3. QUOTATION AMOUNT BREAKDOWN', marginX + 4, y + 5.2);

  const tblX = marginX + 3.5;
  const tblW = contentW - 7;
  let tblY = y + 8;

  // Header strip
  doc.setFillColor(241, 245, 249);
  doc.rect(tblX, tblY, tblW, 6, 'F');
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text('Description', tblX + 2.5, tblY + 4.1);
  doc.text('Calculation / Rate', tblX + 76, tblY + 4.1);
  doc.text('Amount (INR)', tblX + tblW - 2.5, tblY + 4.1, { align: 'right' });

  tblY += 6.2;
  const amountRows: Array<{ title: string; rate: string; amount: string }> = [
    {
      title: 'Base Mild Steel French Door Fabrication',
      rate: `${quote.areaSqFt} sq ft x ${formatInrPdf(pricing.baseRatePerSqFt)}/sq ft`,
      amount: formatInrPdf(quote.basePrice),
    },
    {
      title: 'Locking Hardware & Pull Handles',
      rate:
        config.lockType === 'mortise_lock'
          ? 'SS 304 Mortise Lock (In) + 6" Handles (Adj In & Both Out)'
          : '10" SS Handrop (In) + 6" Handles (Adj In & Both Out)',
      amount: quote.lockPrice > 0 ? formatInrPdf(quote.lockPrice) : 'Included',
    },
    {
      title: 'Mosquito Protection Mesh Windows',
      rate:
        config.mosquitoWindowCount > 0
          ? `${config.mosquitoWindowCount} Nos x ${formatInrPdf(pricing.mosquitoWindowPrice)}`
          : 'Not Selected',
      amount: quote.mosquitoMeshPrice > 0 ? formatInrPdf(quote.mosquitoMeshPrice) : 'Rs. 0',
    },
    {
      title: 'Glazing / Glass Panels',
      rate:
        config.glassType === 'toughened'
          ? `${quote.areaSqFt} sq ft x ${formatInrPdf(pricing.toughenedGlassExtraPerSqFt)}/sq ft extra`
          : config.glassType === 'one_way_mirror'
            ? `${quote.areaSqFt} sq ft x ${formatInrPdf(pricing.oneWayMirrorExtraPerSqFt)}/sq ft extra`
            : getGlassLabel(config.glassType),
      amount: quote.glassUpgradePrice > 0 ? formatInrPdf(quote.glassUpgradePrice) : 'Included',
    },
    {
      title: 'Architectural Powder Coat Finishing',
      rate: getFinishLabel(config.finishColor),
      amount: 'Included',
    },
  ];

  amountRows.forEach((r) => {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(tblX, tblY + 5.8, tblX + tblW, tblY + 5.8);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.text(r.title, tblX + 2.5, tblY + 4);

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.text(r.rate, tblX + 76, tblY + 4);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.text(r.amount, tblX + tblW - 2.5, tblY + 4, { align: 'right' });

    tblY += 6;
  });

  // Subtotal & GST
  tblY += 3.5;
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.text('Subtotal Fabrication & Hardware', tblX + 76, tblY);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(formatInrPdf(quote.subtotal), tblX + tblW - 2.5, tblY, { align: 'right' });

  tblY += 4.8;
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.text(`Goods & Services Tax (${pricing.gstPercentage}% GST)`, tblX + 76, tblY);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(formatInrPdf(quote.estimatedGst), tblX + tblW - 2.5, tblY, { align: 'right' });

  // Payment Summary & Total Highlight Box
  tblY += 3;
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(147, 197, 253);
  doc.setLineWidth(0.35);
  doc.roundedRect(tblX, tblY, tblW, 13.5, 1.5, 1.5, 'FD');

  const halfAdvance = Math.round(quote.totalEstimate * 0.5);
  const balanceDispatch = quote.totalEstimate - halfAdvance;

  doc.setTextColor(30, 58, 138);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.3);
  doc.text('PAYMENT SCHEDULE SUMMARY', tblX + 3.5, tblY + 4.8);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.text(
    `50% Advance on Order: ${formatInrPdf(halfAdvance)}   |   Before Dispatch (100% Clear): ${formatInrPdf(balanceDispatch)}`,
    tblX + 3.5,
    tblY + 9.8
  );

  doc.setTextColor(29, 78, 216);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('TOTAL ESTIMATED AMOUNT (INCL. GST)', tblX + tblW - 3.5, tblY + 4.6, {
    align: 'right',
  });

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(formatInrPdf(quote.totalEstimate), tblX + tblW - 3.5, tblY + 10.6, {
    align: 'right',
  });

  // =========================================================================
  // 5. TERMS & CONDITIONS (y = 219 .. 287)
  // =========================================================================
  y = 219;
  const termsH = 68;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, y, contentW, termsH, 2, 2, 'FD');

  doc.setTextColor(29, 78, 216);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('4. TERMS & CONDITIONS', marginX + 4, y + 5.2);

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

  let ty = y + 9.8;
  doc.setFontSize(6.9);
  terms.forEach((term) => {
    const lines = doc.splitTextToSize(term, contentW - 8) as string[];
    lines.forEach((line, lIdx) => {
      doc.setTextColor(lIdx === 0 ? 15 : 51, lIdx === 0 ? 23 : 65, lIdx === 0 ? 42 : 85);
      doc.setFont('helvetica', lIdx === 0 ? 'normal' : 'normal');
      doc.text(line, marginX + 4, ty);
      ty += 3.05;
    });
    ty += 0.9;
  });

  // Bottom footer bar inside sheet
  doc.setDrawColor(203, 213, 225);
  doc.line(marginX + 4, y + termsH - 6.5, marginX + contentW - 4, y + termsH - 6.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.text(
    'Precision Struct Solution, Pune  ·  Enquiries & Orders: +91 70282 46900  ·  https://precisionstructsolution.com',
    pageW / 2,
    y + termsH - 2.6,
    { align: 'center' }
  );

  const safeCust =
    custName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Customer';
  const fileName = `PrecisionStruct_Quotation_${safeCust}_${config.widthMm}x${config.heightMm}.pdf`;

  doc.save(fileName);

  return {
    quoteRef,
    issuedAt: dateStr,
    fileName,
  };
}
