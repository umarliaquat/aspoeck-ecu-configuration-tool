import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCw, Move3d } from 'lucide-react';
import { ThemeMode } from '../types/ecu';

interface Ecu3DViewerProps {
  connected: boolean;
  theme: ThemeMode;
}

type CamPreset = 'iso' | 'front' | 'side' | 'rear';

const CAM_PRESETS: Record<CamPreset, [number, number, number]> = {
  iso: [4.2, 2.3, 5.2],
  front: [0, 0.25, 6.6],
  side: [6.4, 0.8, 1.4],
  rear: [-3.8, 1.9, -5.2]
};

function createFaceplateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Matte charcoal polymer base
  ctx.fillStyle = '#25282e';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle recessed border frame
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 476);

  // Left & Right embossed port letters (A C E G / B D F H)
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.font = 'bold 26px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  const leftLabels = ['A', 'C', 'E', 'G'];
  const rightLabels = ['B', 'D', 'F', 'H'];
  const ys = [110, 205, 300, 395];
  ys.forEach((y, i) => {
    ctx.fillText(leftLabels[i], 38, y);
    ctx.fillText(rightLabels[i], 474, y);
  });

  // Front connector callout letters (I, J, K)
  ctx.fillText('I', 180, 128);
  ctx.fillText('K', 284, 398);

  // Subtle embossed Aspöck Systems logo on lower-left quadrant (just like real ECU!)
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.font = 'bold 28px "IBM Plex Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ASPÖCK', 102, 366);
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillText('S  Y  S  T  E  M  S', 104, 384);

  // Subtle road-beam emblem lines
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(104, 412);
  ctx.lineTo(156, 394);
  ctx.lineTo(208, 412);
  ctx.moveTo(104, 426);
  ctx.lineTo(156, 398);
  ctx.lineTo(208, 426);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export const Ecu3DViewer: React.FC<Ecu3DViewerProps> = ({ connected, theme }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [autoSpin, setAutoSpin] = useState(true);
  const [activePreset, setActivePreset] = useState<CamPreset>('iso');

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetPosRef = useRef<THREE.Vector3 | null>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const autoSpinRef = useRef(autoSpin);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoSpin;
    }
  }, [autoSpin]);

  useEffect(() => {
    if (ledMatRef.current) {
      const col = connected ? 0x22c55e : 0xef4444;
      ledMatRef.current.color.setHex(col);
      ledMatRef.current.emissive.setHex(col);
    }
  }, [connected]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 540;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(...CAM_PRESETS.iso);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 3.8;
    controls.maxDistance = 10.5;
    controls.autoRotate = autoSpinRef.current;
    controls.autoRotateSpeed = 1.1;
    controlsRef.current = controls;

    // Stop camera glide when user grabs
    const onControlStart = () => {
      targetPosRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // Studio 3-point lighting so black polymer bevels & connectors look tactile and crisp
    const hemi = new THREE.HemisphereLight(0xffffff, 0x7a8599, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xeef4ff, 1.1);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const warmFill = new THREE.DirectionalLight(0xfff4d6, 0.55);
    warmFill.position.set(3, -3, 4);
    scene.add(warmFill);

    // Subtle Contact Shadow Disc underneath ECU
    const shadowGeo = new THREE.PlaneGeometry(7.5, 7.5);
    const shadowMat = new THREE.ShadowMaterial({ opacity: theme === 'dark' ? 0.35 : 0.14 });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.15;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // ---- BUILD AUTHENTIC ASPÖCK MULTI-CONNECTOR ECU ----
    const ecuGroup = new THREE.Group();
    scene.add(ecuGroup);

    const polymerMat = new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.48,
      metalness: 0.14
    });
    const darkCavityMat = new THREE.MeshStandardMaterial({
      color: 0x111317,
      roughness: 0.65,
      metalness: 0.1
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc5a255,
      roughness: 0.32,
      metalness: 0.85
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x9aa3b2,
      roughness: 0.28,
      metalness: 0.88
    });

    // Main outer chassis body
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.95, 0.92), polymerMat);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    ecuGroup.add(mainBody);

    // Beveled raised front cover lid with authentic faceplate texture
    const faceTex = createFaceplateTexture();
    const faceMaterials = [
      polymerMat,
      polymerMat,
      polymerMat,
      polymerMat,
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.5, metalness: 0.1 }),
      polymerMat
    ];
    const frontLid = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.66, 0.14), faceMaterials);
    frontLid.position.z = 0.49;
    frontLid.castShadow = true;
    ecuGroup.add(frontLid);

    // Rear heatsink ribs (back of the ECU so spinning 360° rewards exploration!)
    for (let i = -5; i <= 5; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.08, 0.14), polymerMat);
      fin.position.set(0, i * 0.22, -0.5);
      fin.castShadow = true;
      ecuGroup.add(fin);
    }

    // Side structural ribs along left & right flanges
    for (let i = -6; i <= 6; i++) {
      const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.62), polymerMat);
      ribL.position.set(-1.42, i * 0.19, 0.02);
      ecuGroup.add(ribL);
      const ribR = ribL.clone();
      ribR.position.x = 1.42;
      ecuGroup.add(ribR);
    }

    // 4 Corner Mounting Bosses + Brass Compression Bushings
    const cornerOffsets: [number, number][] = [
      [-1.34, 1.44],
      [1.34, 1.44],
      [-1.34, -1.44],
      [1.34, -1.44]
    ];
    cornerOffsets.forEach(([cx, cy]) => {
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.94, 24), polymerMat);
      boss.rotation.x = Math.PI / 2;
      boss.position.set(cx, cy, 0);
      boss.castShadow = true;
      ecuGroup.add(boss);

      const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.98, 20), brassMat);
      bushing.rotation.x = Math.PI / 2;
      bushing.position.set(cx, cy, 0);
      ecuGroup.add(bushing);

      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.01, 16), darkCavityMat);
      bore.rotation.x = Math.PI / 2;
      bore.position.set(cx, cy, 0);
      ecuGroup.add(bore);
    });

    // Helper: Side Circular Bayonet Connector (4 on left: A,C,E,G & 4 on right: B,D,F,H)
    const addSideConnector = (side: -1 | 1, y: number) => {
      const g = new THREE.Group();
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.62, 24), polymerMat);
      barrel.rotation.z = Math.PI / 2;
      barrel.castShadow = true;
      g.add(barrel);

      // Bayonet locking collar ring
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.12, 24), polymerMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = side * 0.18;
      g.add(collar);

      // Recessed inner socket cavity
      const cavity = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.12, 20), darkCavityMat);
      cavity.rotation.z = Math.PI / 2;
      cavity.position.x = side * 0.27;
      g.add(cavity);

      // 4 internal metallic pins
      const pinOffsets: [number, number][] = [
        [-0.07, -0.07],
        [0.07, -0.07],
        [-0.07, 0.07],
        [0.07, 0.07]
      ];
      pinOffsets.forEach(([py, pz]) => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), steelMat);
        pin.rotation.z = Math.PI / 2;
        pin.position.set(side * 0.24, py, pz);
        g.add(pin);
      });

      g.position.set(side * 1.68, y, -0.02);
      ecuGroup.add(g);
    };

    const sideYs = [0.92, 0.31, -0.31, -0.92];
    sideYs.forEach((y) => {
      addSideConnector(-1, y);
      addSideConnector(1, y);
    });

    // Helper: Front Rectangular Shrouded TE/Deutsch Connector (3 on front face!)
    const addFrontConnector = (x: number, y: number, w: number, h: number, pinsX: number) => {
      const g = new THREE.Group();
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.56), polymerMat);
      shroud.castShadow = true;
      g.add(shroud);

      // Top retention latch clip
      const clip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.09, 0.42), polymerMat);
      clip.position.set(0, h / 2 + 0.04, 0.02);
      g.add(clip);

      // Dark inner socket pocket
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, h - 0.12, 0.12), darkCavityMat);
      pocket.position.z = 0.24;
      g.add(pocket);

      // Metallic pin matrix inside front socket
      for (let ix = 0; ix < pinsX; ix++) {
        for (let iy = 0; iy < 2; iy++) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.18), brassMat);
          const px = ((ix / Math.max(1, pinsX - 1)) - 0.5) * (w - 0.28);
          const py = (iy - 0.5) * (h - 0.28);
          pin.position.set(px, py, 0.22);
          g.add(pin);
        }
      }

      g.position.set(x, y, 0.8);
      ecuGroup.add(g);
    };

    // Match the exact 3 front connectors on the Aspöck ECU photo!
    addFrontConnector(0.32, 0.72, 0.86, 0.52, 4); // Top-right main bus connector
    addFrontConnector(-0.34, -0.02, 0.62, 0.56, 3); // Center-left radar connector
    addFrontConnector(0.62, -0.82, 0.62, 0.52, 3); // Bottom-right Port K EBS connector

    // Live Hardware Status LED near Port B
    const ledMat = new THREE.MeshStandardMaterial({
      color: connected ? 0x22c55e : 0xef4444,
      emissive: connected ? 0x22c55e : 0xef4444,
      emissiveIntensity: 1.4,
      roughness: 0.2
    });
    ledMatRef.current = ledMat;
    const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), ledMat);
    ledMesh.position.set(1.04, 1.08, 0.57);
    ecuGroup.add(ledMesh);

    // Subtle Aspöck Yellow Accent Stripe along bottom front bezel
    const accentStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.045, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xfbb900, roughness: 0.35 })
    );
    accentStripe.position.set(-0.62, -1.16, 0.57);
    ecuGroup.add(accentStripe);

    // Initial slight heroic tilt
    ecuGroup.rotation.y = -0.25;

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation loop
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);

      if (targetPosRef.current) {
        camera.position.lerp(targetPosRef.current, 0.09);
        if (camera.position.distanceTo(targetPosRef.current) < 0.04) {
          targetPosRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      faceTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme]); // eslint-disable-line react-hooks/exhaustive-deps

  const jumpToPreset = (preset: CamPreset) => {
    setActivePreset(preset);
    setAutoSpin(false);
    targetPosRef.current = new THREE.Vector3(...CAM_PRESETS[preset]);
  };

  return (
    <div className="relative h-full w-full select-none">
      {/* Interactive 3D WebGL Canvas */}
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top-Right Subtle Interaction Hint */}
      <div
        className="pointer-events-none absolute right-5 top-5 flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 font-mono-tech text-[10.5px]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border)',
          color: 'var(--ink-secondary)'
        }}
      >
        <Move3d className="h-3.5 w-3.5 text-[var(--signal-amber)]" />
        <span>DRAG TO ROTATE 360° · SCROLL TO ZOOM</span>
      </div>

      {/* Bottom Camera Angle Preset Bar */}
      <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-1 rounded-[3px] border p-1 shadow-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border)'
          }}
        >
          {(['iso', 'front', 'side', 'rear'] as CamPreset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => jumpToPreset(p)}
              className="rounded-[2px] px-2.5 py-1 font-mono-tech text-[10.5px] font-semibold uppercase transition-colors"
              style={{
                backgroundColor:
                  activePreset === p && !autoSpin ? 'var(--brand-yellow)' : 'transparent',
                color:
                  activePreset === p && !autoSpin ? '#111419' : 'var(--ink-secondary)'
              }}
            >
              {p === 'iso' ? '3/4 ISO' : p}
            </button>
          ))}

          <span className="mx-0.5 h-4 w-[1px]" style={{ backgroundColor: 'var(--border)' }} />

          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            className="inline-flex items-center gap-1 rounded-[2px] px-2.5 py-1 font-mono-tech text-[10.5px] font-semibold uppercase transition-colors"
            style={{
              backgroundColor: autoSpin ? '#111419' : 'transparent',
              color: autoSpin ? '#FBB900' : 'var(--ink-secondary)'
            }}
          >
            <RotateCw className={`h-3 w-3 ${autoSpin ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
            <span>Spin</span>
          </button>
        </div>

        <div
          className="hidden sm:flex items-center gap-2 rounded-[3px] border px-3 py-1.5 font-mono-tech text-[10.5px]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border)',
            color: 'var(--ink-secondary)'
          }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-yellow)]" />
          <span>ASPÖCK RADC · 3D INTERACTIVE HARDWARE</span>
        </div>
      </div>
    </div>
  );
};
