import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Box, Image as ImageIcon, X } from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { NumericField, TrailerBrakeSymbol } from '../components/Controls';
import { Trailer3DViewer } from '../components/Trailer3DViewer';
import { PRESET_PARAMETERS } from '../types/ecu';

export const CrosstrafficAssistScreen: React.FC = () => {
  const { params, theme, updateParam, accessMode, dirtyFields, validationIssues } = useEcu();
  const [animating, setAnimating] = useState(true);
  const [progress, setProgress] = useState(0.5);
  const [viewMode, setViewMode] = useState<'real' | '3d'>('real');
  const [showInfo, setShowInfo] = useState(true);

  useEffect(() => {
    if (!animating) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setProgress((p) => (p + dt * 0.22) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animating]);

  const issueFor = (field: keyof typeof params) =>
    validationIssues.find((i) => i.field === field);

  const baseY = 320;
  const maxLongCm = 800;
  const maxLatCm = 700;

  const blueW = 240 + ((params.crosstrafficLatitudeCm - 300) / (maxLatCm - 300)) * 180;
  const blueH = 120 + ((params.crosstrafficLongitudeCm - 150) / (maxLongCm - 150)) * 155;
  const blueX = (650 - blueW) / 2;
  const blueY = baseY - blueH;

  const trailerW = Math.min(blueW * 0.62, (params.trailerWidthCm / params.crosstrafficLatitudeCm) * blueW);
  const trailerX = (650 - trailerW) / 2;
  const pxPerCmY = blueH / Math.max(150, params.crosstrafficLongitudeCm);
  const greenH = Math.min(blueH - 8, params.warningZoneGreenCm * pxPerCmY);
  const yellowH = Math.min(greenH - 6, params.warningZoneYellowCm * pxPerCmY);
  const redH = Math.min(yellowH - 6, params.warningZoneRedCm * pxPerCmY);

  const forkX = 590 - progress * 530;
  const forkY = baseY - Math.min(blueH * 0.66, 128);
  const forkliftInside = forkX > blueX - 24 && forkX < blueX + blueW + 24;

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Left Inspector */}
      <div
        className="w-full lg:w-[390px] shrink-0 overflow-y-auto border-b lg:border-b-0 lg:border-r p-5 space-y-5"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
      >
        {showInfo && (
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FB] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1F2937]">
                What this step controls
              </div>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                className="rounded-md p-0.5 text-[#6B7280] transition-colors hover:bg-[#E5E7EB]/60 hover:text-[#111827]"
                aria-label="Close info"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[#374151]">
              Protects warehouse workers &amp; forklifts passing behind a reversing trailer. If a{' '}
              <strong className="text-[#111827]">moving object</strong> enters this wider blue radar
              zone, the ECU immediately fires{' '}
              <strong className="text-[#111827]">Emergency Braking (P_EMERGE)</strong>.
            </p>
          </div>
        )}

        <div className="space-y-4">
          <div className="font-mono-tech text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            Extended Moving-Object Envelope
          </div>

          <NumericField
            label="Crosstraffic Zone (Longitude)"
            accentColor="#0086C9"
            value={params.crosstrafficLongitudeCm}
            unit="cm"
            min={150}
            max={800}
            step={10}
            presetValue={PRESET_PARAMETERS.crosstrafficLongitudeCm}
            isDirty={dirtyFields.includes('crosstrafficLongitudeCm')}
            issue={issueFor('crosstrafficLongitudeCm')}
            tooltip="Rearward depth of the extended radar field monitoring crossing forklifts."
            onChange={(val) => updateParam('crosstrafficLongitudeCm', val)}
          />

          <NumericField
            label="Crosstraffic Zone (Latitude)"
            accentColor="#0086C9"
            value={params.crosstrafficLatitudeCm}
            unit="cm"
            min={300}
            max={700}
            step={10}
            presetValue={PRESET_PARAMETERS.crosstrafficLatitudeCm}
            disabled={accessMode !== 'expert'}
            isDirty={dirtyFields.includes('crosstrafficLatitudeCm')}
            tooltip="Side-to-side sweep width. Fixed at 500 cm in Normal mode; editable in Expert mode."
            onChange={(val) => updateParam('crosstrafficLatitudeCm', val)}
          />
        </div>

        <div className="space-y-4 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="font-mono-tech text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            Emergency Trailer Braking
          </div>

          <div className="flex items-start gap-3">
            <div className="pt-5 text-[var(--ink-primary)]">
              <TrailerBrakeSymbol variant="emerge" active={forkliftInside} size={46} />
            </div>
            <div className="flex-1 min-w-0">
              <NumericField
                label="Emergency Brake Pressure"
                accentColor="#0086C9"
                value={params.emergencyBrakePressureBar}
                unit="bar"
                min={0.5}
                max={6.5}
                step={0.1}
                presetValue={PRESET_PARAMETERS.emergencyBrakePressureBar}
                isDirty={dirtyFields.includes('emergencyBrakePressureBar')}
                issue={issueFor('emergencyBrakePressureBar')}
                tooltip="Immediate emergency brake pressure commanded via EBS when crosstraffic is detected."
                onChange={(val) => updateParam('emergencyBrakePressureBar', val)}
              />
            </div>
          </div>
        </div>

        <div
          className="rounded-[3px] border p-3.5 space-y-2"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: forkliftInside ? 'var(--signal-blue)' : 'var(--border)'
          }}
        >
          <div className="flex items-center justify-between font-mono-tech text-[11px]">
            <span className="text-[var(--ink-secondary)]">Live Forklift Status:</span>
            <span className="font-bold" style={{ color: forkliftInside ? 'var(--signal-blue)' : 'var(--ink-muted)' }}>
              {forkliftInside ? 'TARGET LOCKED' : 'OUTSIDE ZONE'}
            </span>
          </div>
          <div className="flex items-center justify-between font-mono-tech text-[11px]">
            <span className="text-[var(--ink-secondary)]">EBS Command:</span>
            <span
              className="font-bold"
              style={{
                color:
                  forkliftInside && params.ebsIdentify !== 'non-ebs'
                    ? 'var(--signal-red)'
                    : 'var(--ink-primary)'
              }}
            >
              {forkliftInside
                ? params.ebsIdentify !== 'non-ebs'
                  ? `P_EMERGE (${params.emergencyBrakePressureBar.toFixed(1)} bar)`
                  : 'EBS BYPASSED'
                : '0.0 bar'}
            </span>
          </div>
        </div>
      </div>

      {/* Right Unified 3D / 2D Crosstraffic Radar Stage */}
      <div className="relative flex flex-1 flex-col justify-between cad-grid p-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <span className="font-mono-tech text-[10.5px] text-[var(--ink-muted)]">
            DOPPLER CROSSTRAFFIC ENVELOPE · {params.crosstrafficLatitudeCm} ×{' '}
            {params.crosstrafficLongitudeCm} CM
          </span>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex items-center rounded-[3px] border p-0.5"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => setViewMode('real')}
                className="inline-flex items-center gap-1 rounded-[2px] px-2 py-1 font-mono-tech text-[10.5px] font-semibold"
                style={{
                  backgroundColor: viewMode === 'real' ? 'var(--brand-yellow)' : 'transparent',
                  color: viewMode === 'real' ? '#111419' : 'var(--ink-secondary)'
                }}
              >
                <ImageIcon className="h-3 w-3" />
                <span>OEM Render</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className="inline-flex items-center gap-1 rounded-[2px] px-2 py-1 font-mono-tech text-[10.5px] font-semibold"
                style={{
                  backgroundColor: viewMode === '3d' ? 'var(--brand-yellow)' : 'transparent',
                  color: viewMode === '3d' ? '#111419' : 'var(--ink-secondary)'
                }}
              >
                <Box className="h-3 w-3" />
                <span>3D Orbit</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setProgress(0.06);
                setAnimating(true);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border px-2.5 text-[11.5px] font-semibold text-[var(--ink-primary)] hover:border-[var(--signal-blue)]"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--signal-blue)]" />
              <span>Send Forklift</span>
            </button>
            <button
              type="button"
              onClick={() => setAnimating((a) => !a)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[3px] px-3 text-[12px] font-bold"
              style={{
                backgroundColor: animating ? '#111419' : 'var(--brand-yellow)',
                color: animating ? '#FBB900' : '#111419'
              }}
            >
              {animating ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              <span>{animating ? 'Pause' : 'Play'}</span>
            </button>
          </div>
        </div>

        {viewMode === '3d' ? (
          <div className="flex-1 min-h-0">
            <Trailer3DViewer
              params={params}
              theme={theme}
              defaultCamera="quarter"
              showRampZones
              showCrosstraffic
              forkliftVisible
              forkliftLatCm={380 - progress * 760}
              forkliftDistCm={Math.min(params.crosstrafficLongitudeCm * 0.65, 290)}
              forkliftLocked={forkliftInside}
              brakingActive={forkliftInside && params.ebsIdentify !== 'non-ebs'}
              ebsArmed={params.ebsIdentify !== 'non-ebs'}
              activeZone={forkliftInside ? 'CROSSTRAFFIC' : null}
            />
          </div>
        ) : (
        <div className="my-auto flex items-center justify-center">
          <svg viewBox="0 0 650 450" className="h-auto w-full max-w-[740px] select-none">
            <defs>
              <marker id="arr-cw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="currentColor" />
              </marker>
              <linearGradient id="wakeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#E06D22" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#E06D22" stopOpacity="0" />
              </linearGradient>
              <clipPath id="singleForkliftClip">
                <rect x="-78" y="-34" width="160" height="58" />
              </clipPath>
            </defs>

            <g color="var(--ink-primary)">
              <text x="325" y="16" textAnchor="middle" fill="var(--ink-primary)" fontSize="12" fontWeight="700" fontFamily="IBM Plex Sans, sans-serif">
                Crosstraffic Detection Zone
              </text>
              <text x="325" y="31" textAnchor="middle" fill="var(--signal-blue)" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                {params.crosstrafficLatitudeCm} cm (latitude)
              </text>
              <line x1={blueX} y1={blueY - 12} x2={blueX + blueW} y2={blueY - 12} stroke="var(--ink-primary)" strokeWidth="1.4" markerStart="url(#arr-cw)" markerEnd="url(#arr-cw)" />
            </g>

            {/* OUTER BLUE CROSSTRAFFIC FIELD */}
            <rect
              x={blueX}
              y={blueY}
              width={blueW}
              height={blueH}
              fill={forkliftInside ? 'rgba(0, 134, 201, 0.34)' : 'rgba(0, 134, 201, 0.20)'}
              stroke="#0086C9"
              strokeWidth={forkliftInside ? '2.2' : '1.4'}
            />

            {/* INNER RAMP ZONES */}
            <rect x={trailerX} y={baseY - greenH} width={trailerW} height={Math.max(4, greenH - yellowH)} fill="rgba(36, 148, 86, 0.72)" />
            <rect x={trailerX} y={baseY - yellowH} width={trailerW} height={Math.max(4, yellowH - redH)} fill="rgba(251, 185, 0, 0.78)" />
            <rect x={trailerX} y={baseY - redH} width={trailerW} height={Math.max(4, redH)} fill="rgba(217, 56, 58, 0.84)" />

            <g color="var(--ink-primary)">
              <line x1={blueX - 36} y1={blueY} x2={blueX} y2={blueY} stroke="var(--ink-muted)" strokeWidth="1" strokeDasharray="3 2" />
              <line x1={blueX - 36} y1={baseY} x2={blueX} y2={baseY} stroke="var(--ink-muted)" strokeWidth="1" />
              <line x1={blueX - 24} y1={blueY + 3} x2={blueX - 24} y2={baseY - 3} stroke="var(--signal-blue)" strokeWidth="1.6" markerStart="url(#arr-cw)" markerEnd="url(#arr-cw)" />
              <text x={blueX - 32} y={blueY + blueH / 2 + 4} textAnchor="end" fill="var(--signal-blue)" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {params.crosstrafficLongitudeCm} cm
              </text>
            </g>

            <line x1="50" y1={forkY} x2="600" y2={forkY} stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="5 4" />

            {forkliftInside && (
              <line x1={trailerX + trailerW / 2} y1={baseY - 4} x2={forkX} y2={forkY} stroke="#D99300" strokeWidth="1.6" strokeDasharray="4 3" />
            )}

            {/* Real Photorealistic Figma Forklift Render */}
            <g transform={`translate(${forkX}, ${forkY})`}>
              <g clipPath="url(#singleForkliftClip)">
                <image
                  href="/assets/forklift-top.png"
                  x="-76"
                  y="-40"
                  width="172"
                  height="112"
                  preserveAspectRatio="xMinYMin meet"
                />
              </g>
              {forkliftInside && (
                <g>
                  <rect x="-66" y="-26" width="112" height="46" rx="2" fill="none" stroke="#FBB900" strokeWidth="2" strokeDasharray="4 2" />
                  <rect x="-66" y="-44" width="124" height="15" rx="2" fill="#111419" stroke="#FBB900" strokeWidth="1" />
                  <text x="-61" y="-33.5" fill="#FBB900" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                    LOCKED · 14 KM/H
                  </text>
                </g>
              )}
            </g>

            <image href="/assets/trailer-top-rear.png" x={trailerX - 14} y={baseY - 3} width={trailerW + 28} height="126" preserveAspectRatio="xMidYMin meet" />
            {forkliftInside && params.ebsIdentify !== 'non-ebs' && (
              <>
                <rect x={trailerX + 4} y={baseY - 2} width="22" height="5" rx="1" fill="#FF3B3E" />
                <rect x={trailerX + trailerW - 26} y={baseY - 2} width="22" height="5" rx="1" fill="#FF3B3E" />
              </>
            )}
            <rect x={trailerX + trailerW / 2 - 6} y={baseY - 4} width="12" height="6" rx="1" fill="#FBB900" stroke="#111419" strokeWidth="1.2" />

            <g transform="translate(460, 342)">
              <rect
                x="0"
                y="0"
                width="174"
                height="54"
                rx="3"
                fill={forkliftInside ? 'rgba(0,134,201,0.12)' : 'var(--bg-surface)'}
                stroke={forkliftInside ? 'var(--signal-blue)' : 'var(--border)'}
                strokeWidth="1.5"
              />
              <text x="12" y="19" fill="var(--ink-muted)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                {forkliftInside ? 'EMERGENCY STOP FIRED' : 'P_EMERGE THRESHOLD'}
              </text>
              <text x="12" y="40" fill={forkliftInside ? 'var(--signal-blue)' : 'var(--ink-primary)'} fontSize="15.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {params.emergencyBrakePressureBar.toFixed(1)} bar
              </text>
            </g>
          </svg>
        </div>
        )}

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 font-mono-tech text-[10.5px] text-[var(--ink-muted)]"
          style={{ borderColor: 'var(--border)' }}
        >
          <span>DOPPLER VELOCITY FILTER: MOVING OBJECTS &gt; 3 KM/H TRIGGER EMERGENCY BRAKING</span>
          <span>RESIZE THE BLUE ZONE TO CHANGE WHEN FORKLIFTS TRIGGER STOP</span>
        </div>
      </div>
    </div>
  );
};
