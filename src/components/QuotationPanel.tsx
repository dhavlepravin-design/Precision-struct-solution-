import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  Copy,
  Download,
  FileDown,
  FileImage,
  Info,
  Printer,
  Send,
} from 'lucide-react';
import {
  buildWhatsAppSummary,
  calculateQuote,
  getFinishLabel,
  getGlassLabel,
} from '../utils/doorMath';
import {
  generateQuotationPhoto,
  type GeneratedQuotationPhoto,
} from '../utils/quotationImage';
import { generateAndDownloadQuotationPdf } from '../utils/quotationPdf';
import { QuotationPhotoModal } from './QuotationPhotoModal';
import type {
  AllowancesConfig,
  DoorConfig,
  PricingConfig,
} from '../types/door';

interface QuotationPanelProps {
  config: DoorConfig;
  allowances: AllowancesConfig;
  pricing: PricingConfig;
  capturedRoomSnapshot: string | null;
}

export const QuotationPanel: React.FC<QuotationPanelProps> = ({
  config,
  allowances,
  pricing,
  capturedRoomSnapshot,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCity, setCustomerCity] = useState('Pune');
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [generatedPhoto, setGeneratedPhoto] = useState<GeneratedQuotationPhoto | null>(null);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const quote = calculateQuote(config, pricing);
  const customerLine = customerName.trim()
    ? `${customerName.trim()} (${customerCity.trim() || 'Pune'}, Tel: ${customerPhone.trim() || 'N/A'})`
    : undefined;
  const whatsappText = buildWhatsAppSummary(config, quote, customerLine);
  const cleanPhone = pricing.businessPhone.replace(/[^0-9]/g, '') || '917028246900';
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappText)}`;

  const handleCopySummary = () => {
    navigator.clipboard.writeText(whatsappText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSendEnquiry = async () => {
    setErrorMsg(null);
    setGenerating(true);
    try {
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
      const photo = await generateQuotationPhoto({
        config,
        allowances,
        pricing,
        customer: {
          name: customerName,
          phone: customerPhone,
          city: customerCity,
        },
        capturedSnapshot: capturedRoomSnapshot,
      });
      setGeneratedPhoto(photo);
      setShowPhotoModal(true);
    } catch {
      setErrorMsg('Unable to generate quotation photo. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDirectDownload = () => {
    if (!generatedPhoto) return;
    const link = document.createElement('a');
    link.href = generatedPhoto.dataUrl;
    link.download = generatedPhoto.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadPdf = async (quoteRefOverride?: string) => {
    setErrorMsg(null);
    setDownloadingPdf(true);
    try {
      await generateAndDownloadQuotationPdf({
        config,
        allowances,
        pricing,
        customer: {
          name: customerName,
          phone: customerPhone,
          city: customerCity,
        },
        capturedSnapshot: capturedRoomSnapshot,
        quoteRefOverride,
      });
    } catch {
      setErrorMsg('Unable to generate PDF quotation. Please try again.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const displayPhone =
    cleanPhone === '917028246900' ? '+91 70282 46900' : pricing.businessPhone;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-5 text-slate-900">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-blue-700">Instant Quotation Calculator</p>
          <h2 className="text-xl font-bold text-slate-900 mt-0.5">Manufacturing Estimate</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleDownloadPdf(generatedPhoto?.quoteRef)}
            disabled={downloadingPdf}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold transition shadow-xs whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{downloadingPdf ? 'Creating PDF...' : 'Download PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition border border-slate-200 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition border border-slate-200 whitespace-nowrap"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied!' : 'Copy Summary'}</span>
          </button>
        </div>
      </div>

      {/* Total Estimate Highlight */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 md:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-blue-800 font-semibold">
            Total Estimated Quotation (Ex-Factory Pune)
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-1 flex items-baseline gap-1 tabular-nums">
            <span className="text-blue-700 text-2xl font-bold">₹</span>
            <span>{quote.totalEstimate.toLocaleString('en-IN')}</span>
            <span className="text-xs font-normal text-slate-600 ml-1">(incl. 18% GST)</span>
          </div>
          <div className="text-xs text-slate-600 mt-1 tabular-nums">
            Base + Hardware: ₹{quote.subtotal.toLocaleString('en-IN')} · GST ({pricing.gstPercentage}%):
            ₹{quote.estimatedGst.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs text-slate-600">Total Surface Area</div>
          <div className="text-xl font-mono tabular-nums font-bold text-blue-700">
            {quote.areaSqFt} sq ft
          </div>
          <div className="text-[11px] text-slate-600 tabular-nums">
            {quote.areaSqM} m² · {quote.widthFt} ft × {quote.heightFt} ft
          </div>
        </div>
      </div>

      {/* Detailed Cost Breakdown */}
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 flex flex-col gap-2 text-xs">
        <div className="font-bold text-slate-800 text-xs mb-1">Detailed Cost Breakdown</div>

        <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
          <div>
            <span className="font-medium text-slate-900">Base Steel Fabrication</span>
            <div className="text-[11px] text-slate-600 tabular-nums">
              {quote.areaSqFt} sq ft × ₹{pricing.baseRatePerSqFt}/sq ft
            </div>
          </div>
          <span className="font-mono tabular-nums font-bold text-slate-900">
            ₹{quote.basePrice.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
          <div>
            <span className="font-medium text-slate-900">Locking Hardware & Handles</span>
            <div className="text-[11px] text-slate-600">
              {config.lockType === 'mortise_lock'
                ? 'Laxmi SS 304 Mortise Lock (Inside) + 6" SS Handles (Adj. Fold Inside & Both Outside)'
                : '10" SS Handrop Lock (Inside) + 6" SS Handles (Adj. Fold Inside & Both Outside)'}
            </div>
          </div>
          <span className="font-mono tabular-nums font-bold text-slate-900">
            {config.lockType === 'mortise_lock'
              ? `₹${quote.lockPrice.toLocaleString('en-IN')}`
              : 'Included'}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
          <div>
            <span className="font-medium text-slate-900">Center Member & Hinges</span>
            <div className="text-[11px] text-slate-600">
              {config.centerMember === 'band_150'
                ? '150 mm solid member at exact center'
                : config.centerMember === 't_section_65'
                  ? '65 mm T-section at exact center'
                  : 'No center member'}{' '}
              · Hinges top & bottom ({allowances.hingeFromEnd} mm from ends)
            </div>
          </div>
          <span className="font-mono font-bold text-slate-900">Included</span>
        </div>

        <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
          <div>
            <span className="font-medium text-slate-900">Mosquito Window Net</span>
            <div className="text-[11px] text-slate-600 tabular-nums">
              {config.mosquitoWindowCount > 0
                ? `${config.mosquitoWindowCount} × SS 304 Mesh Window (₹${pricing.mosquitoWindowPrice} each)`
                : 'Not Selected'}
            </div>
          </div>
          <span className="font-mono tabular-nums font-bold text-slate-900">
            {config.mosquitoWindowCount > 0
              ? `₹${quote.mosquitoMeshPrice.toLocaleString('en-IN')}`
              : '₹0'}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
          <div>
            <span className="font-medium text-slate-900">Glazing / Glass Panels</span>
            <div className="text-[11px] text-slate-600">{getGlassLabel(config.glassType)}</div>
          </div>
          <span className="font-mono tabular-nums font-bold text-slate-900">
            {quote.glassUpgradePrice > 0
              ? `₹${quote.glassUpgradePrice.toLocaleString('en-IN')}`
              : 'Included'}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
          <div>
            <span className="font-medium text-slate-900">Finishing & Coating</span>
            <div className="text-[11px] text-slate-600">
              {getFinishLabel(config.finishColor)} (Standard)
            </div>
          </div>
          <span className="font-mono font-bold text-slate-900">Included</span>
        </div>

        <div className="flex items-center justify-between pt-1.5 text-slate-800 font-medium">
          <span>Subtotal Fabrication</span>
          <span className="font-mono tabular-nums">
            ₹{quote.subtotal.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-600">
          <span>Goods & Services Tax ({pricing.gstPercentage}% GST)</span>
          <span className="font-mono tabular-nums">
            ₹{quote.estimatedGst.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {capturedRoomSnapshot && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="text-emerald-900 font-medium">
              Site / 3D Snapshot ready and embedded inside your Quotation Photo.
            </span>
          </div>
          <img
            src={capturedRoomSnapshot}
            alt="Captured room door preview"
            className="w-12 h-9 object-cover rounded border border-emerald-300 shrink-0"
          />
        </div>
      )}

      {/* Customer Enquiry & Instant Photo Quotation Form */}
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 flex flex-col gap-3">
        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
          <Send className="w-3.5 h-3.5 text-blue-600" />
          <span>Customer Enquiry & Official Quotation Photo</span>
        </div>
        <p className="text-[11px] text-slate-600">
          Enter your details and submit enquiry to immediately receive your downloadable Quotation
          Photo (with company details, customer details, finalised 2D CAD drawing, amount, and terms).
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <input
            type="text"
            placeholder="Your Name (e.g. Rahul Sharma)"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            aria-label="Customer Name"
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600"
          />
          <input
            type="tel"
            placeholder="Your Phone / WhatsApp"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            aria-label="Customer Phone or WhatsApp"
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600"
          />
          <input
            type="text"
            placeholder="City / Area (e.g. Pune, Baner)"
            value={customerCity}
            onChange={(e) => setCustomerCity(e.target.value)}
            aria-label="Site City or Area"
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>

        {errorMsg && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleSendEnquiry}
            disabled={generating}
            className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition shadow-sm text-xs md:text-sm whitespace-nowrap"
          >
            <FileImage className="w-4 h-4 shrink-0" />
            <span>
              {generating
                ? 'Generating Photo...'
                : `Get Quotation Photo (${displayPhone})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleDownloadPdf(generatedPhoto?.quoteRef)}
            disabled={downloadingPdf}
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition shadow-sm text-xs md:text-sm whitespace-nowrap"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>
              {downloadingPdf ? 'Creating Print PDF...' : 'Download A4 PDF Quote'}
            </span>
          </button>
        </div>

        {generatedPhoto && (
          <div className="p-3 bg-white border border-blue-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <div className="font-semibold text-slate-900">
                Quotation Generated ({generatedPhoto.quoteRef})
              </div>
              <div className="text-[11px] text-slate-600">
                Download print-ready A4 PDF, save Quotation Photo, or share on WhatsApp.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowPhotoModal(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition"
              >
                Preview
              </button>
              <button
                type="button"
                onClick={handleDirectDownload}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-semibold transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PNG Photo</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadPdf(generatedPhoto.quoteRef)}
                disabled={downloadingPdf}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold transition"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Key Commercial Terms Summary */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed flex items-start gap-2.5">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-slate-900">Standard Payment & Delivery Terms:</span>{' '}
          50% advance on order confirmation · 100% balance before dispatch · Transport charges extra
          at actuals upon/after delivery · Manufacturing lead time: 15 to 20 working days from
          measurement sign-off.
        </div>
      </div>

      {showPhotoModal && generatedPhoto && (
        <QuotationPhotoModal
          photo={generatedPhoto}
          whatsappUrl={whatsappUrl}
          onDownloadPdf={() => handleDownloadPdf(generatedPhoto.quoteRef)}
          downloadingPdf={downloadingPdf}
          onClose={() => setShowPhotoModal(false)}
        />
      )}
    </div>
  );
};
