import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { ModelType } from '../types/store';
import {
  buildHardwareModel,
  disposeBuiltHardware,
  type BuiltHardware,
} from '../three/proceduralModels';

interface Showcase3DProps {
  modelType: ModelType;
  labelTitle: string;
  specLine: string;
  initialColor?: string;
  compact?: boolean;
  onSelectModel?: (type: ModelType) => void;
}

const FINISH_SWATCHES = [
  { name: 'Space Gray', hex: '#64748B' },
  { name: 'Silver', hex: '#CBD5E1' },
  { name: 'Obsidian', hex: '#1E293B' },
  { name: 'Royal Indigo', hex: '#3730A3' },
];

const MODEL_OPTIONS: { type: ModelType; label: string }[] = [
  { type: 'laptop', label: 'Latitude' },
  { type: 'macbook', label: 'MacBook' },
  { type: 'thinkpad', label: 'ThinkPad' },
  { type: 'desktop', label: 'Workstation' },
  { type: 'accessory', label: 'Upgrade Kit' },
];

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function Showcase3D({
  modelType,
  labelTitle,
  specLine,
  initialColor = '#94A3B8',
  compact = false,
  onSelectModel,
}: Showcase3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [finishHex, setFinishHex] = useState(
    modelType === 'thinkpad' ? '#1E293B' : initialColor,
  );
  const [lidAngleDeg, setLidAngleDeg] = useState(106);
  const [dockOpen, setDockOpen] = useState(!compact);
  const [webglError, setWebglError] = useState(false);

  const sceneApiRef = useRef<{
    rebuild: (
      nextType: ModelType,
      nextColor: string,
      nextTitle: string,
      nextSpec: string,
    ) => void;
    setColor: (hex: string) => void;
    setLidAngle: (deg: number) => void;
    resetCamera: () => void;
  } | null>(null);

  // Mount Three.js renderer and scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 260);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f7);
    scene.fog = new THREE.Fog(0xeef2f7, 9, 20);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
    const defaultCamPos = new THREE.Vector3(4.35, 2.85, 6.95);
    const defaultTarget = new THREE.Vector3(0, 0.55, 0);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 10;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    // Balanced warm/cool studio 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf0f7ff, 0xcbd5e1, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.1);
    keyLight.position.set(4.5, 6.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc7d2fe, 1.05);
    rimLight.position.set(-4.5, 3.2, -3.5);
    scene.add(rimLight);

    // Subtle studio floor plane
    const floorGeo = new THREE.PlaneGeometry(32, 32);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xeef2f7,
      roughness: 0.88,
      metalness: 0.02,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    let currentBuilt: BuiltHardware = buildHardwareModel(
      modelType,
      finishHex,
      labelTitle,
      specLine,
      renderer.capabilities.getMaxAnisotropy(),
    );
    scene.add(currentBuilt.group);

    let targetLidRot = -((106 - 90) * Math.PI) / 180;
    let animatingCamera = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        let keepGoing = false;

        if (currentBuilt.lidPivot) {
          const diff = Math.abs(currentBuilt.lidPivot.rotation.x - targetLidRot);
          if (diff > 0.004) {
            currentBuilt.lidPivot.rotation.x = isSoftwareGl
              ? targetLidRot
              : THREE.MathUtils.lerp(
                  currentBuilt.lidPivot.rotation.x,
                  targetLidRot,
                  0.18,
                );
            keepGoing = !isSoftwareGl;
          }
        }

        if (animatingCamera) {
          camera.position.lerp(defaultCamPos, isSoftwareGl ? 1 : 0.14);
          controls.target.lerp(defaultTarget, isSoftwareGl ? 1 : 0.14);
          if (camera.position.distanceTo(defaultCamPos) < 0.03) {
            camera.position.copy(defaultCamPos);
            controls.target.copy(defaultTarget);
            animatingCamera = false;
          } else {
            keepGoing = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepGoing) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      animatingCamera = false;
    });

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored,
    );

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 240);
      const h = Math.max(Math.floor(entry.contentRect.height), 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    sceneApiRef.current = {
      rebuild: (nextType, nextColor, nextTitle, nextSpec) => {
        scene.remove(currentBuilt.group);
        disposeBuiltHardware(currentBuilt);
        currentBuilt = buildHardwareModel(
          nextType,
          nextColor,
          nextTitle,
          nextSpec,
          renderer.capabilities.getMaxAnisotropy(),
        );
        if (currentBuilt.lidPivot) {
          currentBuilt.lidPivot.rotation.x = targetLidRot;
        }
        scene.add(currentBuilt.group);
        requestRender();
      },
      setColor: (hex) => {
        const col = new THREE.Color(hex);
        currentBuilt.chassisMaterials.forEach((mat) => {
          mat.color.copy(col);
        });
        requestRender();
      },
      setLidAngle: (deg) => {
        // 90° upright, 130° reclined, 15° nearly closed
        targetLidRot = -((deg - 90) * Math.PI) / 180;
        requestRender();
      },
      resetCamera: () => {
        animatingCamera = true;
        requestRender();
      },
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        handleContextLost,
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored,
      );
      scene.remove(currentBuilt.group);
      disposeBuiltHardware(currentBuilt);
      floorGeo.dispose();
      floorMat.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, []);

  // Update model when prop changes without tearing down WebGL canvas
  useEffect(() => {
    const nextDefaultColor =
      modelType === 'thinkpad' ? '#1E293B' : finishHex;
    sceneApiRef.current?.rebuild(
      modelType,
      nextDefaultColor,
      labelTitle,
      specLine,
    );
  }, [modelType, labelTitle, specLine]);

  useEffect(() => {
    sceneApiRef.current?.setColor(finishHex);
  }, [finishHex]);

  useEffect(() => {
    sceneApiRef.current?.setLidAngle(lidAngleDeg);
  }, [lidAngleDeg]);

  const showLidControl =
    modelType === 'laptop' || modelType === 'macbook' || modelType === 'thinkpad';

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl bg-[#EEF2F7] border border-slate-200 ${
        compact ? 'h-[320px] sm:h-[380px]' : 'h-[340px] sm:h-[420px] lg:h-[450px]'
      }`}
      data-testid="three-showcase-viewport"
    >
      {/* Isolated WebGL mount container */}
      {!webglError ? (
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          aria-label={`Interactive 3D view of ${labelTitle}. Drag to rotate, scroll to zoom.`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-slate-600">
          <p className="font-semibold text-slate-900">Interactive 3D Preview</p>
          <p className="mt-1 text-sm">
            WebGL is unavailable on this browser; switch to the photo tab to inspect hardware details.
          </p>
        </div>
      )}

      {/* Subtle top-left caption (solid translucent surface, no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-white/92 px-3 py-1.5 text-xs text-slate-700 border border-slate-200/80 shadow-xs">
        <span className="font-semibold text-slate-900">360° 3D Studio</span>
        <span className="mx-1.5 text-slate-300" aria-hidden="true">
          ·
        </span>
        <span>Drag to rotate</span>
      </div>

      {/* Collapsible unified bottom control dock */}
      <div className="absolute bottom-3 left-1/2 z-10 w-[min(94%,680px)] -translate-x-1/2 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs hover:text-slate-900 whitespace-nowrap shrink-0"
          aria-expanded={dockOpen}
        >
          {dockOpen ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Hide 3D Controls
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Show 3D Controls
            </>
          )}
        </button>

        {dockOpen && (
          <div className="w-full rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
            {onSelectModel && (
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {MODEL_OPTIONS.map((opt) => (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => {
                      onSelectModel(opt.type);
                      if (opt.type === 'thinkpad') setFinishHex('#1E293B');
                      else if (opt.type === 'macbook') setFinishHex('#64748B');
                      else setFinishHex('#94A3B8');
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                      modelType === opt.type
                        ? 'bg-[#2874F0] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-3 ml-auto">
              <div className="flex items-center gap-1.5" role="group" aria-label="Chassis finish">
                {FINISH_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() => setFinishHex(sw.hex)}
                    title={sw.name}
                    aria-label={`Set finish to ${sw.name}`}
                    className={`h-5 w-5 rounded-full border-2 transition-transform ${
                      finishHex.toLowerCase() === sw.hex.toLowerCase()
                        ? 'border-[#2874F0] scale-110'
                        : 'border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>

              {showLidControl && (
                <label className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-600 whitespace-nowrap">
                  <span>Lid</span>
                  <input
                    type="range"
                    min={18}
                    max={135}
                    value={lidAngleDeg}
                    onChange={(e) => setLidAngleDeg(Number(e.target.value))}
                    className="h-1.5 w-16 accent-[#2874F0] cursor-pointer"
                    aria-label="Adjust laptop lid angle"
                  />
                </label>
              )}

              <button
                type="button"
                onClick={() => sceneApiRef.current?.resetCamera()}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                aria-label="Reset 3D camera"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
