import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  AlertTriangle,
  Truck,
  Volume2,
  VolumeX,
  ArrowDownCircle,
  ShieldOff,
  CheckCircle2,
  Rotate3d
} from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { TrailerBrakeSymbol } from '../components/Controls';
import { Trailer3DViewer } from '../components/Trailer3DViewer';

type ZoneState = 'CLEAR' | 'GREEN' | 'YELLOW' | 'RED' | 'CROSSTRAFFIC' | 'FAULT';

interface LiveReverseTestScreenProps {
  autoStartSignal?: number;
}

export const LiveReverseTestScreen: React.FC<LiveReverseTestScreenProps> = ({
  autoStartSignal = 0
}) => {
  const { params, theme, updateParam, device, canLog, pushCanFrame } = useEcu();

  const [distanceCm, setDistanceCm] = useState(400);
  const [autoReverse, setAutoReverse] = useState(false);
  const [pedalHeld, setPedalHeld] = useState(false);
  const [forkliftActive, setForkliftActive] = useState(false);
  const [forkliftPos, setForkliftPos] = useState(0);
  const [sensorFault, setSensorFault] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [activeScenario, setActiveScenario] = useState<string>('custom');
  const [show3D, setShow3D] = useState(false);

  const prevZoneRef = useRef<ZoneState>('CLEAR');
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (autoStartSignal > 0) {
      if (params.ebsIdentify === 'non-ebs') {
        updateParam('ebsIdentify', 'ebs-iso11992');
      }
      setSensorFault(false);
      setForkliftActive(false);
      setDistanceCm(390);
      setActiveScenario('dock-stop');
      setAutoReverse(true);
    }
  }, [autoStartSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r' && !e.repeat && document.activeElement?.tagName !== 'INPUT') {
        setAutoReverse(false);
        setPedalHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r') {
        setPedalHeld(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const staticOffset = params.staticOffsetEnabled ? params.staticOffsetCm : 0;
  const rawSensorDistCm = Math.round(distanceCm + staticOffset);

  const forkliftDockYCm = 185;
  const forkliftDistFromBumperCm = distanceCm - forkliftDockYCm;
  const forkliftLatCm = 410 - forkliftPos * 820;

  const forkliftInZone =
    forkliftActive &&
    !sensorFault &&
    forkliftDistFromBumperCm > 0 &&
    forkliftDistFromBumperCm <= params.crosstrafficLongitudeCm &&
    Math.abs(forkliftLatCm) <= params.crosstrafficLatitudeCm / 2;

  let activeZone: ZoneState = 'CLEAR';
  let commandedBar = 0;

  if (sensorFault) {
    activeZone = 'FAULT';
    commandedBar = 0;
  } else if (forkliftInZone) {
    activeZone = 'CROSSTRAFFIC';
    commandedBar = params.ebsIdentify !== 'non-ebs' ? params.emergencyBrakePressureBar : 0;
  } else if (distanceCm <= params.warningZoneRedCm) {
    activeZone = 'RED';
    commandedBar = params.ebsIdentify !== 'non-ebs' ? params.highBrakePressureBar : 0;
  } else if (distanceCm <= params.warningZoneYellowCm) {
    activeZone = 'YELLOW';
    commandedBar = params.ebsIdentify !== 'non-ebs' ? params.lowBrakePressureBar : 0;
  } else if (distanceCm <= params.warningZoneGreenCm) {
    activeZone = 'GREEN';
    commandedBar = 0;
  }

  const narratorText = (() => {
    if (activeZone === 'FAULT') {
      return 'Radar sensor is blocked or faulty. ECU raised a CAN fault and disabled automatic braking.';
    }
    if (activeZone === 'CROSSTRAFFIC') {
      return params.ebsIdentify !== 'non-ebs'
        ? `Forklift crossing behind the trailer. ECU applied ${params.emergencyBrakePressureBar.toFixed(1)} bar emergency braking (P_EMERGE) to halt immediately.`
        : 'Forklift crossing behind the trailer. Warning active, but trailer EBS braking is disabled.';
    }
    if (activeZone === 'RED') {
      return params.ebsIdentify !== 'non-ebs'
        ? `Inside Red zone (${Math.round(distanceCm)} cm). ECU applied ${params.highBrakePressureBar.toFixed(1)} bar firm braking (P_HIGH) to stop safely before the dock.`
        : `Only ${Math.round(distanceCm)} cm from the dock wall. EBS auto-braking is off—manual braking required.`;
    }
    if (activeZone === 'YELLOW') {
      return params.ebsIdentify !== 'non-ebs'
        ? `Inside Yellow zone (${Math.round(distanceCm)} cm). ECU is gently applying ${params.lowBrakePressureBar.toFixed(1)} bar (P_LOW) to slow the approach.`
        : `Inside Yellow zone (${Math.round(distanceCm)} cm). Visual alert active; EBS braking is off.`;
    }
    if (activeZone === 'GREEN') {
      return `Loading dock detected in Green guidance zone (${Math.round(distanceCm)} cm). Tracking distance—no braking applied yet.`;
    }
    return `Path clear (${Math.round(distanceCm)} cm to dock). Choose a scenario above, hold [R] to reverse, or drag the distance slider.`;
  })();

  useEffect(() => {
    if (prevZoneRef.current === activeZone) return;
    prevZoneRef.current = activeZone;

    const hexDist = Math.min(65535, Math.max(0, Math.round(distanceCm)))
      .toString(16)
      .toUpperCase()
      .padStart(4, '0');
    const hexBar = Math.round(commandedBar * 10)
      .toString(16)
      .toUpperCase()
      .padStart(2, '0');

    const zoneCodeMap: Record<ZoneState, string> = {
      CLEAR: '00',
      GREEN: '01',
      YELLOW: '02',
      RED: '03',
      CROSSTRAFFIC: '04',
      FAULT: 'FF'
    };

    pushCanFrame({
      arbId: activeZone === 'CROSSTRAFFIC' || activeZone === 'RED' ? '0x0CFF51E5' : '0x18FF50E5',
      direction: 'RX',
      dlc: 8,
      data: `${zoneCodeMap[activeZone]} ${hexDist.slice(0, 2)} ${hexDist.slice(2)} ${hexBar} 00 00 00 1A`,
      meaning:
        activeZone === 'FAULT'
          ? 'RADAR SENSOR BLOCKED / FAULT — Output Inhibited'
          : activeZone === 'CROSSTRAFFIC'
            ? `CROSSTRAFFIC EMERGENCY · EBS Cmd ${commandedBar.toFixed(1)} bar`
            : `Ramp Zone ${activeZone} (${Math.round(distanceCm)} cm) · EBS ${commandedBar.toFixed(1)} bar`
    });
  }, [activeZone, commandedBar, distanceCm, pushCanFrame]);

  useEffect(() => {
    if (!audioEnabled || activeZone === 'CLEAR' || activeZone === 'FAULT') return;
    if (params.buzzerAlert === 'muted') return;
    if (params.buzzerAlert === 'crosstraffic-only' && activeZone !== 'CROSSTRAFFIC') return;

    const intervalMs =
      activeZone === 'CROSSTRAFFIC'
        ? 180
        : activeZone === 'RED'
          ? 240
          : activeZone === 'YELLOW'
            ? 460
            : 820;

    const freq =
      activeZone === 'CROSSTRAFFIC'
        ? 2400
        : activeZone === 'RED'
          ? 1950
          : activeZone === 'YELLOW'
            ? 1400
            : 980;

    const timer = window.setInterval(() => {
      try {
        if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
        const ctx = audioCtxRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = freq;
        gain.gain.value = 0.035;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.075);
      } catch {
        // ignore audio context block
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [audioEnabled, activeZone, params.buzzerAlert]);

  const moving = autoReverse || pedalHeld;

  useEffect(() => {
    if (!moving && !forkliftActive) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (forkliftActive) {
        setForkliftPos((p) => {
          // Smooth, natural yard speed (slightly slower inside zone so lock is clearly readable)
          const rate = forkliftInZone ? 0.14 : 0.2;
          const next = p + dt * rate;
          if (next >= 1) {
            setForkliftActive(false);
            return 0;
          }
          return next;
        });
      }

      if (moving) {
        setDistanceCm((d) => {
          if (forkliftInZone && params.ebsIdentify !== 'non-ebs') {
            setAutoReverse(false);
            return d;
          }
          if (d <= params.warningZoneRedCm * 0.7 && params.ebsIdentify !== 'non-ebs') {
            setAutoReverse(false);
            return Math.max(15, d);
          }
          const speedCmPerSec =
            d <= params.warningZoneYellowCm && params.ebsIdentify !== 'non-ebs' ? 38 : 82;
          const next = d - speedCmPerSec * dt;
          if (next <= 4) {
            setAutoReverse(false);
            return 4;
          }
          return next;
        });
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [
    moving,
    forkliftActive,
    forkliftInZone,
    params.ebsIdentify,
    params.warningZoneRedCm,
    params.warningZoneYellowCm
  ]);

  const runScenario = (id: 'dock-stop' | 'forklift' | 'no-ebs' | 'fault') => {
    setActiveScenario(id);
    if (id === 'dock-stop') {
      if (params.ebsIdentify === 'non-ebs') updateParam('ebsIdentify', 'ebs-iso11992');
      setSensorFault(false);
      setForkliftActive(false);
      setDistanceCm(390);
      setAutoReverse(true);
    } else if (id === 'forklift') {
      if (params.ebsIdentify === 'non-ebs') updateParam('ebsIdentify', 'ebs-iso11992');
      setSensorFault(false);
      setDistanceCm(380);
      setForkliftPos(0.04);
      setForkliftActive(true);
      setAutoReverse(true);
    } else if (id === 'no-ebs') {
      updateParam('ebsIdentify', 'non-ebs');
      setSensorFault(false);
      setForkliftActive(false);
      setDistanceCm(350);
      setAutoReverse(true);
    } else if (id === 'fault') {
      setAutoReverse(false);
      setForkliftActive(false);
      setSensorFault(true);
      setDistanceCm(180);
    }
  };

  // ENLARGED, CRISP LOADING BAY GEOMETRY (fills the entire viewport generously!)
  const svgW = 860;
  const svgH = 560;
  const dockY = 56;
  const pxPerCm = 0.74; // ~37% larger and far more readable!
  const bumperY = dockY + distanceCm * pxPerCm;

  const trailerW = Math.max(170, params.trailerWidthCm * pxPerCm);
  const trailerX = (svgW - trailerW) / 2;

  const greenPx = params.warningZoneGreenCm * pxPerCm;
  const yellowPx = params.warningZoneYellowCm * pxPerCm;
  const redPx = params.warningZoneRedCm * pxPerCm;
  const ctW = Math.min(svgW - 140, params.crosstrafficLatitudeCm * pxPerCm);
  const ctH = params.crosstrafficLongitudeCm * pxPerCm;
  const ctX = (svgW - ctW) / 2;

  const sensorX =
    trailerX + (params.sensorAlignmentCm / Math.max(150, params.trailerWidthCm)) * trailerW;

  const forkScreenX = svgW / 2 + forkliftLatCm * pxPerCm;
  const forkScreenY = dockY + forkliftDockYCm * pxPerCm;

  const zoneBannerStyle: Record<ZoneState, { bg: string; fg: string; border: string; label: string }> = {
    CLEAR: { bg: '#F3F4F6', fg: '#374151', border: '#E5E7EB', label: 'Path clear' },
    GREEN: { bg: '#ECFDF3', fg: '#15803D', border: '#86EFAC', label: 'Green zone — Guidance' },
    YELLOW: { bg: '#FEF9E7', fg: '#B45309', border: '#FCD34D', label: 'Yellow zone — Low brake (P_LOW)' },
    RED: { bg: '#FEF2F2', fg: '#B91C1C', border: '#FCA5A5', label: 'Red zone — High brake (P_HIGH)' },
    CROSSTRAFFIC: { bg: '#E0F2FE', fg: '#0369A1', border: '#7DD3FC', label: 'Crosstraffic — Emergency brake' },
    FAULT: { bg: '#FEF2F2', fg: '#B91C1C', border: '#FCA5A5', label: 'Sensor obstructed / fault' }
  };

  const zStyle = zoneBannerStyle[activeZone];

  return (
    <div className="flex h-full min-h-0 flex-col xl:flex-row bg-[#F7F8FA] p-4 gap-4 overflow-hidden">
      {/* Left/Center: Enlarged Interactive Loading Bay Card */}
      <div className="flex flex-1 min-h-0 flex-col rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
        {/* Clean Scenario Toolbar */}
        <div
          data-tour="scenario-bar"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECEF] px-4 py-2.5"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => runScenario('dock-stop')}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold transition-colors"
              style={{
                backgroundColor: activeScenario === 'dock-stop' ? '#FBB900' : '#F3F4F6',
                color: '#111827'
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Dock auto-stop</span>
            </button>

            <button
              type="button"
              onClick={() => runScenario('forklift')}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium transition-colors"
              style={{
                backgroundColor: activeScenario === 'forklift' ? '#E0F2FE' : '#FFFFFF',
                borderColor: activeScenario === 'forklift' ? '#38BDF8' : '#E5E7EB',
                color: '#111827'
              }}
            >
              <Truck className="h-3.5 w-3.5 text-[#0284C7]" />
              <span>Forklift crossing</span>
            </button>

            <button
              type="button"
              onClick={() => runScenario('no-ebs')}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium transition-colors"
              style={{
                backgroundColor: activeScenario === 'no-ebs' ? '#FEF3C7' : '#FFFFFF',
                borderColor: activeScenario === 'no-ebs' ? '#F59E0B' : '#E5E7EB',
                color: '#374151'
              }}
            >
              <ShieldOff className="h-3.5 w-3.5 text-[#D97706]" />
              <span>EBS off</span>
            </button>

            <button
              type="button"
              onClick={() => runScenario('fault')}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium"
              style={{
                backgroundColor: sensorFault ? '#FEF2F2' : '#FFFFFF',
                borderColor: sensorFault ? '#EF4444' : '#E5E7EB',
                color: sensorFault ? '#B91C1C' : '#374151'
              }}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Sensor fault</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShow3D((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-[12px] font-medium text-[#374151] hover:bg-[#F9FAFB]"
            >
              <Rotate3d className="h-3.5 w-3.5 text-[#6B7280]" />
              <span>{show3D ? '2D bay' : '3D orbit'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAudioEnabled((a) => !a)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium"
              style={{
                backgroundColor: audioEnabled ? '#FEF9E7' : '#FFFFFF',
                borderColor: audioEnabled ? '#FBB900' : '#E5E7EB',
                color: '#374151'
              }}
            >
              {audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-[#9CA3AF]" />}
              <span>{audioEnabled ? 'Sound on' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoReverse(false);
                setForkliftActive(false);
                setSensorFault(false);
                setActiveScenario('custom');
                setDistanceCm(400);
              }}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Enlarged Full-Stage Loading Bay Canvas */}
        <div className="relative flex flex-1 min-h-0 flex-col justify-between bg-[#F8F9FB] p-4 overflow-hidden">
          {show3D ? (
            <div className="flex-1 min-h-[340px]">
              <Trailer3DViewer
                params={params}
                theme={theme}
                defaultCamera="quarter"
                showRampZones
                showCrosstraffic
                showDock
                dockDistanceCm={distanceCm}
                forkliftVisible={forkliftActive}
                forkliftLatCm={forkliftLatCm}
                forkliftDistCm={Math.max(70, forkliftDistFromBumperCm)}
                forkliftLocked={forkliftInZone}
                brakingActive={commandedBar > 0}
                ebsArmed={params.ebsIdentify !== 'non-ebs'}
                sensorFault={sensorFault}
                activeZone={activeZone}
              />
            </div>
          ) : (
            <div className="flex flex-1 min-h-0 items-center justify-center">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="h-full w-full select-none"
                preserveAspectRatio="xMidYMid meet"
              >
                <defs>
                  <pattern id="dockHazardV2" width="22" height="22" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                    <rect width="11" height="22" fill="#FBB900" />
                    <rect x="11" width="11" height="22" fill="#1F2937" />
                  </pattern>
                  <clipPath id="bayBoundsV2">
                    <rect x="16" y={dockY} width={svgW - 32} height={svgH - dockY} />
                  </clipPath>
                  {/* Clean generous clip around the straightened photorealistic forklift */}
                  <clipPath id="forkCleanClip">
                    <rect x="-78" y="-34" width="164" height="68" rx="4" />
                  </clipPath>
                  <radialGradient id="brakeGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#EF4444" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Crisp, Highly Readable Distance Ruler Lines (100 cm – 500 cm) */}
                {[100, 200, 300, 400, 500].map((cm) => {
                  const y = dockY + cm * pxPerCm;
                  return (
                    <g key={cm}>
                      <line
                        x1="96"
                        y1={y}
                        x2={svgW - 24}
                        y2={y}
                        stroke="#D1D5DB"
                        strokeWidth="1.2"
                        strokeDasharray="6 5"
                      />
                      <rect
                        x="18"
                        y={y - 11}
                        width="68"
                        height="22"
                        rx="5"
                        fill="#FFFFFF"
                        stroke="#E5E7EB"
                        strokeWidth="1"
                      />
                      <text
                        x="52"
                        y={y + 4.5}
                        textAnchor="middle"
                        fill="#374151"
                        fontSize="12.5"
                        fontWeight="600"
                        fontFamily="Inter, sans-serif"
                      >
                        {cm} cm
                      </text>
                    </g>
                  );
                })}

                {/* Painted Loading Bay Guide Lanes */}
                <line
                  x1={trailerX - 24}
                  y1={dockY}
                  x2={trailerX - 24}
                  y2={svgH - 8}
                  stroke="#E5A800"
                  strokeOpacity="0.55"
                  strokeWidth="2.5"
                />
                <line
                  x1={trailerX + trailerW + 24}
                  y1={dockY}
                  x2={trailerX + trailerW + 24}
                  y2={svgH - 8}
                  stroke="#E5A800"
                  strokeOpacity="0.55"
                  strokeWidth="2.5"
                />

                {/* Large, Clear Loading Ramp / Dock Wall */}
                <rect x="16" y="6" width={svgW - 32} height="36" rx="4" fill="#1F2937" />
                <rect x="16" y="42" width={svgW - 32} height="14" fill="url(#dockHazardV2)" />
                <text
                  x={svgW / 2}
                  y="29"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="13.5"
                  fontWeight="600"
                  letterSpacing="1.2"
                  fontFamily="Inter, sans-serif"
                >
                  LOADING RAMP · DOCK WALL (0 cm)
                </text>

                <g clipPath="url(#bayBoundsV2)">
                  {/* Extended Blue Crosstraffic Zone */}
                  <rect
                    x={ctX}
                    y={bumperY - ctH}
                    width={ctW}
                    height={ctH}
                    fill={
                      sensorFault
                        ? 'rgba(220,38,38,0.08)'
                        : activeZone === 'CROSSTRAFFIC'
                          ? 'rgba(2, 132, 199, 0.24)'
                          : 'rgba(2, 132, 199, 0.11)'
                    }
                    stroke={activeZone === 'CROSSTRAFFIC' ? '#0284C7' : 'rgba(2, 132, 199, 0.45)'}
                    strokeWidth={activeZone === 'CROSSTRAFFIC' ? '2.2' : '1.2'}
                  />

                  {/* Green Ramp Zone */}
                  <rect
                    x={trailerX}
                    y={bumperY - greenPx}
                    width={trailerW}
                    height={Math.max(6, greenPx - yellowPx)}
                    fill={activeZone === 'GREEN' ? 'rgba(22, 163, 74, 0.42)' : 'rgba(22, 163, 74, 0.22)'}
                    stroke="#16A34A"
                    strokeWidth="1.2"
                  />

                  {/* Yellow Ramp Zone */}
                  <rect
                    x={trailerX}
                    y={bumperY - yellowPx}
                    width={trailerW}
                    height={Math.max(6, yellowPx - redPx)}
                    fill={activeZone === 'YELLOW' ? 'rgba(251, 185, 0, 0.56)' : 'rgba(251, 185, 0, 0.28)'}
                    stroke="#D97706"
                    strokeWidth="1.2"
                  />

                  {/* Red Ramp Zone */}
                  <rect
                    x={trailerX}
                    y={bumperY - redPx}
                    width={trailerW}
                    height={redPx}
                    fill={activeZone === 'RED' ? 'rgba(220, 38, 38, 0.58)' : 'rgba(220, 38, 38, 0.28)'}
                    stroke="#DC2626"
                    strokeWidth="1.2"
                  />

                  {/* Smooth Animated Expanding Radar Wave Arcs */}
                  {!sensorFault && (
                    <g fill="none" stroke="#D97706" strokeLinecap="round">
                      <path
                        d={`M ${sensorX - 30} ${bumperY - 18} Q ${sensorX} ${bumperY - 38} ${sensorX + 30} ${bumperY - 18}`}
                        strokeWidth="1.8"
                      >
                        <animate attributeName="opacity" values="0.85;0.15;0.85" dur="1.6s" repeatCount="indefinite" />
                      </path>
                      <path
                        d={`M ${sensorX - 58} ${bumperY - 38} Q ${sensorX} ${bumperY - 72} ${sensorX + 58} ${bumperY - 38}`}
                        strokeWidth="1.4"
                        strokeDasharray="5 4"
                      >
                        <animate attributeName="opacity" values="0.2;0.75;0.2" dur="1.6s" repeatCount="indefinite" />
                      </path>
                    </g>
                  )}

                  {/* Live Radar Distance Beam to Dock Wall + Crisp Distance Pill */}
                  {!sensorFault && distanceCm <= params.warningZoneGreenCm && (
                    <g>
                      <line
                        x1={sensorX}
                        y1={bumperY - 4}
                        x2={sensorX}
                        y2={dockY + 4}
                        stroke="#D97706"
                        strokeWidth="1.8"
                        strokeDasharray="5 4"
                      />
                      <circle cx={sensorX} cy={dockY + 4} r="5.5" fill="#FBB900" stroke="#111827" strokeWidth="1.2" />
                      <rect
                        x={sensorX + 10}
                        y={(bumperY + dockY) / 2 - 12}
                        width="66"
                        height="24"
                        rx="6"
                        fill="#111827"
                      />
                      <text
                        x={sensorX + 43}
                        y={(bumperY + dockY) / 2 + 4}
                        textAnchor="middle"
                        fill="#FBB900"
                        fontSize="12"
                        fontWeight="600"
                        fontFamily="Inter, sans-serif"
                      >
                        {Math.round(distanceCm)} cm
                      </text>
                    </g>
                  )}

                  {/* Live Radar Tracking Beam to Crossing Forklift when Detected */}
                  {forkliftActive && forkliftInZone && (
                    <line
                      x1={sensorX}
                      y1={bumperY - 4}
                      x2={forkScreenX}
                      y2={forkScreenY}
                      stroke="#0284C7"
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                  )}

                  {/* SMOOTH, STRAIGHT-ALIGNED PHOTOREALISTIC FORKLIFT ANIMATION */}
                  {forkliftActive && (
                    <g transform={`translate(${forkScreenX}, ${forkScreenY})`}>
                      {/* Subtle travel path lane */}
                      <g clipPath="url(#forkCleanClip)">
                        {/* Counter-rotate -18° so the real Figma forklift drives perfectly straight & horizontal */}
                        <image
                          href="/assets/forklift-top.png"
                          x="-76"
                          y="-42"
                          width="175"
                          height="114"
                          transform="rotate(-17 0 0)"
                          preserveAspectRatio="xMinYMin meet"
                        />
                      </g>

                      {forkliftInZone && (
                        <g>
                          <rect
                            x="-74"
                            y="-32"
                            width="148"
                            height="64"
                            rx="6"
                            fill="none"
                            stroke="#0284C7"
                            strokeWidth="2.2"
                            strokeDasharray="6 4"
                          />
                          <rect x="-74" y="-56" width="132" height="20" rx="5" fill="#0284C7" />
                          <text
                            x="-8"
                            y="-42"
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="11"
                            fontWeight="600"
                            fontFamily="Inter, sans-serif"
                          >
                            Forklift · 14 km/h
                          </text>
                        </g>
                      )}
                    </g>
                  )}

                  {/* Enlarged Real OEM Top-Down Aspöck Semi-Trailer */}
                  <g transform={`translate(${trailerX}, ${bumperY})`}>
                    <image
                      href="/assets/trailer-top-rear.png"
                      x="-14"
                      y="-2"
                      width={trailerW + 28}
                      height="156"
                      preserveAspectRatio="xMidYMin meet"
                    />
                    {/* Realistic Glowing Red Brake Lights when EBS engages */}
                    {commandedBar > 0 && (
                      <>
                        <circle cx="24" cy="0" r="18" fill="url(#brakeGlow)" />
                        <circle cx={trailerW - 24} cy="0" r="18" fill="url(#brakeGlow)" />
                        <rect x="8" y="-3" width="32" height="6" rx="2" fill="#EF4444" />
                        <rect x={trailerW - 40} y="-3" width="32" height="6" rx="2" fill="#EF4444" />
                      </>
                    )}
                  </g>

                  {/* Yellow Radar Sensor Module on Rear Bumper */}
                  <rect
                    x={sensorX - 8}
                    y={bumperY - 4}
                    width="16"
                    height="8"
                    rx="2"
                    fill={sensorFault ? '#DC2626' : '#FBB900'}
                    stroke="#111827"
                    strokeWidth="1.4"
                  />

                  {/* Dock Impact Alert if EBS was disabled */}
                  {distanceCm <= 12 && params.ebsIdentify === 'non-ebs' && (
                    <g transform={`translate(${svgW / 2 - 140}, ${dockY + 18})`}>
                      <rect x="0" y="0" width="280" height="32" rx="6" fill="#DC2626" />
                      <text x="140" y="20.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif">
                        Dock impact — EBS was disabled
                      </text>
                    </g>
                  )}
                </g>
              </svg>
            </div>
          )}

          {/* Clean Bottom Driver Controls */}
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5">
            <button
              type="button"
              onPointerDown={() => {
                setAutoReverse(false);
                setPedalHeld(true);
              }}
              onPointerUp={() => setPedalHeld(false)}
              onPointerLeave={() => setPedalHeld(false)}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-[12.5px] font-semibold select-none transition-colors"
              style={{
                backgroundColor: pedalHeld ? '#16A34A' : '#FBB900',
                color: pedalHeld ? '#FFFFFF' : '#111827'
              }}
            >
              <ArrowDownCircle className="h-4 w-4" />
              <span>{pedalHeld ? 'Reversing...' : 'Hold [R] to reverse'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (distanceCm <= 25) setDistanceCm(400);
                setAutoReverse((r) => !r);
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[12.5px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
            >
              {autoReverse ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{autoReverse ? 'Pause' : 'Auto'}</span>
            </button>

            <div className="flex flex-1 min-w-[200px] items-center gap-3 pl-1">
              <span className="text-[12px] font-medium text-[#6B7280] whitespace-nowrap">
                Distance
              </span>
              <input
                type="range"
                className="ecu-slider flex-1"
                min={4}
                max={520}
                step={1}
                value={Math.round(distanceCm)}
                onChange={(e) => {
                  setAutoReverse(false);
                  setDistanceCm(Number(e.target.value));
                }}
              />
              <span className="w-16 text-right text-[13.5px] font-semibold text-[#111827] tabular-nums">
                {Math.round(distanceCm)} cm
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Clean Telemetry & CAN Column */}
      <div className="flex w-full xl:w-[360px] shrink-0 flex-col rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#EAECEF] overflow-y-auto">
        <div className="p-5 space-y-3">
          <div className="text-[12px] font-medium text-[#6B7280]">Live status</div>

          <div
            className="rounded-lg border px-3 py-2 text-[13px] font-semibold"
            style={{
              backgroundColor: zStyle.bg,
              borderColor: zStyle.border,
              color: zStyle.fg
            }}
          >
            {zStyle.label}
          </div>

          <p className="text-[12.5px] leading-relaxed text-[#4B5563]">{narratorText}</p>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-lg border border-[#EAECEF] bg-[#F9FAFB] p-3">
              <div className="text-[11.5px] text-[#6B7280]">Bumper to dock</div>
              <div className="mt-1 text-[22px] font-semibold leading-none text-[#111827] tabular-nums">
                {sensorFault ? '—' : `${Math.round(distanceCm)}`}
                <span className="ml-1 text-[12px] font-normal text-[#6B7280]">cm</span>
              </div>
            </div>

            <div className="rounded-lg border border-[#EAECEF] bg-[#F9FAFB] p-3">
              <div className="text-[11.5px] text-[#6B7280]">Raw sensor echo</div>
              <div className="mt-1 text-[22px] font-semibold leading-none text-[#4B5563] tabular-nums">
                {sensorFault ? 'Err' : `${rawSensorDistCm}`}
                <span className="ml-1 text-[12px] font-normal text-[#6B7280]">cm</span>
              </div>
            </div>
          </div>
        </div>

        {/* EBS Brake Pressure */}
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-[#6B7280]">EBS brake pressure</span>
            <span className="text-[#9CA3AF]">
              {params.ebsIdentify === 'non-ebs' ? 'Bypassed' : 'ISO 11992'}
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <TrailerBrakeSymbol
              variant={
                activeZone === 'CROSSTRAFFIC'
                  ? 'emerge'
                  : activeZone === 'RED'
                    ? 'high'
                    : activeZone === 'YELLOW'
                      ? 'low'
                      : 'ebs'
              }
              active={commandedBar > 0}
              size={44}
            />
            <div className="flex-1">
              <div className="flex items-baseline justify-between">
                <span className="text-[22px] font-semibold text-[#111827] tabular-nums">
                  {commandedBar.toFixed(2)}
                  <span className="ml-1 text-[12px] font-normal text-[#6B7280]">bar</span>
                </span>
                <span className="text-[11.5px] text-[#9CA3AF] tabular-nums">Max 6.0 bar</span>
              </div>

              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${Math.min(100, (commandedBar / 6) * 100)}%`,
                    backgroundColor:
                      activeZone === 'CROSSTRAFFIC'
                        ? '#0284C7'
                        : activeZone === 'RED'
                          ? '#DC2626'
                          : '#FBB900'
                  }}
                />
              </div>

              <div className="mt-1.5 flex justify-between text-[11px] text-[#9CA3AF] tabular-nums">
                <span>Low {params.lowBrakePressureBar.toFixed(1)}</span>
                <span>High {params.highBrakePressureBar.toFixed(1)}</span>
                <span>Emerg {params.emergencyBrakePressureBar.toFixed(1)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Clean CAN Log */}
        <div className="flex flex-1 min-h-[160px] flex-col p-5">
          <div className="mb-2.5 flex items-center justify-between text-[12px]">
            <span className="font-medium text-[#6B7280]">CAN bus log</span>
            <span className="text-[#9CA3AF] tabular-nums">
              {device.pcanUsbConnected ? `${device.baudRate} bps` : 'Offline'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto rounded-lg border border-[#EAECEF] bg-[#F9FAFB] p-2.5 text-[11.5px] space-y-2">
            {canLog.slice(0, 10).map((frame) => (
              <div key={frame.id} className="border-b border-[#EAECEF] pb-2 last:border-b-0 last:pb-0">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-[#9CA3AF] tabular-nums">{frame.timestamp}</span>
                  <span
                    className="font-medium tabular-nums"
                    style={{ color: frame.direction === 'TX' ? '#B45309' : '#0284C7' }}
                  >
                    {frame.direction} {frame.arbId}
                  </span>
                </div>
                <div className="mt-0.5 text-[#374151] truncate">{frame.meaning}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
