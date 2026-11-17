import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Camera, ChevronDown, ChevronUp, Pause, Play, Sliders } from 'lucide-react';
import { buildDoorAssembly, updateDoorKinematics } from '../three/doorModel';
import type { AllowancesConfig, DoorConfig, PricingConfig } from '../types/door';

interface ThreeDoorViewerProps {
  config: DoorConfig;
  allowances: AllowancesConfig;
  pricing: PricingConfig;
  onOpenPercentageChange: (val: number) => void;
  onCaptureSnapshot?: (dataUrl: string) => void;
}

type CameraPreset = 'perspective' | 'front' | 'side' | 'close_lock' | 'outside_handles';

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const param = dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

export const ThreeDoorViewer: React.FC<ThreeDoorViewerProps> = ({
  config,
  allowances,
  onOpenPercentageChange,
  onCaptureSnapshot,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const assemblyRef = useRef<THREE.Group | null>(null);
  const panelsRef = useRef<THREE.Group[]>([]);
  const rafRef = useRef<number | null>(null);
  const dirtyRef = useRef(true);
  const isAnimatingRef = useRef(false);
  const currentOpenRef = useRef(config.openPercentage);
  const lastUiSyncRef = useRef(0);
  const updateKinematicsRef = useRef<(pct: number) => void>(() => {});
  const onPctChangeRef = useRef(onOpenPercentageChange);
  onPctChangeRef.current = onOpenPercentageChange;

  const [autoSwing, setAutoSwing] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('perspective');
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const rebuildDoor = useCallback(() => {
    if (!sceneRef.current) return;
    if (assemblyRef.current) {
      sceneRef.current.remove(assemblyRef.current);
      assemblyRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      assemblyRef.current = null;
    }
    const { assembly, panels } = buildDoorAssembly(config, allowances, true);
    assemblyRef.current = assembly;
    panelsRef.current = panels;
    sceneRef.current.add(assembly);
    dirtyRef.current = true;
  }, [config, allowances]);

  const applySwing = useCallback(
    (pct: number) => {
      updateDoorKinematics(panelsRef.current, config, allowances, pct);
      dirtyRef.current = true;
    },
    [config, allowances]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftware = detectSoftwareWebGL();
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 550;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6b8293);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    camera.position.set(0, 1.4, 3.4);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftware,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftware;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
      dirtyRef.current = true;
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Fallback lighting handles rendering gracefully
    }

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));

    const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.85);
    hemi.position.set(0, 10, 0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.4);
    keyLight.position.set(3, 5, 4);
    keyLight.castShadow = !isSoftware;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.6);
    rimLight.position.set(-3, 3, -2);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 + 0.02;
    controls.minDistance = 1;
    controls.maxDistance = 10;
    controls.target.set(0, 1.1, 0);
    controlsRef.current = controls;

    rebuildDoor();

    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      if (controls.update() || dirtyRef.current) {
        dirtyRef.current = false;
        renderer.render(scene, camera);
      }
    };
    const markDirty = () => {
      dirtyRef.current = true;
    };
    controls.addEventListener('change', markDirty);
    rafRef.current = requestAnimationFrame(animate);

    const resize = (w: number, h: number) => {
      dirtyRef.current = true;
      if (w <= 0 || h <= 0 || !cameraRef.current || !rendererRef.current) return;
      const aspect = w / h;
      cameraRef.current.aspect = aspect;
      if (aspect < 1) {
        cameraRef.current.position.set(0, 1.25, Math.max(3.8, 3.2 / aspect));
        controls.target.set(0, 1.05, 0);
      }
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    resize(width, height);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: cw, height: ch } = entry.contentRect;
        resize(cw, ch);
      }
    });
    ro.observe(container);

    const handleWinResize = () => {
      if (container) resize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleWinResize);

    return () => {
      window.removeEventListener('resize', handleWinResize);
      ro.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      controls.removeEventListener('change', markDirty);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [rebuildDoor]);

  useEffect(() => {
    rebuildDoor();
  }, [rebuildDoor]);

  updateKinematicsRef.current = applySwing;
  if (!isAnimatingRef.current) {
    currentOpenRef.current = config.openPercentage;
  }

  useEffect(() => {
    if (!isAnimatingRef.current) {
      applySwing(config.openPercentage);
    }
  }, [config.openPercentage, applySwing]);

  useEffect(() => {
    if (!autoSwing) return;
    const sweepMs = 8000;
    isAnimatingRef.current = true;
    const offsetMs = 900 + (currentOpenRef.current / 100) * sweepMs;
    const startTime = performance.now() - offsetMs;
    let frame = 0;

    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const cycle = (now - startTime) % 18300;
      let pct = 0;
      if (cycle < 900) pct = 0;
      else if (cycle < 8900) pct = ((cycle - 900) / sweepMs) * 100;
      else if (cycle < 10300) pct = 100;
      else pct = 100 - ((cycle - 900 - sweepMs - 1400) / sweepMs) * 100;

      currentOpenRef.current = pct;
      updateKinematicsRef.current(pct);
      if (now - lastUiSyncRef.current > 160) {
        lastUiSyncRef.current = now;
        onPctChangeRef.current(Math.round(pct));
      }
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      isAnimatingRef.current = false;
    };
  }, [autoSwing]);

  const setPresetView = (preset: CameraPreset) => {
    dirtyRef.current = true;
    if (!cameraRef.current || !controlsRef.current) return;
    setCameraPreset(preset);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const midY = (config.heightMm * 0.001) / 2;

    switch (preset) {
      case 'perspective':
        cam.position.set(1.8, midY * 1.1, 3.2);
        ctrl.target.set(0, midY, 0);
        break;
      case 'front':
        cam.position.set(0, midY, 3.4);
        ctrl.target.set(0, midY, 0);
        break;
      case 'side':
        cam.position.set(2.8, midY, 0.4);
        ctrl.target.set(0, midY, 0);
        break;
      case 'close_lock':
        cam.position.set(0.22, midY + 0.04, -0.95);
        ctrl.target.set(0, midY + 0.02, 0);
        break;
      case 'outside_handles':
        cam.position.set(0.24, midY + 0.09, 0.9);
        ctrl.target.set(0, midY + 0.08, 0);
        break;
    }
    ctrl.update();
  };

  const handleCapture = () => {
    if (!rendererRef.current) return;
    const url = rendererRef.current.domElement.toDataURL('image/png');
    onCaptureSnapshot?.(url);
  };

  return (
    <div className="relative w-full h-full min-h-[500px] bg-slate-800 rounded-xl overflow-hidden border border-slate-200 shadow-sm flex flex-col select-none">
      {contextLost ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-slate-100 text-slate-700">
          <p className="text-sm font-semibold text-slate-900">
            3D WebGL context is unavailable on this display.
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Switch to 2D CAD Elevation Drawing to inspect exact parametric dimensions.
          </p>
        </div>
      ) : (
        <div ref={containerRef} className="w-full h-full flex-1 cursor-grab active:cursor-grabbing" />
      )}

      {/* Top Left HUD Info */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="px-3 py-1.5 rounded-lg bg-slate-900/75 backdrop-blur-md text-white text-xs font-medium border border-white/15">
          Outward Opening 3D Engine ·{' '}
          <span className="font-mono tabular-nums">
            {config.widthMm} × {config.heightMm} mm ({config.folds} Folds)
          </span>
        </div>
      </div>

      {/* Top Right Camera Presets */}
      <div className="absolute top-3 right-3 z-10 max-w-[calc(100%-1.5rem)] overflow-x-auto flex items-center gap-1 bg-slate-900/75 backdrop-blur-md p-1 rounded-lg border border-white/15">
        {(
          [
            { id: 'perspective', label: 'Perspective', title: 'Isometric 3D Perspective' },
            { id: 'front', label: 'Front', title: 'Direct Front View' },
            { id: 'side', label: 'Side', title: 'Side Profile View' },
            { id: 'close_lock', label: 'Lock (In)', title: 'Close-up Inside Handrop / Lock & Adj. Handle' },
            { id: 'outside_handles', label: 'Handles (Out)', title: 'Close-up Outside 6" Pull Handles on Both Folds' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPresetView(item.id)}
            title={item.title}
            className={`px-2.5 py-1 text-xs rounded-md font-medium transition whitespace-nowrap shrink-0 ${
              cameraPreset === item.id
                ? 'bg-blue-600 text-white font-semibold shadow-sm'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={handleCapture}
          title="Capture 3D Snapshot for Quotation"
          aria-label="Capture 3D Snapshot"
          className="p-1.5 text-slate-200 hover:text-white hover:bg-white/10 rounded-md transition ml-0.5 shrink-0"
        >
          <Camera className="w-4 h-4" />
        </button>
      </div>

      {/* Left Outward Direction Indicator */}
      <div className="absolute left-3 bottom-24 z-10 pointer-events-none hidden md:flex items-center px-3 py-1 rounded-lg bg-slate-900/70 backdrop-blur-sm border border-white/15 text-white text-xs font-medium">
        Outward Exterior Swing
      </div>

      {/* Bottom Kinematic Controls */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-xl">
        <div className="flex justify-center -mb-1.5">
          <button
            type="button"
            onClick={() => setControlsCollapsed(!controlsCollapsed)}
            className="px-3 py-1 bg-slate-900/85 text-slate-200 hover:text-white text-[11px] rounded-t-lg border-t border-x border-white/15 flex items-center gap-1 transition whitespace-nowrap"
          >
            {controlsCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-blue-400" />
                <span>Show Kinematic Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-blue-400" />
                <span>Hide Controls</span>
              </>
            )}
          </button>
        </div>

        {!controlsCollapsed && (
          <div className="bg-slate-900/85 backdrop-blur-md border border-white/15 rounded-xl p-3.5 shadow-xl flex flex-col gap-2.5 text-white">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium">
                <Sliders className="w-4 h-4 text-blue-400" />
                <span>Outward Folding Swing Simulation</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono tabular-nums text-blue-300 font-semibold">
                  {config.openPercentage}% Open
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (autoSwing) {
                      onOpenPercentageChange(Math.round(currentOpenRef.current));
                    }
                    setAutoSwing(!autoSwing);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                    autoSwing
                      ? 'bg-rose-600/80 text-white hover:bg-rose-600'
                      : 'bg-emerald-600 text-white hover:bg-emerald-500'
                  }`}
                >
                  {autoSwing ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Auto Swing</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={config.openPercentage}
              aria-label="Door outward opening percentage"
              onChange={(e) => {
                if (autoSwing) setAutoSwing(false);
                onOpenPercentageChange(Number(e.target.value));
              }}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>
        )}
      </div>
    </div>
  );
};
