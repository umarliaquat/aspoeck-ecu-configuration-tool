import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Box, Image as ImageIcon, X } from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { NumericField, ToggleSwitch } from '../components/Controls';
import { Trailer3DViewer } from '../components/Trailer3DViewer';
import { PRESET_PARAMETERS } from '../types/ecu';

export const SensorStaticOffsetScreen: React.FC = () => {
  const { params, theme, updateParam, accessMode, dirtyFields, validationIssues } = useEcu();
  const [viewMode, setViewMode] = useState<'real' | '3d'>('real');
  const [showInfo, setShowInfo] = useState(true);

  const issueFor = (field: keyof typeof params) =>
    validationIssues.find((i) => i.field === field);

  const effectiveOffset = params.staticOffsetEnabled
    ? Math.min(150, Math.max(0, params.staticOffsetCm))
    : 0;
  // Caliper span mapped cleanly over the real bumper-to-sensor zoom render
  const setbackPx = (effectiveOffset / 150) * 95;

  const exampleRawRadarCm = 100 + params.staticOffsetCm;
  const reportedDistCm = params.staticOffsetEnabled
    ? exampleRawRadarCm - params.staticOffsetCm
    : exampleRawRadarCm;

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
                Why this matters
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
              To protect the radar from getting crushed, it is mounted{' '}
              <strong className="text-[#111827]">recessed underneath the trailer</strong> behind the
              rubber bumper. Static Offset tells the ECU how deep it is tucked in so{' '}
              <strong className="text-[#111827]">0 cm means the bumper—not the sensor</strong>.
            </p>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              Longitudinal Setback (X-Axis)
            </span>
            <ToggleSwitch
              checked={params.staticOffsetEnabled}
              onChange={(checked) => updateParam('staticOffsetEnabled', checked)}
              labelOn="ON"
              labelOff="OFF"
            />
          </div>

          <NumericField
            label="Static Offset"
            value={params.staticOffsetCm}
            unit="cm"
            min={0}
            max={150}
            step={1}
            presetValue={PRESET_PARAMETERS.staticOffsetCm}
            disabled={!params.staticOffsetEnabled}
            isDirty={dirtyFields.includes('staticOffsetCm')}
            issue={issueFor('staticOffsetCm')}
            tooltip="Distance the radar sensor is recessed inward from the outermost rear rubber dock buffer."
            onChange={(val) => updateParam('staticOffsetCm', val)}
          />

          <div
            className="rounded-[3px] border p-3.5 space-y-2"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: params.staticOffsetEnabled ? 'var(--signal-green)' : 'var(--signal-amber)'
            }}
          >
            <div className="flex items-center gap-1.5 font-mono-tech text-[10.5px] font-bold">
              {params.staticOffsetEnabled ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--signal-green)]" />
                  <span style={{ color: 'var(--signal-green)' }}>BUMPER-ACCURATE READING</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-[var(--signal-amber)]" />
                  <span style={{ color: 'var(--signal-amber)' }}>UNCOMPENSATED OFFSET</span>
                </>
              )}
            </div>
            <div className="grid grid-cols-2 gap-y-1 font-mono-tech text-[11.5px]">
              <span className="text-[var(--ink-secondary)]">Raw radar echo:</span>
              <span className="text-right font-semibold text-[var(--ink-primary)]">
                {exampleRawRadarCm} cm
              </span>
              <span className="text-[var(--ink-secondary)]">Subtracted offset:</span>
              <span className="text-right font-semibold text-[var(--signal-amber)]">
                -{effectiveOffset} cm
              </span>
              <span className="text-[var(--ink-secondary)]">ECU reports to dock:</span>
              <span className="text-right font-bold text-[var(--ink-primary)]">
                {reportedDistCm} cm
              </span>
            </div>
          </div>
        </div>

        {accessMode === 'expert' && (
          <div
            className="space-y-4 rounded-[3px] border p-3.5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--brand-yellow-border)'
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--ink-primary)]">
                Dynamic Offset (Expert)
              </span>
              <ToggleSwitch
                checked={params.dynamicOffsetEnabled}
                onChange={(checked) => updateParam('dynamicOffsetEnabled', checked)}
              />
            </div>

            <NumericField
              label="Dynamic Offset"
              value={params.dynamicOffsetCm}
              unit="cm"
              min={0}
              max={100}
              step={1}
              presetValue={PRESET_PARAMETERS.dynamicOffsetCm}
              disabled={!params.dynamicOffsetEnabled}
              onChange={(val) => updateParam('dynamicOffsetCm', val)}
            />

            <NumericField
              label="Linear Measurement"
              value={params.linearMeasurementCmPerV}
              unit="cm/V"
              min={5}
              max={150}
              step={1}
              presetValue={PRESET_PARAMETERS.linearMeasurementCmPerV}
              disabled={!params.dynamicOffsetEnabled}
              onChange={(val) => updateParam('linearMeasurementCmPerV', val)}
            />
          </div>
        )}
      </div>

      {/* Right Viewport: Real Photorealistic Figma Side & Zoom Renders (Default) + Optional 3D Orbit */}
      <div className="relative flex flex-1 flex-col justify-between cad-grid p-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <span className="font-mono-tech text-[10.5px] text-[var(--ink-muted)]">
            LONGITUDINAL RECESS · COMPENSATION:{' '}
            <strong className="text-[var(--ink-primary)]">
              {params.staticOffsetEnabled ? `${effectiveOffset} CM` : 'BYPASSED (0 CM)'}
            </strong>
          </span>

          <div
            className="inline-flex items-center rounded-[3px] border p-0.5"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              onClick={() => setViewMode('real')}
              className="inline-flex items-center gap-1 rounded-[2px] px-2.5 py-1 font-mono-tech text-[10.5px] font-semibold"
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
              className="inline-flex items-center gap-1 rounded-[2px] px-2.5 py-1 font-mono-tech text-[10.5px] font-semibold"
              style={{
                backgroundColor: viewMode === '3d' ? 'var(--brand-yellow)' : 'transparent',
                color: viewMode === '3d' ? '#111419' : 'var(--ink-secondary)'
              }}
            >
              <Box className="h-3 w-3" />
              <span>3D Orbit</span>
            </button>
          </div>
        </div>

        {viewMode === '3d' ? (
          <div className="flex-1 min-h-0">
            <Trailer3DViewer
              params={params}
              theme={theme}
              defaultCamera="under"
              showDock
              dockDistanceCm={160}
              ebsArmed={params.ebsIdentify !== 'non-ebs'}
            />
          </div>
        ) : (
          <div className="my-auto grid grid-cols-1 xl:grid-cols-[340px_1fr] items-center gap-6 py-4 max-w-[1060px] mx-auto w-full">
            {/* Real Figma Magnified Bumper/Sensor Render inside Circular Lens + Live Caliper */}
            <div className="flex flex-col items-center">
              <div className="mb-2 font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[var(--ink-muted)]">
                DETAIL A · REAL BUMPER RECESS (×3.5)
              </div>

              <svg viewBox="0 0 320 330" className="w-[300px] sm:w-[320px] h-auto select-none">
                <defs>
                  <clipPath id="zoomLensClipReal">
                    <circle cx="160" cy="145" r="126" />
                  </clipPath>
                  <marker id="arr-sw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="currentColor" />
                  </marker>
                </defs>

                <g clipPath="url(#zoomLensClipReal)">
                  <rect x="20" y="10" width="280" height="270" fill="var(--bg-surface)" />
                  {/* Real Photorealistic Figma Zoomed Render */}
                  <image
                    href="/assets/trailer-side-zoom.png"
                    x="22"
                    y="10"
                    width="278"
                    height="278"
                    preserveAspectRatio="xMidYMid meet"
                  />
                  {/* Live Datum Lines overlaid cleanly over the real render */}
                  <line x1="104" y1="115" x2="104" y2="274" stroke="var(--ink-primary)" strokeWidth="1.5" strokeDasharray="4 3" />
                  <line
                    x1={104 + setbackPx}
                    y1="148"
                    x2={104 + setbackPx}
                    y2="274"
                    stroke="#D99300"
                    strokeWidth="1.8"
                  />
                </g>

                <circle cx="160" cy="145" r="126" fill="none" stroke="#FBB900" strokeWidth="2.5" />

                <g color="var(--ink-primary)">
                  <line x1="104" y1="271" x2="104" y2="306" stroke="var(--ink-primary)" strokeWidth="1.4" />
                  <line x1={104 + setbackPx} y1="271" x2={104 + setbackPx} y2="306" stroke="#D99300" strokeWidth="1.6" />
                  {setbackPx > 10 ? (
                    <line
                      x1="107"
                      y1="296"
                      x2={104 + setbackPx - 3}
                      y2="296"
                      stroke="var(--ink-primary)"
                      strokeWidth="1.6"
                      markerStart="url(#arr-sw)"
                      markerEnd="url(#arr-sw)"
                    />
                  ) : (
                    <line x1="92" y1="296" x2="116" y2="296" stroke="var(--ink-primary)" strokeWidth="1.4" />
                  )}

                  <rect
                    x="104"
                    y="306"
                    width="124"
                    height="21"
                    rx="2"
                    fill={params.staticOffsetEnabled ? '#FBB900' : 'var(--bg-elevated)'}
                    stroke="#111419"
                    strokeWidth="1"
                  />
                  <text
                    x="166"
                    y="320"
                    textAnchor="middle"
                    fill={params.staticOffsetEnabled ? '#111419' : 'var(--ink-muted)'}
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {params.staticOffsetEnabled ? `SETBACK: ${effectiveOffset} cm` : 'OFFSET: OFF'}
                  </text>
                </g>
              </svg>
            </div>

            {/* Right: Real OEM Side Profile Trailer Render + Dock Wall Datum */}
            <div className="flex flex-col items-center justify-center">
              <div className="hardware-stage relative flex items-center rounded-[4px] p-5 w-full max-w-[520px]">
                <div
                  className="mr-4 flex h-[280px] w-7 shrink-0 flex-col items-center justify-center rounded-[2px] border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)'
                  }}
                >
                  <span className="-rotate-90 whitespace-nowrap font-mono-tech text-[9.5px] font-bold tracking-widest text-[var(--ink-primary)]">
                    DOCK WALL (0 CM)
                  </span>
                </div>

                <div className="relative flex-1">
                  <img
                    src="/assets/trailer-side.png"
                    alt="Aspöck Semi-Trailer Rear Side Profile"
                    className="w-full h-auto max-h-[320px] object-contain"
                    draggable={false}
                  />
                  <div
                    className="pointer-events-none absolute left-[1%] top-[41%] h-16 w-16 rounded-full border-2 border-[#FBB900]"
                    style={{ backgroundColor: 'rgba(251,185,0,0.16)' }}
                  >
                    <span className="absolute -top-5 left-0 whitespace-nowrap rounded-[2px] bg-[#FBB900] px-1.5 py-0.5 font-mono-tech text-[9.5px] font-bold text-[#111419]">
                      DETAIL A
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 font-mono-tech text-[10.5px] text-[var(--ink-muted)]"
          style={{ borderColor: 'var(--border)' }}
        >
          <span>SLIDE STATIC OFFSET TO CALIBRATE SENSOR RECESS BEHIND THE REAR BUMPER</span>
          <span>COMPENSATION RANGE: 0 – 150 CM</span>
        </div>
      </div>
    </div>
  );
};
