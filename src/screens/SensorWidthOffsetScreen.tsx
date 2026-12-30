import React, { useRef, useState } from 'react';
import { AlignCenterHorizontal, Rotate3d } from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { NumericField } from '../components/Controls';
import { Trailer3DViewer } from '../components/Trailer3DViewer';
import { PRESET_PARAMETERS } from '../types/ecu';

export const SensorWidthOffsetScreen: React.FC = () => {
  const { params, updateParam, dirtyFields, validationIssues } = useEcu();
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);
  const [show3D, setShow3D] = useState(false);

  const issueFor = (field: keyof typeof params) =>
    validationIssues.find((i) => i.field === field);

  const clampedWidth = Math.min(300, Math.max(150, params.trailerWidthCm));
  const clampedAlign = Math.min(clampedWidth - 10, Math.max(10, params.sensorAlignmentCm));
  const rightSpan = Math.max(0, Math.round(clampedWidth - clampedAlign));
  const centerOffset = Math.round(clampedAlign - clampedWidth / 2);
  const isCentered = Math.abs(centerOffset) <= 2;

  const svgW = 720;
  const svgH = 480;
  const baseBodyW = 310;
  const scaleX = 0.8 + ((clampedWidth - 150) / 150) * 0.34;
  const bodyW = baseBodyW * scaleX;
  const bodyX = (svgW - bodyW) / 2;
  const bodyTopY = 58;
  const bodyBottomY = 362;
  const sensorY = 370;
  const groundY = 434;

  const sensorRatio = clampedAlign / clampedWidth;
  const sensorX = bodyX + sensorRatio * bodyW;

  const imgW = bodyW / 0.44;
  const imgH = 408;
  const imgX = bodyX - imgW * 0.285;
  const imgY = 52;

  const updateSensorFromPointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const viewX = ((clientX - rect.left) / rect.width) * svgW;
    const ratio = (viewX - bodyX) / bodyW;
    const cm = Math.round(ratio * clampedWidth);
    const bounded = Math.min(clampedWidth - 10, Math.max(10, cm));
    updateParam('sensorAlignmentCm', bounded);
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F7F8FA] p-6">
      <div className="flex min-h-full w-full flex-col rounded-xl border border-[#E5E7EB] bg-white">
        {/* Clean Full-Width Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECEF] px-7 py-5">
          <div>
            <h1 className="text-[19px] font-semibold tracking-[-0.015em] text-[#111827]">
              Sensor Width Offset (Latitude)
            </h1>
            <p className="mt-1 text-[13px] text-[#6B7280]">
              Set the rear trailer width and drag the yellow radar sensor to match its mounting position.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShow3D((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[12px] font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB]"
          >
            <Rotate3d className="h-3.5 w-3.5 text-[#6B7280]" />
            <span>{show3D ? 'OEM view' : '3D orbit'}</span>
          </button>
        </div>

        {/* Balanced Full-Width 2-Column Content */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 p-7 items-stretch">
          {/* Left Controls */}
          <div className="flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <NumericField
                label="Trailer Width"
                value={params.trailerWidthCm}
                unit="cm"
                min={150}
                max={300}
                step={1}
                presetValue={PRESET_PARAMETERS.trailerWidthCm}
                isDirty={dirtyFields.includes('trailerWidthCm')}
                issue={issueFor('trailerWidthCm')}
                tooltip="Total outer rear width of the trailer body in centimeters."
                onChange={(val) => updateParam('trailerWidthCm', val)}
              />

              <NumericField
                label="Sensor Alignment"
                value={params.sensorAlignmentCm}
                unit="cm"
                min={10}
                max={Math.max(20, params.trailerWidthCm - 10)}
                step={1}
                presetValue={80}
                isDirty={dirtyFields.includes('sensorAlignmentCm')}
                issue={issueFor('sensorAlignmentCm')}
                tooltip="Distance from the left outer edge of the trailer to the radar sensor center."
                onChange={(val) => updateParam('sensorAlignmentCm', val)}
              />

              <button
                type="button"
                onClick={() => updateParam('sensorAlignmentCm', Math.round(params.trailerWidthCm / 2))}
                className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white text-[12.5px] font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB]"
              >
                <AlignCenterHorizontal className="h-3.5 w-3.5 text-[#D99300]" />
                <span>Center sensor ({Math.round(params.trailerWidthCm / 2)} cm)</span>
              </button>

              {/* Quiet Alignment Summary */}
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#EAECEF] bg-[#F9FAFB] p-3 text-center">
                <div>
                  <div className="text-[11px] text-[#6B7280]">Left</div>
                  <div className="mt-0.5 text-[13.5px] font-semibold text-[#111827] tabular-nums">
                    {Math.round(clampedAlign)} cm
                  </div>
                </div>
                <div className="border-x border-[#E5E7EB]">
                  <div className="text-[11px] text-[#6B7280]">Right</div>
                  <div className="mt-0.5 text-[13.5px] font-semibold text-[#111827] tabular-nums">
                    {rightSpan} cm
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6B7280]">Position</div>
                  <div
                    className="mt-0.5 text-[13px] font-semibold"
                    style={{ color: isCentered ? '#15803D' : '#B45309' }}
                  >
                    {isCentered ? 'Central' : `${centerOffset > 0 ? '+' : ''}${centerOffset} cm`}
                  </div>
                </div>
              </div>
            </div>

            {/* Real OEM Sensor Mounting Height Guide */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#EAECEF] bg-[#F9FAFB] p-3.5">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[#FBB900] bg-white">
                <img
                  src="/assets/sensor-module.png"
                  alt="Sensor orientation TOP/DOWN"
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              </div>
              <div>
                <div className="text-[12.5px] font-semibold text-[#111827]">
                  Recommended mounting height
                </div>
                <div className="text-[12.5px] font-semibold text-[#B45309] tabular-nums">
                  50 – 100 cm above ground
                </div>
                <p className="mt-0.5 text-[11.5px] text-[#6B7280]">
                  Mount vertically with cable connector facing down.
                </p>
              </div>
            </div>
          </div>

          {/* Right Interactive Hero Stage */}
          <div
            data-tour="width-cad"
            className="relative flex flex-col justify-between rounded-xl border border-[#EAECEF] bg-[#F8F9FB] p-5 min-h-[460px] overflow-hidden"
          >
            {show3D ? (
              <div className="flex-1 min-h-[420px]">
                <Trailer3DViewer
                  params={params}
                  theme="light"
                  defaultCamera="rear"
                  ebsArmed={params.ebsIdentify !== 'non-ebs'}
                />
              </div>
            ) : (
              <div className="my-auto flex items-center justify-center">
                <svg
                  ref={svgRef}
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className={`h-auto max-h-[500px] w-full max-w-[760px] select-none ${dragging ? 'cursor-grabbing' : ''}`}
                  onPointerMove={(e) => {
                    if (dragging) updateSensorFromPointer(e.clientX);
                  }}
                  onPointerUp={() => setDragging(false)}
                  onPointerLeave={() => setDragging(false)}
                >
                  <defs>
                    <clipPath id="rearTrailerClipV2">
                      <rect x={bodyX - 8} y={bodyTopY - 6} width={bodyW + 16} height="384" />
                    </clipPath>
                    <radialGradient id="radarPulseGrad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#FBB900" stopOpacity="0.32" />
                      <stop offset="70%" stopColor="#FBB900" stopOpacity="0.08" />
                      <stop offset="100%" stopColor="#FBB900" stopOpacity="0" />
                    </radialGradient>
                    <marker id="arr-v2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#374151" />
                    </marker>
                    <marker id="arr-v2-y" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#D97706" />
                    </marker>
                  </defs>

                  {/* Ground line */}
                  <line x1="48" y1={groundY} x2={svgW - 48} y2={groundY} stroke="#D1D5DB" strokeWidth="1.2" strokeDasharray="5 4" />

                  {/* Real Photorealistic Figma Rear Trailer Render (Blended cleanly via mix-blend-multiply) */}
                  <g clipPath="url(#rearTrailerClipV2)" style={{ mixBlendMode: 'multiply' }}>
                    <image
                      href="/assets/trailer-rear.png"
                      x={imgX}
                      y={imgY}
                      width={imgW}
                      height={imgH}
                      preserveAspectRatio="none"
                    />
                  </g>

                  {/* Live Animated Radar Pulse Halo behind Sensor */}
                  <circle cx={sensorX} cy={sensorY} r="44" fill="url(#radarPulseGrad)">
                    <animate attributeName="r" values="24;48;24" dur="2.6s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.9;0.25;0.9" dur="2.6s" repeatCount="indefinite" />
                  </circle>

                  {/* Mounting Guide Track */}
                  <line
                    x1={bodyX + 14}
                    y1={sensorY}
                    x2={bodyX + bodyW - 14}
                    y2={sensorY}
                    stroke="#FBB900"
                    strokeOpacity="0.55"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />

                  {/* Directly Draggable Yellow Sensor Handle */}
                  <g
                    className="cursor-grab active:cursor-grabbing"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDragging(true);
                      updateSensorFromPointer(e.clientX);
                    }}
                  >
                    <rect x={sensorX - 28} y={sensorY - 24} width="56" height="48" fill="transparent" />
                    <rect
                      x={sensorX - 11}
                      y={sensorY - 7.5}
                      width="22"
                      height="15"
                      rx="3"
                      fill="#FBB900"
                      stroke="#111827"
                      strokeWidth="1.6"
                    />
                    <circle cx={sensorX} cy={sensorY} r="2.2" fill="#111827" />
                  </g>

                  {/* Top Width Dimension */}
                  <g>
                    <line x1={bodyX} y1={bodyTopY} x2={bodyX} y2="18" stroke="#9CA3AF" strokeWidth="1" />
                    <line x1={bodyX + bodyW} y1={bodyTopY} x2={bodyX + bodyW} y2="18" stroke="#9CA3AF" strokeWidth="1" />
                    <line x1={bodyX + 4} y1="28" x2={bodyX + bodyW - 4} y2="28" stroke="#374151" strokeWidth="1.3" markerStart="url(#arr-v2)" markerEnd="url(#arr-v2)" />
                    <rect x={svgW / 2 - 58} y="16" width="116" height="24" rx="6" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
                    <text x={svgW / 2} y="32" textAnchor="middle" fill="#111827" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">
                      {params.trailerWidthCm} cm
                    </text>
                  </g>

                  {/* Left Alignment Dimension */}
                  <g>
                    <line x1={bodyX} y1={bodyBottomY} x2={bodyX} y2="232" stroke="#D97706" strokeWidth="1" strokeDasharray="3 2" />
                    <line x1={sensorX} y1={sensorY - 12} x2={sensorX} y2="232" stroke="#D97706" strokeWidth="1.4" />
                    <line x1={bodyX + 3} y1="246" x2={sensorX - 3} y2="246" stroke="#D97706" strokeWidth="1.6" markerStart="url(#arr-v2-y)" markerEnd="url(#arr-v2-y)" />

                    <rect x={Math.max(18, bodyX - 118)} y="233" width="104" height="26" rx="6" fill="#FBB900" />
                    <text x={Math.max(18, bodyX - 118) + 52} y="250" textAnchor="middle" fill="#111827" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">
                      {params.sensorAlignmentCm} cm
                    </text>
                  </g>

                  {/* Right Recommended Mounting Height */}
                  <g>
                    <line x1={sensorX + 16} y1={sensorY} x2={bodyX + bodyW + 64} y2={sensorY} stroke="#9CA3AF" strokeWidth="1" strokeDasharray="3 3" />
                    <line x1={bodyX + bodyW + 52} y1={sensorY + 4} x2={bodyX + bodyW + 52} y2={groundY - 4} stroke="#4B5563" strokeWidth="1.2" markerStart="url(#arr-v2)" markerEnd="url(#arr-v2)" />
                    <text x={bodyX + bodyW + 62} y={(sensorY + groundY) / 2 - 2} fill="#111827" fontSize="11.5" fontWeight="600" fontFamily="Inter, sans-serif">
                      50–100 cm
                    </text>
                    <text x={bodyX + bodyW + 62} y={(sensorY + groundY) / 2 + 13} fill="#6B7280" fontSize="10.5" fontFamily="Inter, sans-serif">
                      Mounting height
                    </text>
                  </g>
                </svg>
              </div>
            )}

            {/* Quiet bottom caption */}
            <div className="mt-2 flex items-center justify-between text-[12px] text-[#6B7280]">
              <span>
                {show3D
                  ? 'Drag to orbit 360° around the trailer'
                  : 'Tip: Drag the yellow radar sensor left or right directly on the bumper'}
              </span>
              <span className="tabular-nums font-medium text-[#111827]">
                {params.trailerWidthCm} cm × {params.sensorAlignmentCm} cm
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
