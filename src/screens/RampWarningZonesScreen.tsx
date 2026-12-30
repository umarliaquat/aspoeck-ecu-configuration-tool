import React, { useState, useEffect } from 'react';
import { Play, Pause, Box, Image as ImageIcon, X } from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { NumericField, TrailerBrakeSymbol } from '../components/Controls';
import { Trailer3DViewer } from '../components/Trailer3DViewer';
import { PRESET_PARAMETERS } from '../types/ecu';

export const RampWarningZonesScreen: React.FC = () => {
  const { params, theme, updateParam, dirtyFields, validationIssues } = useEcu();
  const [previewActive, setPreviewActive] = useState(false);
  const [previewDistCm, setPreviewDistCm] = useState(340);
  const [viewMode, setViewMode] = useState<'real' | '3d'>('real');
  const [showInfo, setShowInfo] = useState(true);

  useEffect(() => {
    if (!previewActive) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPreviewDistCm((d) => {
        const next = d - dt * 75;
        return next < 25 ? 360 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [previewActive]);

  const issueFor = (field: keyof typeof params) =>
    validationIssues.find((i) => i.field === field);

  const maxScaleCm = Math.max(360, params.warningZoneGreenCm + 40);
  const zoneAreaH = 268;
  const toPx = (cm: number) => Math.max(12, Math.min(zoneAreaH, (cm / maxScaleCm) * zoneAreaH));

  const redH = toPx(params.warningZoneRedCm);
  const yellowH = Math.max(redH + 14, toPx(params.warningZoneYellowCm));
  const greenH = Math.max(yellowH + 14, toPx(params.warningZoneGreenCm));

  const baseY = 308;
  const zoneW = 240;
  const zoneX = 190;

  const previewZone = !previewActive
    ? null
    : previewDistCm <= params.warningZoneRedCm
      ? 'RED'
      : previewDistCm <= params.warningZoneYellowCm
        ? 'YELLOW'
        : previewDistCm <= params.warningZoneGreenCm
          ? 'GREEN'
          : 'CLEAR';

  const previewWallY = baseY - toPx(Math.min(maxScaleCm, previewDistCm));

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
              Set the 3 staged stopping distances behind the trailer:{' '}
              <strong className="text-[#111827]">Green</strong> warns the driver,{' '}
              <strong className="text-[#111827]">Yellow</strong> gently slows the trailer (
              <code>P_LOW</code>), and <strong className="text-[#111827]">Red</strong> applies firm
              braking (<code>P_HIGH</code>) to stop before the dock.
            </p>
          </div>
        )}

        <div className="space-y-4">
          <div className="font-mono-tech text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            Distance Warning Zones
          </div>

          <NumericField
            label="Warning Zone Green"
            accentColor="#249456"
            value={params.warningZoneGreenCm}
            unit="cm"
            min={100}
            max={500}
            step={5}
            presetValue={PRESET_PARAMETERS.warningZoneGreenCm}
            isDirty={dirtyFields.includes('warningZoneGreenCm')}
            issue={issueFor('warningZoneGreenCm')}
            tooltip="Outer ramp approach detection boundary."
            onChange={(val) => updateParam('warningZoneGreenCm', val)}
          />

          <NumericField
            label="Warning Zone Yellow"
            accentColor="#FBB900"
            value={params.warningZoneYellowCm}
            unit="cm"
            min={40}
            max={400}
            step={5}
            presetValue={PRESET_PARAMETERS.warningZoneYellowCm}
            isDirty={dirtyFields.includes('warningZoneYellowCm')}
            issue={issueFor('warningZoneYellowCm')}
            tooltip="Intermediate slowdown threshold. Triggers Low Brake Pressure (P_LOW)."
            onChange={(val) => updateParam('warningZoneYellowCm', val)}
          />

          <NumericField
            label="Warning Zone Red"
            accentColor="#D9383A"
            value={params.warningZoneRedCm}
            unit="cm"
            min={20}
            max={250}
            step={5}
            presetValue={PRESET_PARAMETERS.warningZoneRedCm}
            isDirty={dirtyFields.includes('warningZoneRedCm')}
            issue={issueFor('warningZoneRedCm')}
            tooltip="Critical dock-stop boundary. Applies High Brake Pressure (P_HIGH)."
            onChange={(val) => updateParam('warningZoneRedCm', val)}
          />
        </div>

        <div className="space-y-4 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="font-mono-tech text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            Trailer EBS Brake Pressure
          </div>

          <div className="flex items-start gap-3">
            <div className="pt-5 text-[var(--ink-primary)]">
              <TrailerBrakeSymbol variant="low" active={previewZone === 'YELLOW'} size={44} />
            </div>
            <div className="flex-1 min-w-0">
              <NumericField
                label="Low Brake Pressure"
                accentColor="#FBB900"
                value={params.lowBrakePressureBar}
                unit="bar"
                min={0.1}
                max={4.0}
                step={0.1}
                presetValue={PRESET_PARAMETERS.lowBrakePressureBar}
                isDirty={dirtyFields.includes('lowBrakePressureBar')}
                issue={issueFor('lowBrakePressureBar')}
                tooltip="Gentle deceleration brake pressure requested upon entering Warning Zone Yellow."
                onChange={(val) => updateParam('lowBrakePressureBar', val)}
              />
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="pt-5 text-[var(--ink-primary)]">
              <TrailerBrakeSymbol variant="high" active={previewZone === 'RED'} size={44} />
            </div>
            <div className="flex-1 min-w-0">
              <NumericField
                label="High Brake Pressure"
                accentColor="#D9383A"
                value={params.highBrakePressureBar}
                unit="bar"
                min={0.2}
                max={6.0}
                step={0.1}
                presetValue={PRESET_PARAMETERS.highBrakePressureBar}
                isDirty={dirtyFields.includes('highBrakePressureBar')}
                issue={issueFor('highBrakePressureBar')}
                tooltip="Firm ramp-stop brake pressure applied upon entering Warning Zone Red."
                onChange={(val) => updateParam('highBrakePressureBar', val)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Right Unified 3D / 2D Top-Down Radar Viewport */}
      <div
        data-tour="zones-cad"
        className="relative flex flex-1 flex-col justify-between cad-grid p-4 overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <span className="font-mono-tech text-[10.5px] text-[var(--ink-muted)]">
            RAMP DETECTION ENVELOPE · G: {params.warningZoneGreenCm} · Y:{' '}
            {params.warningZoneYellowCm} · R: {params.warningZoneRedCm} CM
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
                setPreviewDistCm(350);
                setPreviewActive((p) => !p);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-[3px] px-3 text-[12px] font-bold transition-colors"
              style={{
                backgroundColor: previewActive ? '#111419' : 'var(--brand-yellow)',
                color: previewActive ? '#FBB900' : '#111419'
              }}
            >
              {previewActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              <span>
                {previewActive ? `Stop (${Math.round(previewDistCm)} cm)` : 'Preview Dock Approach'}
              </span>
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
              showDock={previewActive}
              dockDistanceCm={previewDistCm}
              brakingActive={previewZone === 'YELLOW' || previewZone === 'RED'}
              ebsArmed={params.ebsIdentify !== 'non-ebs'}
              activeZone={previewZone}
            />
          </div>
        ) : (
        <div className="my-auto flex items-center justify-center">
          <svg viewBox="0 0 650 450" className="h-auto w-full max-w-[740px] select-none">
            <defs>
              <marker id="arr-zw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="currentColor" />
              </marker>
              <pattern id="miniHazard" width="12" height="12" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                <rect width="6" height="12" fill="#FBB900" />
                <rect x="6" width="6" height="12" fill="#111419" />
              </pattern>
            </defs>

            <g color="var(--ink-primary)">
              <text x={zoneX + zoneW / 2} y="16" textAnchor="middle" fill="var(--ink-primary)" fontSize="12" fontWeight="700" fontFamily="IBM Plex Sans, sans-serif">
                Detection Zone
              </text>
              <text x={zoneX + zoneW / 2} y="31" textAnchor="middle" fill="var(--ink-muted)" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
                Trailer Width: {params.trailerWidthCm} cm
              </text>
              <line
                x1={zoneX}
                y1={baseY - greenH - 12}
                x2={zoneX + zoneW}
                y2={baseY - greenH - 12}
                stroke="var(--ink-primary)"
                strokeWidth="1.4"
                markerStart="url(#arr-zw)"
                markerEnd="url(#arr-zw)"
              />
            </g>

            {/* GREEN ZONE */}
            <rect
              x={zoneX}
              y={baseY - greenH}
              width={zoneW}
              height={greenH - yellowH}
              fill={previewZone === 'GREEN' ? 'rgba(36, 148, 86, 0.90)' : 'rgba(36, 148, 86, 0.72)'}
              stroke="#1E874B"
              strokeWidth={previewZone === 'GREEN' ? '2.2' : '1.2'}
            />
            <text x={zoneX + zoneW / 2} y={baseY - yellowH - (greenH - yellowH) / 2 + 4} textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              GREEN · {params.warningZoneGreenCm} cm
            </text>

            {/* YELLOW ZONE */}
            <rect
              x={zoneX}
              y={baseY - yellowH}
              width={zoneW}
              height={yellowH - redH}
              fill={previewZone === 'YELLOW' ? 'rgba(251, 185, 0, 0.95)' : 'rgba(251, 185, 0, 0.80)'}
              stroke="#D99300"
              strokeWidth={previewZone === 'YELLOW' ? '2.2' : '1.2'}
            />
            <text x={zoneX + zoneW / 2} y={baseY - redH - (yellowH - redH) / 2 + 4} textAnchor="middle" fill="#111419" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              YELLOW · {params.warningZoneYellowCm} cm
            </text>

            {/* RED ZONE */}
            <rect
              x={zoneX}
              y={baseY - redH}
              width={zoneW}
              height={redH}
              fill={previewZone === 'RED' ? 'rgba(217, 56, 58, 0.96)' : 'rgba(217, 56, 58, 0.82)'}
              stroke="#B82426"
              strokeWidth={previewZone === 'RED' ? '2.2' : '1.2'}
            />
            <text x={zoneX + zoneW / 2} y={baseY - redH / 2 + 4} textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              RED · {params.warningZoneRedCm} cm
            </text>

            {/* Moving Dock Wall Preview */}
            {previewActive && (
              <g transform={`translate(0, ${previewWallY})`}>
                <rect x={zoneX - 24} y="-12" width={zoneW + 48} height="12" fill="url(#miniHazard)" stroke="#111419" strokeWidth="1" />
                <rect x={zoneX + zoneW / 2 - 46} y="-28" width="92" height="15" rx="2" fill="#111419" stroke="#FBB900" strokeWidth="1" />
                <text x={zoneX + zoneW / 2} y="-17.5" textAnchor="middle" fill="#FBB900" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                  DOCK · {Math.round(previewDistCm)} cm
                </text>
              </g>
            )}

            {/* LEFT DIMENSION BRACKETS */}
            <g color="var(--ink-secondary)">
              <line x1="48" y1={baseY} x2={zoneX} y2={baseY} stroke="var(--ink-muted)" strokeWidth="1" />

              <line x1="58" y1={baseY - greenH} x2={zoneX} y2={baseY - greenH} stroke="var(--ink-muted)" strokeWidth="1" strokeDasharray="3 2" />
              <line x1="66" y1={baseY - greenH + 3} x2="66" y2={baseY - 3} stroke="var(--signal-green)" strokeWidth="1.6" markerStart="url(#arr-zw)" markerEnd="url(#arr-zw)" />
              <text x="58" y={baseY - greenH / 2} textAnchor="end" fill="var(--signal-green)" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {params.warningZoneGreenCm}
              </text>

              <line x1="108" y1={baseY - yellowH} x2={zoneX} y2={baseY - yellowH} stroke="var(--ink-muted)" strokeWidth="1" strokeDasharray="3 2" />
              <line x1="116" y1={baseY - yellowH + 3} x2="116" y2={baseY - 3} stroke="var(--signal-amber)" strokeWidth="1.6" markerStart="url(#arr-zw)" markerEnd="url(#arr-zw)" />
              <text x="108" y={baseY - yellowH / 2} textAnchor="end" fill="var(--signal-amber)" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {params.warningZoneYellowCm}
              </text>

              <line x1="154" y1={baseY - redH} x2={zoneX} y2={baseY - redH} stroke="var(--ink-muted)" strokeWidth="1" strokeDasharray="3 2" />
              <line x1="162" y1={baseY - redH + 3} x2="162" y2={baseY - 3} stroke="var(--signal-red)" strokeWidth="1.6" markerStart="url(#arr-zw)" markerEnd="url(#arr-zw)" />
              <text x="154" y={baseY - redH / 2 + 3} textAnchor="end" fill="var(--signal-red)" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {params.warningZoneRedCm}
              </text>
            </g>

            {/* RIGHT BRAKE STAGE CALLOUTS */}
            <g>
              <line x1={zoneX + zoneW} y1={baseY - redH - (yellowH - redH) / 2} x2={zoneX + zoneW + 32} y2={baseY - redH - (yellowH - redH) / 2} stroke="var(--signal-amber)" strokeWidth="1.5" strokeDasharray="3 2" />
              <rect
                x={zoneX + zoneW + 32}
                y={baseY - redH - (yellowH - redH) / 2 - 22}
                width="168"
                height="44"
                rx="3"
                fill={previewZone === 'YELLOW' ? 'var(--brand-yellow-tint)' : 'var(--bg-surface)'}
                stroke="var(--signal-amber)"
                strokeWidth={previewZone === 'YELLOW' ? '2' : '1.3'}
              />
              <text x={zoneX + zoneW + 44} y={baseY - redH - (yellowH - redH) / 2 - 5} fill="var(--ink-muted)" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                EBS STAGE 1 · P_LOW
              </text>
              <text x={zoneX + zoneW + 44} y={baseY - redH - (yellowH - redH) / 2 + 12} fill="var(--ink-primary)" fontSize="14" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {params.lowBrakePressureBar.toFixed(1)} bar
              </text>

              <line x1={zoneX + zoneW} y1={baseY - redH / 2} x2={zoneX + zoneW + 32} y2={baseY - redH / 2} stroke="var(--signal-red)" strokeWidth="1.5" strokeDasharray="3 2" />
              <rect
                x={zoneX + zoneW + 32}
                y={baseY - redH / 2 - 22}
                width="168"
                height="44"
                rx="3"
                fill={previewZone === 'RED' ? 'rgba(207,46,50,0.12)' : 'var(--bg-surface)'}
                stroke="var(--signal-red)"
                strokeWidth={previewZone === 'RED' ? '2' : '1.3'}
              />
              <text x={zoneX + zoneW + 44} y={baseY - redH / 2 - 5} fill="var(--ink-muted)" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                EBS STAGE 2 · P_HIGH
              </text>
              <text x={zoneX + zoneW + 44} y={baseY - redH / 2 + 12} fill="var(--ink-primary)" fontSize="14" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {params.highBrakePressureBar.toFixed(1)} bar
              </text>
            </g>

            {/* REAL OEM TOP-DOWN TRAILER REAR */}
            <image href="/assets/trailer-top-rear.png" x={zoneX - 18} y={baseY - 4} width={zoneW + 36} height="140" preserveAspectRatio="xMidYMin meet" />
            {(previewZone === 'YELLOW' || previewZone === 'RED') && (
              <>
                <rect x={zoneX + 6} y={baseY - 2} width="26" height="5" rx="1" fill="#FF3B3E" />
                <rect x={zoneX + zoneW - 32} y={baseY - 2} width="26" height="5" rx="1" fill="#FF3B3E" />
              </>
            )}
            <rect
              x={zoneX + (params.sensorAlignmentCm / Math.max(150, params.trailerWidthCm)) * zoneW - 6}
              y={baseY - 4}
              width="12"
              height="6"
              rx="1"
              fill="#FBB900"
              stroke="#111419"
              strokeWidth="1.2"
            />
          </svg>
        </div>
        )}

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 font-mono-tech text-[10.5px] text-[var(--ink-muted)]"
          style={{ borderColor: 'var(--border)' }}
        >
          <span>CLICK &quot;PREVIEW DOCK APPROACH&quot; TO WATCH YOUR BRAKE STAGES TRIGGER</span>
          <span>RULE: GREEN &gt; YELLOW &gt; RED · P_HIGH &gt; P_LOW</span>
        </div>
      </div>
    </div>
  );
};
