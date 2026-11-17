import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AlertCircle, Glasses, MoveDown, MoveUp, X } from 'lucide-react';
import { buildDoorAssembly, updateDoorKinematics } from '../three/doorModel';
import type { AllowancesConfig, DoorConfig } from '../types/door';

interface VrInspectModalProps {
  config: DoorConfig;
  allowances: AllowancesConfig;
  onClose: () => void;
}

const EYE_HEIGHT_M = 1.6;
const START_DISTANCE_M = 3.2;

export const VrInspectModal: React.FC<VrInspectModalProps> = ({
  config,
  allowances,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const rigRef = useRef<THREE.Group | null>(null);
  const panelsRef = useRef<THREE.Group[]>([]);
  const openRef = useRef(config.openPercentage);
  const modeRef = useRef<'stereoscopic' | 'headset'>('stereoscopic');
  const gyroRef = useRef<{ on: boolean; alpha0: number | null }>({ on: false, alpha0: null });

  const [mode, setMode] = useState<'stereoscopic' | 'headset'>('stereoscopic');
  const [webXrSupported, setWebXrSupported] = useState(false);
  const [openPct, setOpenPct] = useState(config.openPercentage);
  const [gyroActive, setGyroActive] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    openRef.current = openPct;
    updateDoorKinematics(panelsRef.current, config, allowances, openPct);
  }, [openPct, config, allowances]);

  useEffect(() => {
    const xr = typeof navigator !== 'undefined' ? navigator.xr : undefined;
    xr?.isSessionSupported?.('immersive-vr')
      .then((ok) => setWebXrSupported(ok))
      .catch(() => setWebXrSupported(false));
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 500;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local-floor');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6b8293);
    scene.fog = new THREE.Fog(0x6b8293, 14, 40);

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // ignore fallback
    }

    scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa4b1, 0.9));
    const sun = new THREE.DirectionalLight(0xfff5e5, 1.6);
    sun.position.set(4, 8, 6);
    scene.add(sun);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: 0x5f6d78, roughness: 0.95 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const grid = new THREE.GridHelper(40, 40, 0x7a8996, 0x6c7a86);
    grid.position.y = 0.002;
    scene.add(grid);

    const doorW = config.widthMm * 0.001;
    const doorH = config.heightMm * 0.001;
    const wallH = Math.max(3.2, doorH + 0.8);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.9 });

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(8, wallH, 0.2), wallMat);
    leftWall.position.set(-doorW / 2 - 4, wallH / 2, -0.12);
    const rightWall = leftWall.clone();
    rightWall.position.x = doorW / 2 + 4;
    const lintelWall = new THREE.Mesh(new THREE.BoxGeometry(doorW, wallH - doorH, 0.2), wallMat);
    lintelWall.position.set(0, doorH + (wallH - doorH) / 2, -0.12);
    scene.add(leftWall, rightWall, lintelWall);

    const { assembly, panels } = buildDoorAssembly(config, allowances, false);
    scene.add(assembly);
    panelsRef.current = panels;
    updateDoorKinematics(panels, config, allowances, openRef.current);

    const rig = new THREE.Group();
    rig.position.set(0, 0, START_DISTANCE_M);
    const camera = new THREE.PerspectiveCamera(70, w / h, 0.05, 80);
    camera.position.set(0, EYE_HEIGHT_M, 0);
    camera.rotation.order = 'YXZ';
    rig.add(camera);
    scene.add(rig);
    rigRef.current = rig;

    renderer.xr.addEventListener('sessionstart', () => camera.position.set(0, 0, 0));
    renderer.xr.addEventListener('sessionend', () => camera.position.set(0, EYE_HEIGHT_M, 0));

    let yaw = 0;
    let pitch = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || gyroRef.current.on) return;
      yaw -= (e.clientX - lastX) * 0.005;
      pitch -= (e.clientY - lastY) * 0.005;
      pitch = Math.max(-1.2, Math.min(1.2, pitch));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const zAxis = new THREE.Vector3(0, 0, 1);
    const euler = new THREE.Euler();
    const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
    const q2 = new THREE.Quaternion();

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (!gyroRef.current.on || e.alpha == null || e.beta == null || e.gamma == null) return;
      if (gyroRef.current.alpha0 == null) gyroRef.current.alpha0 = e.alpha;
      const alpha = THREE.MathUtils.degToRad(e.alpha - gyroRef.current.alpha0);
      const beta = THREE.MathUtils.degToRad(e.beta);
      const gamma = THREE.MathUtils.degToRad(e.gamma);
      const orient = THREE.MathUtils.degToRad(
        (screen.orientation && screen.orientation.angle) || 0
      );
      euler.set(beta, alpha, -gamma, 'YXZ');
      camera.quaternion.setFromEuler(euler);
      camera.quaternion.multiply(q1);
      camera.quaternion.multiply(q2.setFromAxisAngle(zAxis, -orient));
    };
    window.addEventListener('deviceorientation', onOrientation);

    const stereo = new THREE.StereoCamera();
    stereo.aspect = 0.5;
    stereo.eyeSep = 0.064;
    const size = new THREE.Vector2();

    renderer.setAnimationLoop(() => {
      if (!renderer.xr.isPresenting && !gyroRef.current.on) {
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
      }
      if (renderer.xr.isPresenting || modeRef.current !== 'stereoscopic') {
        renderer.setScissorTest(false);
        renderer.render(scene, camera);
      } else {
        camera.updateMatrixWorld();
        stereo.update(camera);
        renderer.getSize(size);
        renderer.setScissorTest(true);
        renderer.setScissor(0, 0, size.width / 2, size.height);
        renderer.setViewport(0, 0, size.width / 2, size.height);
        renderer.render(scene, stereo.cameraL);
        renderer.setScissor(size.width / 2, 0, size.width / 2, size.height);
        renderer.setViewport(size.width / 2, 0, size.width / 2, size.height);
        renderer.render(scene, stereo.cameraR);
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, size.width, size.height);
      }
    });

    const handleResize = () => {
      if (!container || renderer.xr.isPresenting) return;
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      renderer.setSize(cw, ch);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
    };
  }, [config, allowances]);

  const walk = (deltaZ: number) => {
    if (!rigRef.current) return;
    rigRef.current.position.z = Math.max(0.7, Math.min(9, rigRef.current.position.z + deltaZ));
  };

  const toggleGyro = async () => {
    if (gyroActive) {
      gyroRef.current = { on: false, alpha0: null };
      setGyroActive(false);
      return;
    }
    try {
      const DevOrient = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DevOrient?.requestPermission === 'function') {
        const res = await DevOrient.requestPermission();
        if (res !== 'granted') {
          setStatusMessage('Motion sensor permission denied. Drag screen to look around.');
          return;
        }
      }
      gyroRef.current = { on: true, alpha0: null };
      setGyroActive(true);
      setStatusMessage('');
    } catch {
      setStatusMessage('Head tracking unavailable on this device. Drag to look around.');
    }
  };

  const enterWebXr = async () => {
    if (!rendererRef.current || !navigator.xr) return;
    try {
      const session = await navigator.xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'bounded-floor'],
      });
      await rendererRef.current.xr.setSession(session);
    } catch {
      setStatusMessage('Unable to launch WebXR session on this browser.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden text-white">
      <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <Glasses className="w-5 h-5 text-blue-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white truncate">
              VR Door Inspection (1:1 scale)
            </h2>
            <p className="text-[11px] text-slate-400 truncate tabular-nums">
              {config.widthMm} × {config.heightMm} mm · {config.folds} folds · eye height 1.6 m
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setMode('stereoscopic')}
              className={`px-2.5 py-1 rounded-md transition whitespace-nowrap ${
                mode === 'stereoscopic' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300'
              }`}
            >
              Phone VR Goggles
            </button>
            <button
              type="button"
              onClick={() => setMode('headset')}
              className={`px-2.5 py-1 rounded-md transition whitespace-nowrap ${
                mode === 'headset' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300'
              }`}
            >
              Headset / Normal
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close VR Mode"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 relative min-h-0">
        <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
        {mode === 'stereoscopic' && (
          <div className="absolute inset-y-0 left-1/2 w-px bg-black/70 pointer-events-none" />
        )}

        {statusMessage && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[90%] px-3 py-2 rounded-lg bg-slate-950/90 border border-slate-700 text-xs text-slate-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-blue-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[94%] max-w-2xl bg-slate-950/85 backdrop-blur border border-slate-700 rounded-xl p-3 flex flex-col gap-2.5">
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-400 uppercase font-semibold">Closed</span>
            <input
              type="range"
              min={0}
              max={100}
              value={openPct}
              aria-label="Door open percentage in VR"
              onChange={(e) => setOpenPct(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded accent-blue-500"
            />
            <span className="text-[11px] text-blue-400 font-mono tabular-nums font-bold w-12 text-right">
              {openPct}%
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => walk(-0.5)}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-200"
              >
                <MoveUp className="w-3.5 h-3.5" />
                <span>Step Closer</span>
              </button>
              <button
                type="button"
                onClick={() => walk(0.5)}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-200"
              >
                <MoveDown className="w-3.5 h-3.5" />
                <span>Step Back</span>
              </button>
              <button
                type="button"
                onClick={toggleGyro}
                className={`px-2.5 py-1.5 rounded-lg font-medium ${
                  gyroActive
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                {gyroActive ? 'Head Tracking On' : 'Enable Head Tracking'}
              </button>
            </div>

            {webXrSupported && (
              <button
                type="button"
                onClick={enterWebXr}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg"
              >
                Enter VR Headset
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-400">
            {mode === 'stereoscopic'
              ? 'Rotate phone to landscape and place in Cardboard goggles. Drag to look around without goggles.'
              : 'Drag to look around at 1:1 architectural scale. Tap Enter VR Headset on WebXR browsers.'}
          </p>
        </div>
      </div>
    </div>
  );
};
