import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  Info,
  X,
} from 'lucide-react';

interface WixEmbedModalProps {
  onClose: () => void;
}

const PUBLIC_WEBSITE_URL =
  'https://ais-pre-hpe5awrp2ibejgtodc7tgn-178401870580.asia-east1.run.app';

export const WixEmbedModal: React.FC<WixEmbedModalProps> = ({ onClose }) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [copiedVelo, setCopiedVelo] = useState(false);

  const liveUrl =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? PUBLIC_WEBSITE_URL
      : PUBLIC_WEBSITE_URL;

  const iframeCode = `<iframe
  id="pss-door-configurator"
  src="${liveUrl}"
  width="100%"
  height="880"
  style="border:none;border-radius:12px;overflow:hidden;"
  allow="camera; microphone; xr-spatial-tracking"
  allowfullscreen
></iframe>`;

  const veloCode = `// Wix Velo Page Code (Optional for syncing quote with Wix CRM/CMS)
$w.onReady(function () {
  $w("#htmlDoorConfigurator").onMessage((event) => {
    const doorData = event.data;
    console.log("Customer door quote received in Wix:", doorData);
  });
});`;

  const copyText = (text: string, target: 'url' | 'html' | 'velo') => {
    navigator.clipboard.writeText(text);
    if (target === 'url') {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } else if (target === 'html') {
      setCopiedHtml(true);
      setTimeout(() => setCopiedHtml(false), 2500);
    } else {
      setCopiedVelo(true);
      setTimeout(() => setCopiedVelo(false), 2500);
    }
  };

  const handleDownloadHtml = () => {
    const link = document.createElement('a');
    link.href = '/Precision_Struct_French_Door_Designer.html';
    link.download = 'Precision_Struct_French_Door_Designer.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Website Link, Standalone HTML & Wix Embed
              </h2>
              <p className="text-xs text-slate-500">
                Share the live website link, download a single self-contained HTML file, or embed on Wix
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Website & HTML Modal"
            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 text-xs">
          {/* 1. Live Website Link */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-blue-800 uppercase tracking-wider">
                  Live Customer Website Link
                </div>
                <p className="text-slate-700 mt-1">
                  Share this direct website URL with customers so they can configure their French door
                  in 3D/AR and download PNG or A4 PDF quotations.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[200px] px-3 py-2 bg-white border border-blue-200 rounded-lg font-mono text-[11px] text-slate-900 truncate select-all">
                {liveUrl}
              </div>
              <button
                type="button"
                onClick={() => copyText(liveUrl, 'url')}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg transition whitespace-nowrap"
              >
                {copiedUrl ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedUrl ? 'Copied Link' : 'Copy Link'}</span>
              </button>
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Site</span>
              </a>
            </div>
          </div>

          {/* 2. Download Standalone Single-File HTML */}
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3 flex-1 min-w-[240px]">
              <div className="p-2 rounded-lg bg-white border border-emerald-200 text-emerald-700 shrink-0">
                <FileCode2 className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm">
                  Download Standalone Website HTML File
                </div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  Complete self-contained <code className="bg-white px-1 rounded border border-emerald-200 font-mono">.html</code>{' '}
                  file containing the entire 3D/2D Designer, Handrop & Push-Lock hardware, PNG Photo,
                  and A4 PDF Quote generator. Open locally or upload to any hosting/domain as{' '}
                  <code className="bg-white px-1 rounded border border-emerald-200 font-mono">index.html</code>.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Download HTML File</span>
            </button>
          </div>

          {/* 3. Wix Website Embed Section */}
          <div className="flex flex-col gap-3 pt-2 border-t border-slate-200">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Code2 className="w-4 h-4 text-blue-600" />
              <span>Embed in Wix / Existing Website</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">HTML Iframe Embed Code</span>
              <button
                type="button"
                onClick={() => copyText(iframeCode, 'html')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
              >
                {copiedHtml ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedHtml ? 'Copied' : 'Copy Embed Code'}</span>
              </button>
            </div>
            <pre className="p-3.5 bg-slate-900 text-slate-100 rounded-xl font-mono text-[11px] overflow-x-auto select-all">
              {iframeCode}
            </pre>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5 text-slate-700">
              <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <div>
                <strong>For AR Camera in Wix / External Site:</strong> Ensure{' '}
                <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono">
                  allow=&quot;camera; microphone; xr-spatial-tracking&quot;
                </code>{' '}
                is preserved so browsers permit rear camera access inside the iframe.
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">Optional: Wix Velo Code</span>
                <button
                  type="button"
                  onClick={() => copyText(veloCode, 'velo')}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg border border-slate-200 transition"
                >
                  {copiedVelo ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedVelo ? 'Copied' : 'Copy Velo'}</span>
                </button>
              </div>
              <pre className="p-3 bg-slate-900 text-slate-200 rounded-xl font-mono text-[11px] overflow-x-auto">
                {veloCode}
              </pre>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
