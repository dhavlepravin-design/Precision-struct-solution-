import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Check, RotateCcw, X } from 'lucide-react';
import { calculateBarDistribution, getFinishLabel } from '../utils/doorMath';
import type { AllowancesConfig, DoorConfig } from '../types/door';

interface ArRoomModalProps {
  config: DoorConfig;
  allowances: AllowancesConfig;
  onClose: () => void;
  onSaveSnapshot: (dataUrl: string) => void;
}

export const ArRoomModal: React.FC<ArRoomModalProps> = ({
  config,
  allowances,
  onClose,
  onSaveSnapshot,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(55);
  const [scale, setScale] = useState(1);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [swingPct, setSwingPct] = useState(config.openPercentage);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [attachedNotice, setAttachedNotice] = useState(false);

  const dist = calculateBarDistribution(config, allowances);

  useEffect(() => {
    let stream: MediaStream | null = null;
    async function startCamera() {
      try {
        setCameraError(null);
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
      } catch (err) {
        setCameraActive(false);
        const name = err instanceof Error ? err.name : '';
        setCameraError(
          name === 'NotAllowedError'
            ? 'Camera permission denied. Allow camera access or use interactive room simulation mode below.'
            : 'Rear camera unavailable on this device/iframe. Using interactive room simulation mode.'
        );
      }
    }
    startCamera();
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const capturePhoto = useCallback(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 1280;
    canvas.height = 720;

    if (video && video.videoWidth > 0) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(0.7, '#334155');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, canvas.height * 0.76);
      ctx.lineTo(canvas.width, canvas.height * 0.76);
      ctx.stroke();
    }

    const doorW = canvas.width * 0.38 * scale;
    const doorH = doorW * (config.heightMm / config.widthMm);
    const drawX = (canvas.width * posX) / 100 - doorW / 2;
    const drawY = (canvas.height * posY) / 100 - doorH / 2;

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(drawX + doorW / 2, drawY + doorH, doorW * 0.55, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    const frameHex =
      config.finishColor === 'white'
        ? '#f5f5f4'
        : config.finishColor === 'ivory'
          ? '#efe6cf'
          : config.finishColor === 'black'
            ? '#18181b'
            : '#64748b';

    ctx.strokeStyle = frameHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(drawX, drawY, doorW, doorH);

    const leafW = doorW / config.folds;
    for (let i = 0; i < config.folds; i++) {
      const lx = drawX + i * leafW;
      ctx.fillStyle =
        config.glassType === 'no_glass'
          ? 'rgba(255,255,255,0.06)'
          : 'rgba(191, 219, 254, 0.25)';
      ctx.fillRect(lx + 2, drawY + 4, leafW - 4, doorH - 8);
      ctx.strokeStyle = frameHex;
      ctx.lineWidth = 4;
      ctx.strokeRect(lx + 2, drawY + 4, leafW - 4, doorH - 8);

      // Draw bars preview
      const bars = Math.min(config.horizontalBarCount, 14);
      ctx.lineWidth = 2;
      for (let b = 1; b <= bars; b++) {
        const by = drawY + (b / (bars + 1)) * doorH;
        ctx.beginPath();
        ctx.moveTo(lx + 4, by);
        ctx.lineTo(lx + leafW - 4, by);
        ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(24, canvas.height - 54, 520, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(
      `Precision Struct Solution · ${config.folds}-Fold · ${config.widthMm} × ${config.heightMm} mm · ${getFinishLabel(config.finishColor)}`,
      38,
      canvas.height - 32
    );

    setSnapshotUrl(canvas.toDataURL('image/jpeg', 0.92));
    setAttachedNotice(false);
  }, [config, posX, posY, scale]);

  const frameCssColor =
    config.finishColor === 'white'
      ? '#f5f5f4'
      : config.finishColor === 'ivory'
        ? '#efe6cf'
        : config.finishColor === 'black'
          ? '#18181b'
          : '#64748b';

  const foldSquash = Math.max(0.28, 1 - (swingPct / 100) * 0.65);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden text-white">
      <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-white">
            View Door in My Room (AR Camera Overlay)
          </h2>
          <p className="text-xs text-slate-400 tabular-nums">
            {config.widthMm} × {config.heightMm} mm · {config.folds} Folds ·{' '}
            {getFinishLabel(config.finishColor)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AR View"
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 relative bg-slate-900 overflow-hidden flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover ${
            cameraActive ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {!cameraActive && (
          <div className="absolute inset-0 bg-gradient-to-b from-slate-800 via-slate-700 to-slate-900">
            <div className="absolute inset-x-0 bottom-0 h-[26%] border-t border-slate-500/40 bg-slate-900/50" />
          </div>
        )}

        {cameraError && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-md px-3 py-2 rounded-lg bg-slate-950/85 border border-slate-700 text-xs text-slate-200 text-center">
            {cameraError}
          </div>
        )}

        {/* Interactive Overlay Door Frame */}
        <div
          className="relative z-10 pointer-events-none transition-transform duration-75"
          style={{
            position: 'absolute',
            left: `${posX}%`,
            top: `${posY}%`,
            transform: `translate(-50%, -50%) perspective(900px) rotateY(${tiltDeg}deg) scale(${scale})`,
            width: '340px',
            aspectRatio: `${config.widthMm} / ${config.heightMm}`,
          }}
        >
          <div
            className="w-full h-full grid border-4 shadow-2xl"
            style={{
              borderColor: frameCssColor,
              gridTemplateColumns: `repeat(${config.folds}, minmax(0, 1fr))`,
              backgroundColor: 'rgba(15, 23, 42, 0.12)',
            }}
          >
            {Array.from({ length: config.folds }).map((_, idx) => (
              <div
                key={idx}
                className="relative border-2 flex flex-col justify-between overflow-hidden"
                style={{
                  borderColor: frameCssColor,
                  transform: `scaleX(${foldSquash})`,
                  backgroundColor:
                    config.glassType === 'no_glass'
                      ? 'transparent'
                      : config.glassType === 'one_way_mirror'
                        ? 'rgba(148,163,184,0.45)'
                        : 'rgba(191,219,254,0.22)',
                }}
              >
                {dist.memberMm > 0 && (
                  <div
                    className="absolute inset-x-0 top-1/2 -translate-y-1/2"
                    style={{
                      height: config.centerMember === 'band_150' ? '7%' : '3%',
                      backgroundColor: frameCssColor,
                    }}
                  />
                )}
                {Array.from({ length: Math.min(config.horizontalBarCount, 12) }).map((__, b) => (
                  <div
                    key={b}
                    className="w-full h-[2px] opacity-85"
                    style={{ backgroundColor: frameCssColor }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        <canvas ref={canvasRef} className="hidden" />

        {snapshotUrl && (
          <div className="absolute bottom-4 right-4 z-30 w-64 bg-slate-950/95 border border-slate-700 rounded-xl p-2.5 shadow-2xl flex flex-col gap-2">
            <img
              src={snapshotUrl}
              alt="Captured AR door preview"
              className="w-full h-32 object-cover rounded-lg border border-slate-800"
            />
            {attachedNotice && (
              <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>Attached to quotation photo!</span>
              </div>
            )}
            <div className="flex gap-2">
              <a
                href={snapshotUrl}
                download="PrecisionStruct_Door_In_My_Room.jpg"
                className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-center font-bold text-xs rounded-lg transition"
              >
                Save Photo
              </a>
              <button
                type="button"
                onClick={() => {
                  onSaveSnapshot(snapshotUrl);
                  setAttachedNotice(true);
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
              >
                Attach
              </button>
            </div>
          </div>
        )}
      </div>

      {/* AR Controls Bar */}
      <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex flex-col gap-3">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <label className="flex flex-col gap-1">
            <span className="flex justify-between text-slate-400 text-[11px]">
              <span>Horizontal</span>
              <span className="font-mono text-blue-400 tabular-nums">{posX}%</span>
            </span>
            <input
              type="range"
              min={20}
              max={80}
              value={posX}
              onChange={(e) => setPosX(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded accent-blue-500"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="flex justify-between text-slate-400 text-[11px]">
              <span>Vertical Position</span>
              <span className="font-mono text-blue-400 tabular-nums">{posY}%</span>
            </span>
            <input
              type="range"
              min={20}
              max={80}
              value={posY}
              onChange={(e) => setPosY(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded accent-blue-500"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="flex justify-between text-slate-400 text-[11px]">
              <span>Scale Door</span>
              <span className="font-mono text-blue-400 tabular-nums">{scale.toFixed(2)}x</span>
            </span>
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.05}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded accent-blue-500"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="flex justify-between text-slate-400 text-[11px]">
              <span>Wall Angle / Tilt</span>
              <span className="font-mono text-blue-400 tabular-nums">{tiltDeg}°</span>
            </span>
            <input
              type="range"
              min={-40}
              max={40}
              step={2}
              value={tiltDeg}
              onChange={(e) => setTiltDeg(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded accent-blue-500"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="flex justify-between text-slate-400 text-[11px]">
              <span>Outward Swing</span>
              <span className="font-mono text-blue-400 tabular-nums">{swingPct}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={swingPct}
              onChange={(e) => setSwingPct(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded accent-blue-500"
            />
          </label>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setPosX(50);
              setPosY(55);
              setScale(1);
              setTiltDeg(0);
              setSwingPct(0);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Alignment</span>
          </button>

          <button
            type="button"
            onClick={capturePhoto}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition"
          >
            <Camera className="w-4 h-4" />
            <span>Capture Room Photo</span>
          </button>
        </div>
      </div>
    </div>
  );
};
