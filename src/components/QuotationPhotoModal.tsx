import React from 'react';
import { Check, Copy, Download, FileDown, MessageCircle, Printer, X } from 'lucide-react';
import type { GeneratedQuotationPhoto } from '../utils/quotationImage';

interface QuotationPhotoModalProps {
  photo: GeneratedQuotationPhoto;
  whatsappUrl: string;
  onDownloadPdf?: () => void;
  downloadingPdf?: boolean;
  onCopySummary?: () => void;
  copied?: boolean;
  onClose: () => void;
}

export const QuotationPhotoModal: React.FC<QuotationPhotoModalProps> = ({
  photo,
  whatsappUrl,
  onDownloadPdf,
  downloadingPdf = false,
  onCopySummary,
  copied = false,
  onClose,
}) => {
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = photo.dataUrl;
    link.download = photo.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[94vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Official Quotation Photo Ready
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Ref: {photo.quoteRef} · Issued: {photo.issuedAt} · Includes Company Details, Customer
              Details, Finalised CAD Drawing, Amount & Terms
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quotation Photo"
            className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-100 flex justify-center">
          <img
            src={photo.dataUrl}
            alt={`Precision Struct Solution Official Quotation ${photo.quoteRef}`}
            className="w-full max-w-2xl h-auto rounded-lg shadow-lg border border-slate-300 bg-white"
          />
        </div>

        <div className="px-5 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            Save this quotation photo and attach or share directly on WhatsApp (+91 70282 46900).
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {onCopySummary && (
              <button
                type="button"
                onClick={onCopySummary}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition border border-slate-200 whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copied ? 'Copied Text' : 'Copy Text'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition border border-slate-200 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send on WhatsApp (+91 70282 46900)</span>
            </a>

            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition shadow-sm whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Download Photo (PNG)</span>
            </button>

            {onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                disabled={downloadingPdf}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold transition shadow-sm whitespace-nowrap"
              >
                <FileDown className="w-4 h-4" />
                <span>{downloadingPdf ? 'Creating PDF...' : 'Download A4 PDF'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
