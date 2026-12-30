import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Move3d, RotateCcw } from 'lucide-react';
import { EcuParameters, ThemeMode } from '../types/ecu';

export type TrailerCameraPreset = 'quarter' | 'rear' | 'side' | 'top' | 'under';

export interface Trailer3DViewerProps {
  params: EcuParameters;
  theme: ThemeMode;
  defaultCamera?: TrailerCameraPreset;
  showRampZones?: boolean;
  showCrosstraffic?: boolean;
  showDock?: boolean;
  dockDistanceCm?: number; // distance behind rear bumper in cm
  forkliftVisible?: boolean;
  forkliftLatCm?: number; // lateral X in cm (-380..+380)
  forkliftDistCm?: number; // distance behind bumper in cm
  forkliftLocked?: boolean;
  brakingActive?: boolean;
  ebsArmed?: boolean;
  sensorFault?: boolean;
  activeZone?: 'CLEAR' | 'GREEN' | 'YELLOW' | 'RED' | 'CROSSTRAFFIC' | 'FAULT' | null;
}

const CAMERA_PRESETS: Record<
  TrailerCameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  quarter: { pos: [4.6, 2.7, 5.4], target: [0, 1.4, 0.2], label: '3/4 ISO' },
  rear: { pos: [0, 1.85, 6.2], target: [0, 1.55, 0], label: 'Rear' },
  side: { pos: [5.4, 1.45, 0.3], target: [0, 1.25, -0.4], label: 'Side' },
  top: { pos: [0, 9.6, 2.55], target: [0, 0.2, 1.6], label: 'Top' },
  under: { pos: [1.55, 0.95, 2.35], target: [0, 0.85, -0.25], label: 'Sensor' }
};

function createSideBrandingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#2d3139';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle vertical panel seam lines
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  for (let x = 128; x < 1024; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Authentic Aspöck Systems stencil on trailer sidewall
  ctx.fillStyle = 'rgba(236, 240, 246, 0.38)';
  ctx.font = 'bold 88px "IBM Plex Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASPÖCK', 520, 170);

  ctx.font = '600 34px "IBM Plex Mono", monospace';
  ctx.fillText('S   Y   S   T   E   M   S', 520, 224);

  // Subtle Aspöck amber horizontal pinstripe along lower cargo wall
  ctx.fillStyle = 'rgba(251, 185, 0, 0.65)';
  ctx.fillRect(0, 466, 1024, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHazardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#FBB900';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#14171D';
  for (let i = -128; i < 640; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i - 32, 128);
    ctx.lineTo(i - 64, 128);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createPlateTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F3F5F8';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, 28, 64);
  ctx.fillStyle = '#111419';
  ctx.font = 'bold 34px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ASPÖCK', 142, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Trailer3DViewer: React.FC<Trailer3DViewerProps> = ({
  params,
  theme,
  defaultCamera = 'quarter',
  showRampZones = false,
  showCrosstraffic = false,
  showDock = false,
  dockDistanceCm = 320,
  forkliftVisible = false,
  forkliftLatCm = 140,
  forkliftDistCm = 210,
  forkliftLocked = false,
  brakingActive = false,
  ebsArmed = true,
  sensorFault = false,
  activeZone = null
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [preset, setPreset] = useState<TrailerCameraPreset>(defaultCamera);

  // Refs to live Three.js objects updated reactively without rebuilding WebGL scene
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const camGoalPos = useRef<THREE.Vector3 | null>(null);
  const camGoalTarget = useRef<THREE.Vector3 | null>(null);

  const refs = useRef<{
    trailerScalable?: THREE.Group;
    sensorGroup?: THREE.Group;
    sensorBoxMat?: THREE.MeshStandardMaterial;
    radarCone?: THREE.Mesh;
    greenZone?: THREE.Mesh;
    yellowZone?: THREE.Mesh;
    redZone?: THREE.Mesh;
    blueZone?: THREE.Mesh;
    dockGroup?: THREE.Group;
    forkliftGroup?: THREE.Group;
    forkliftLockBox?: THREE.LineSegments;
    brakeLampMat?: THREE.MeshStandardMaterial;
    caliperMat?: THREE.MeshStandardMaterial;
    gridMajor?: THREE.GridHelper;
  }>({});

  // Initialize Three.js WebGL scene once per theme
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 480;

    const initial = CAMERA_PRESETS[defaultCamera];
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 120);
    camera.position.set(...initial.pos);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(...initial.target);
    controls.minDistance = 2.0;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI / 2 - 0.03; // prevent going under the floor
    controlsRef.current = controls;

    const onStart = () => {
      camGoalPos.current = null;
      camGoalTarget.current = null;
    };
    controls.addEventListener('start', onStart);

    // Calibrated Architectural Studio Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, theme === 'dark' ? 0x262d3a : 0xaab4c4, 1.05);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.65);
    key.position.set(7, 11, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 30;
    const d = 8;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0006;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xdbeafe, 0.9);
    rim.position.set(-7, 5, -6);
    scene.add(rim);

    // Floor Grid + Shadow Receiver
    const gridColor1 = theme === 'dark' ? 0x2c3442 : 0xcbd2dd;
    const gridColor2 = theme === 'dark' ? 0x1d222c : 0xe3e7ee;
    const grid = new THREE.GridHelper(18, 36, gridColor1, gridColor2);
    grid.position.set(0, 0.001, 1.2);
    scene.add(grid);
    refs.current.gridMajor = grid;

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 22),
      new THREE.ShadowMaterial({ opacity: theme === 'dark' ? 0.38 : 0.14 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // ---- MATERIALS ----
    const sideTex = createSideBrandingTexture();
    const plateTex = createPlateTexture();
    const hazardTex = createHazardTexture();

    const bodySideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.56, metalness: 0.1 });
    const bodyDarkMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.55, metalness: 0.14 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x353b45, roughness: 0.5, metalness: 0.16 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x181b21, roughness: 0.62, metalness: 0.25 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xa8b1be, roughness: 0.3, metalness: 0.85 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x191c22, roughness: 0.88, metalness: 0.05 });
    const brakeLampMat = new THREE.MeshStandardMaterial({
      color: 0xcc2226,
      emissive: 0xcc2226,
      emissiveIntensity: 0.35,
      roughness: 0.25
    });
    const caliperMat = new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      emissive: 0xef4444,
      emissiveIntensity: 0,
      roughness: 0.4,
      metalness: 0.65
    });
    refs.current.brakeLampMat = brakeLampMat;
    refs.current.caliperMat = caliperMat;

    // ---- TRAILER GROUP (Rear bumper datum sits at Z = 0, trailer extends into -Z) ----
    const trailerRoot = new THREE.Group();
    scene.add(trailerRoot);

    // Width-scalable inner group (base reference width = 2.40m -> scaled X by trailerWidthCm / 240)
    const scalable = new THREE.Group();
    trailerRoot.add(scalable);
    refs.current.trailerScalable = scalable;

    const cargoLen = 4.6;
    const cargoH = 2.55;
    const cargoW = 2.4;
    const floorY = 1.12;

    // Cargo Box Body
    const boxMats = [
      bodySideMat, // +X right wall
      bodySideMat, // -X left wall
      bodyDarkMat, // +Y roof
      frameMat, // -Y underside
      bodyDarkMat, // +Z rear face
      bodyDarkMat // -Z front
    ];
    const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(cargoW, cargoH, cargoLen), boxMats);
    cargoBox.position.set(0, floorY + cargoH / 2, -cargoLen / 2 - 0.06);
    cargoBox.castShadow = true;
    cargoBox.receiveShadow = true;
    scalable.add(cargoBox);

    // Twin Rear Cargo Doors (+Z rear face)
    const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(cargoW / 2 - 0.08, cargoH - 0.14, 0.04), doorMat);
    leftDoor.position.set(-cargoW / 4, floorY + cargoH / 2, -0.05);
    scalable.add(leftDoor);

    const rightDoor = leftDoor.clone();
    rightDoor.position.x = cargoW / 4;
    scalable.add(rightDoor);

    // 4 Vertical Stainless Locking Rods on Rear Doors
    [-0.24, -0.58, 0.24, 0.58].forEach((rx) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, cargoH - 0.22, 10), steelMat);
      rod.position.set(rx, floorY + cargoH / 2, -0.015);
      scalable.add(rod);
    });

    // Top Corner Red Clearance Marker Lamps
    [-cargoW / 2 + 0.14, cargoW / 2 - 0.14].forEach((mx) => {
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.045, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7 })
      );
      marker.position.set(mx, floorY + cargoH - 0.06, -0.03);
      scalable.add(marker);
    });

    // Rear Rubber Dock Buffers (protruding to Z = 0.00 datum!)
    [-cargoW / 2 + 0.14, cargoW / 2 - 0.14].forEach((bx) => {
      const buf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.12), rubberMat);
      buf.position.set(bx, floorY + 0.04, -0.02);
      buf.castShadow = true;
      scalable.add(buf);
    });

    // Longitudinal Steel Chassis Rails
    [-0.65, 0.65].forEach((cx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, cargoLen - 0.3), frameMat);
      rail.position.set(cx, floorY - 0.12, -cargoLen / 2 - 0.12);
      rail.castShadow = true;
      scalable.add(rail);
    });

    // Rear Underrun Bumper Bar + Aspöck LED Taillights + License Plate
    const bumperBar = new THREE.Mesh(new THREE.BoxGeometry(cargoW - 0.08, 0.18, 0.12), frameMat);
    bumperBar.position.set(0, 0.56, -0.14);
    bumperBar.castShadow = true;
    scalable.add(bumperBar);

    // Bumper Vertical Supports
    [-0.65, 0.65].forEach((sx) => {
      const sup = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.12), frameMat);
      sup.position.set(sx, 0.8, -0.18);
      scalable.add(sup);
    });

    // Left & Right Aspöck LED Taillights
    [-cargoW / 2 + 0.34, cargoW / 2 - 0.34].forEach((lx) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.04), brakeLampMat);
      lamp.position.set(lx, 0.56, -0.07);
      scalable.add(lamp);
    });

    // Center Aspöck Rear Plate
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.12, 0.02),
      new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4 })
    );
    plate.position.set(0, 0.56, -0.072);
    scalable.add(plate);

    // Sensor Mounting Cross-Beam Rail
    const sensorRail = new THREE.Mesh(new THREE.BoxGeometry(cargoW - 0.24, 0.05, 0.06), steelMat);
    sensorRail.position.set(0, 0.88, -0.2);
    scalable.add(sensorRail);

    // Tandem Rear Axles + Dual Tires + Alloy Rims + Brake Calipers
    const axleZs = [-1.65, -2.95];
    axleZs.forEach((az) => {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, cargoW - 0.3, 14), frameMat);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, 0.52, az);
      scalable.add(axle);

      // Left & Right wheel pairs
      [-cargoW / 2 + 0.26, cargoW / 2 - 0.26].forEach((wx) => {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 28), rubberMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, 0.52, az);
        tire.castShadow = true;
        scalable.add(tire);

        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.38, 20), steelMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wx, 0.52, az);
        scalable.add(rim);

        // EBS Brake Caliper Drum (glows red when EBS braking activates!)
        const caliper = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 16), caliperMat);
        caliper.rotation.z = Math.PI / 2;
        caliper.position.set(wx * 0.72, 0.52, az);
        scalable.add(caliper);
      });
    });

    // ---- LIVE MOVING 3D YELLOW RADAR SENSOR MODULE ----
    const sensorGroup = new THREE.Group();
    trailerRoot.add(sensorGroup);
    refs.current.sensorGroup = sensorGroup;

    const sensorBoxMat = new THREE.MeshStandardMaterial({
      color: 0xfbb900,
      emissive: 0xfbb900,
      emissiveIntensity: 0.18,
      roughness: 0.32,
      metalness: 0.15
    });
    refs.current.sensorBoxMat = sensorBoxMat;

    const sensorBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.08), sensorBoxMat);
    sensorBody.castShadow = true;
    sensorGroup.add(sensorBody);

    const sensorBracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.04), frameMat);
    sensorBracket.position.set(0, 0.12, -0.05);
    sensorGroup.add(sensorBracket);

    // Subtle Translucent Radar Emission Cone
    const coneGeo = new THREE.ConeGeometry(0.55, 1.3, 24, 1, true);
    coneGeo.rotateX(-Math.PI / 2);
    coneGeo.translate(0, 0, 0.68);
    const radarCone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfbb900,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    sensorGroup.add(radarCone);
    refs.current.radarCone = radarCone;

    // ---- 3D VOLUMETRIC RADAR DETECTION ZONES (On Ground Plane Z > 0) ----
    const makeZoneMesh = (color: number, opacity: number, yOffset: number) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.035, 1),
        new THREE.MeshStandardMaterial({
          color,
          transparent: true,
          opacity,
          roughness: 0.45,
          depthWrite: false
        })
      );
      m.position.y = yOffset;
      scene.add(m);
      return m;
    };

    refs.current.blueZone = makeZoneMesh(0x0086c9, 0.24, 0.018);
    refs.current.greenZone = makeZoneMesh(0x249456, 0.46, 0.036);
    refs.current.yellowZone = makeZoneMesh(0xfbb900, 0.56, 0.052);
    refs.current.redZone = makeZoneMesh(0xd9383a, 0.64, 0.068);

    // ---- 3D CONCRETE LOADING DOCK WALL ----
    const dockGroup = new THREE.Group();
    const dockWall = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.5, 0.45),
      new THREE.MeshStandardMaterial({ color: theme === 'dark' ? 0x2a303b : 0x646e7d, roughness: 0.85 })
    );
    dockWall.position.y = 0.75;
    dockWall.castShadow = true;
    dockWall.receiveShadow = true;
    dockGroup.add(dockWall);

    const hazardStrip = new THREE.Mesh(
      new THREE.BoxGeometry(6.82, 0.22, 0.48),
      new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.5 })
    );
    hazardStrip.position.y = 1.38;
    dockGroup.add(hazardStrip);
    scene.add(dockGroup);
    refs.current.dockGroup = dockGroup;

    // ---- 3D SAFETY-ORANGE INDUSTRIAL FORKLIFT ----
    const forkliftGroup = new THREE.Group();
    const forkOrangeMat = new THREE.MeshStandardMaterial({ color: 0xe06d22, roughness: 0.42, metalness: 0.2 });

    const fkBody = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.65, 0.95), forkOrangeMat);
    fkBody.position.set(0.25, 0.56, 0);
    fkBody.castShadow = true;
    forkliftGroup.add(fkBody);

    // Overhead Safety Roll Cage
    const cageRoof = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.88), frameMat);
    cageRoof.position.set(0.15, 1.62, 0);
    forkliftGroup.add(cageRoof);
    [
      [-0.28, -0.4],
      [-0.28, 0.4],
      [0.58, -0.4],
      [0.58, 0.4]
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), frameMat);
      post.position.set(px, 1.24, pz);
      forkliftGroup.add(post);
    });

    // Vertical Mast & Twin Steel Forks (pointing -X)
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.72, 0.72), frameMat);
    mast.position.set(-0.52, 0.96, 0);
    forkliftGroup.add(mast);

    [-0.24, 0.24].forEach((fz) => {
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.045, 0.1), steelMat);
      fork.position.set(-0.98, 0.16, fz);
      forkliftGroup.add(fork);
    });

    // 4 Forklift Wheels
    [
      [-0.25, -0.48],
      [-0.25, 0.48],
      [0.72, -0.48],
      [0.72, 0.48]
    ].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 18), rubberMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.24, wz);
      forkliftGroup.add(w);
    });

    // Amber Strobe Beacon on Forklift Roof
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbb900, emissive: 0xfbb900, emissiveIntensity: 1.1 })
    );
    beacon.position.set(0.38, 1.71, 0);
    forkliftGroup.add(beacon);

    // Target-Lock Bounding Wireframe around Forklift
    const lockGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.65, 1.95, 1.35));
    const forkliftLockBox = new THREE.LineSegments(
      lockGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8 })
    );
    forkliftLockBox.position.set(-0.15, 0.98, 0);
    forkliftGroup.add(forkliftLockBox);
    refs.current.forkliftLockBox = forkliftLockBox;

    scene.add(forkliftGroup);
    refs.current.forkliftGroup = forkliftGroup;

    // Resize Observer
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

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (camGoalPos.current && camGoalTarget.current) {
        camera.position.lerp(camGoalPos.current, 0.09);
        controls.target.lerp(camGoalTarget.current, 0.09);
        if (
          camera.position.distanceTo(camGoalPos.current) < 0.03 &&
          controls.target.distanceTo(camGoalTarget.current) < 0.03
        ) {
          camGoalPos.current = null;
          camGoalTarget.current = null;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onStart);
      controls.dispose();
      sideTex.dispose();
      plateTex.dispose();
      hazardTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme, defaultCamera]);

  // Synchronize ALL live ECU parameters & simulation state to 3D geometry smoothly!
  useEffect(() => {
    const r = refs.current;
    const widthM = Math.max(1.5, Math.min(3.0, params.trailerWidthCm / 100));

    // 1. Scale trailer physical width live
    if (r.trailerScalable) {
      r.trailerScalable.scale.x = widthM / 2.4;
    }

    // 2. Position yellow radar sensor laterally (Alignment) & longitudinally (Static Offset)
    if (r.sensorGroup) {
      const clampedAlignM = Math.max(0.1, Math.min(widthM - 0.1, params.sensorAlignmentCm / 100));
      const sensorX = -widthM / 2 + clampedAlignM;
      const offsetM = params.staticOffsetEnabled ? Math.min(1.5, Math.max(0, params.staticOffsetCm / 100)) : 0;
      const sensorZ = -0.06 - offsetM * 0.7;
      r.sensorGroup.position.set(sensorX, 0.85, sensorZ);
    }

    if (r.sensorBoxMat) {
      const col = sensorFault ? 0xef4444 : 0xfbb900;
      r.sensorBoxMat.color.setHex(col);
      r.sensorBoxMat.emissive.setHex(col);
    }

    if (r.radarCone) {
      r.radarCone.visible = !sensorFault;
    }

    // 3. Resize 3D Volumetric Warning Zones
    const greenM = Math.max(0.5, params.warningZoneGreenCm / 100);
    const yellowM = Math.max(0.3, Math.min(greenM - 0.05, params.warningZoneYellowCm / 100));
    const redM = Math.max(0.15, Math.min(yellowM - 0.05, params.warningZoneRedCm / 100));

    if (r.greenZone) {
      r.greenZone.visible = showRampZones;
      r.greenZone.scale.set(widthM, 1, greenM);
      r.greenZone.position.z = greenM / 2;
      (r.greenZone.material as THREE.MeshStandardMaterial).opacity =
        activeZone === 'GREEN' ? 0.72 : 0.42;
    }
    if (r.yellowZone) {
      r.yellowZone.visible = showRampZones;
      r.yellowZone.scale.set(widthM, 1, yellowM);
      r.yellowZone.position.z = yellowM / 2;
      (r.yellowZone.material as THREE.MeshStandardMaterial).opacity =
        activeZone === 'YELLOW' ? 0.82 : 0.54;
    }
    if (r.redZone) {
      r.redZone.visible = showRampZones;
      r.redZone.scale.set(widthM, 1, redM);
      r.redZone.position.z = redM / 2;
      (r.redZone.material as THREE.MeshStandardMaterial).opacity =
        activeZone === 'RED' ? 0.88 : 0.62;
    }

    // 4. Resize Extended Blue Crosstraffic Zone
    const ctLatM = Math.max(3.0, params.crosstrafficLatitudeCm / 100);
    const ctLonM = Math.max(1.5, params.crosstrafficLongitudeCm / 100);
    if (r.blueZone) {
      r.blueZone.visible = showCrosstraffic;
      r.blueZone.scale.set(ctLatM, 1, ctLonM);
      r.blueZone.position.z = ctLonM / 2;
      (r.blueZone.material as THREE.MeshStandardMaterial).opacity =
        activeZone === 'CROSSTRAFFIC' || forkliftLocked ? 0.46 : 0.22;
    }

    // 5. Position 3D Concrete Loading Dock Wall
    if (r.dockGroup) {
      r.dockGroup.visible = showDock;
      r.dockGroup.position.z = Math.max(0.08, dockDistanceCm / 100) + 0.22;
    }

    // 6. Position 3D Forklift & Lock Box
    if (r.forkliftGroup) {
      r.forkliftGroup.visible = forkliftVisible;
      r.forkliftGroup.position.set(forkliftLatCm / 100, 0, Math.max(0.6, forkliftDistCm / 100));
    }
    if (r.forkliftLockBox) {
      r.forkliftLockBox.visible = forkliftVisible && forkliftLocked;
    }

    // 7. Brake Lamps & EBS Caliper Glow
    if (r.brakeLampMat) {
      r.brakeLampMat.emissiveIntensity = brakingActive ? 2.4 : 0.35;
    }
    if (r.caliperMat) {
      r.caliperMat.color.setHex(brakingActive ? 0xef4444 : ebsArmed ? 0x22c55e : 0x4b5563);
      r.caliperMat.emissiveIntensity = brakingActive ? 1.5 : ebsArmed ? 0.15 : 0;
    }
  }, [
    params,
    showRampZones,
    showCrosstraffic,
    showDock,
    dockDistanceCm,
    forkliftVisible,
    forkliftLatCm,
    forkliftDistCm,
    forkliftLocked,
    brakingActive,
    ebsArmed,
    sensorFault,
    activeZone
  ]);

  const setCameraView = (p: TrailerCameraPreset) => {
    setPreset(p);
    const cfg = CAMERA_PRESETS[p];
    camGoalPos.current = new THREE.Vector3(...cfg.pos);
    camGoalTarget.current = new THREE.Vector3(...cfg.target);
  };

  return (
    <div className="relative h-full w-full select-none">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top-Right Compact 3D Orbit Hint */}
      <div
        className="pointer-events-none absolute right-4 top-3 flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 font-mono-tech text-[10px]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border)',
          color: 'var(--ink-secondary)'
        }}
      >
        <Move3d className="h-3.5 w-3.5 text-[var(--signal-amber)]" />
        <span>DRAG TO ORBIT 360° · SCROLL TO ZOOM</span>
      </div>

      {/* Bottom-Left CAD Camera Angle Preset Switcher */}
      <div
        className="absolute bottom-3 left-4 inline-flex items-center gap-1 rounded-[3px] border p-1 shadow-xs"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border)'
        }}
      >
        {(['quarter', 'rear', 'side', 'top', 'under'] as TrailerCameraPreset[]).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setCameraView(p)}
            className="rounded-[2px] px-2 py-0.5 font-mono-tech text-[10px] font-semibold uppercase transition-colors"
            style={{
              backgroundColor: preset === p ? 'var(--brand-yellow)' : 'transparent',
              color: preset === p ? '#111419' : 'var(--ink-secondary)'
            }}
          >
            {CAMERA_PRESETS[p].label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setCameraView(defaultCamera)}
          className="ml-0.5 rounded-[2px] p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          title="Reset camera angle"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};
