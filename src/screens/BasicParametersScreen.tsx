import React, { useState } from 'react';
import { Zap, Rotate3d } from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { NumericField, SelectField, TrailerBrakeSymbol } from '../components/Controls';
import { Trailer3DViewer } from '../components/Trailer3DViewer';
import { PRESET_PARAMETERS } from '../types/ecu';

export const BasicParametersScreen: React.FC = () => {
  const {
    params,
    device,
    updateParam,
    accessMode,
    dirtyFields,
    validationIssues,
    pushCanFrame,
    notify
  } = useEcu();
  const [pulseActive, setPulseActive] = useState(false);
  const [show3D, setShow3D] = useState(false);

  const issueFor = (field: keyof typeof params) =>
    validationIssues.find((i) => i.field === field);

  const ebsActive = params.ebsIdentify !== 'non-ebs';

  const handleTestPulse = () => {
    setPulseActive(true);
    pushCanFrame({
      arbId: '0x0CFF51E5',
      direction: 'TX',
      dlc: 8,
      data: ebsActive ? '01 05 00 00 00 00 00 A1' : '00 00 00 00 00 00 00 A0',
      meaning: ebsActive ? 'EBS Test Pulse OK (0.5 bar)' : 'Radar Test (EBS Bypassed)'
    });
    notify(
      ebsActive ? 'success' : 'warning',
      ebsActive
        ? 'Brake test signal acknowledged by trailer EBS (0.5 bar).'
        : 'Signal sent — EBS braking is currently turned off.'
    );
    window.setTimeout(() => setPulseActive(false), 1800);
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F7F8FA] p-6">
      <div className="flex min-h-full w-full flex-col rounded-xl border border-[#E5E7EB] bg-white">
        {/* Clean Full-Width Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECEF] px-7 py-5">
          <div>
            <h1 className="text-[19px] font-semibold tracking-[-0.015em] text-[#111827]">
              Basic Parameters
            </h1>
            <p className="mt-1 text-[13px] text-[#6B7280]">
              Configure CAN bus termination and automatic trailer EBS braking.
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

        {/* Full-Width Balanced 2-Column Content */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 p-7 items-stretch">
          {/* Left Column: Top-aligned controls + clean hardware summary */}
          <div data-tour="basic-controls" className="flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <SelectField
                label="CAN Termination"
                value={params.canTermination}
                isDirty={dirtyFields.includes('canTermination')}
                tooltip="Enable internal 120 Ω resistor when this ECU sits at the end of the trailer CAN trunk."
                options={[
                  { value: 'non-termination', label: 'Non Termination' },
                  { value: 'termination-120', label: '120 Ω Termination' }
                ]}
                onChange={(val) => updateParam('canTermination', val)}
              />

              <SelectField
                label="EBS Identify"
                value={params.ebsIdentify}
                isDirty={dirtyFields.includes('ebsIdentify')}
                issue={issueFor('ebsIdentify')}
                tooltip="Allows the ECU to automatically apply trailer air brakes when reversing near a dock or forklift."
                options={[
                  { value: 'ebs-iso11992', label: 'ISO 11992 EBS Active' },
                  { value: 'ebs-wabco-knorr', label: 'WABCO / Knorr-Bremse EBS' },
                  { value: 'non-ebs', label: 'Non EBS Activation' }
                ]}
                onChange={(val) => updateParam('ebsIdentify', val)}
              />

              {accessMode === 'expert' && (
                <div className="space-y-4 border-t border-[#EAECEF] pt-4">
                  <NumericField
                    label="Brake Pressure Release Time"
                    value={params.brakeReleaseTimeSec}
                    unit="sec"
                    min={1}
                    max={15}
                    step={0.5}
                    presetValue={PRESET_PARAMETERS.brakeReleaseTimeSec}
                    isDirty={dirtyFields.includes('brakeReleaseTimeSec')}
                    onChange={(val) => updateParam('brakeReleaseTimeSec', val)}
                  />
                  <SelectField
                    label="Buzzer Alert"
                    value={params.buzzerAlert}
                    isDirty={dirtyFields.includes('buzzerAlert')}
                    options={[
                      { value: 'crosstraffic-only', label: 'Alert Crosstraffic Detection' },
                      { value: 'all-warning-zones', label: 'All Warning Zones' },
                      { value: 'muted', label: 'Muted' }
                    ]}
                    onChange={(val) => updateParam('buzzerAlert', val)}
                  />
                </div>
              )}

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleTestPulse}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-4 text-[12.5px] font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
                >
                  <Zap
                    className={`h-3.5 w-3.5 ${pulseActive ? 'text-[#FBB900] fill-[#FBB900]' : 'text-[#6B7280]'}`}
                  />
                  <span>{pulseActive ? 'Brake pulse active (0.5 bar)' : 'Test EBS signal'}</span>
                </button>
              </div>
            </div>

            {/* Quiet ECU Bus Readout */}
            <div className="rounded-xl border border-[#EAECEF] bg-[#F9FAFB] p-4 space-y-2 text-[12px]">
              <div className="font-medium text-[#111827]">Connected ECU Interface</div>
              <div className="grid grid-cols-2 gap-y-1.5 text-[#6B7280]">
                <span>Bus protocol</span>
                <span className="text-right font-medium text-[#111827]">ISO 11992-2</span>
                <span>Baud rate</span>
                <span className="text-right font-medium text-[#111827] tabular-nums">
                  {device.baudRate} bps
                </span>
                <span>Supply voltage</span>
                <span className="text-right font-medium text-[#111827] tabular-nums">
                  {device.voltageV.toFixed(1)} V DC
                </span>
              </div>
            </div>
          </div>

          {/* Right: Full-scale Uncropped Real Aspöck Trailer Render + Live Brake Pulse */}
          <div className="flex flex-col items-center justify-between rounded-xl border border-[#EAECEF] bg-[#F8F9FB] p-6 min-h-[460px]">
            {show3D ? (
              <div className="w-full flex-1 min-h-[380px]">
                <Trailer3DViewer
                  params={params}
                  theme="light"
                  defaultCamera="quarter"
                  brakingActive={pulseActive && ebsActive}
                  ebsArmed={ebsActive}
                />
              </div>
            ) : (
              <div className="relative my-auto flex w-full items-center justify-center py-2">
                <div className="relative inline-flex items-center justify-center">
                  {/* Full uncropped rear wheel + full bumper + full cargo body (only static speaker & EBS icon masked out) */}
                  <img
                    src="/assets/trailer-quarter.png"
                    alt="Aspöck Semi-Trailer"
                    className="max-h-[440px] w-auto object-contain select-none mix-blend-multiply"
                    style={{
                      clipPath:
                        'polygon(22% 0%, 100% 0%, 100% 96%, 65% 96%, 65% 78%, 45% 78%, 45% 88%, 22% 88%)',
                      transform: 'translateX(-8%)'
                    }}
                    draggable={false}
                  />

                  {/* Interactive Brake-Light & EBS Axle Pulse Overlay when Test Signal fires */}
                  {pulseActive && ebsActive && (
                    <>
                      <span
                        className="pointer-events-none absolute left-[24%] bottom-[17%] h-10 w-10 rounded-full animate-ping"
                        style={{ backgroundColor: 'rgba(220, 38, 38, 0.45)' }}
                      />
                      <span
                        className="pointer-events-none absolute right-[13%] bottom-[13%] h-16 w-16 rounded-full animate-ping"
                        style={{ backgroundColor: 'rgba(251, 185, 0, 0.45)' }}
                      />
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Single Quiet Live Status Bar */}
            <div className="mt-4 flex w-full items-center justify-between rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5">
              <div className="flex items-center gap-3">
                <div className={ebsActive ? 'text-[#111827]' : 'text-[#9CA3AF]'}>
                  <TrailerBrakeSymbol
                    variant={pulseActive && ebsActive ? 'high' : 'ebs'}
                    active={pulseActive && ebsActive}
                    size={36}
                  />
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold text-[#111827]">
                    {pulseActive && ebsActive
                      ? 'EBS brake test pulse active — 0.5 bar'
                      : ebsActive
                        ? 'Automatic EBS braking enabled'
                        : 'EBS braking bypassed'}
                  </div>
                  <div className="text-[11.5px] text-[#6B7280]">
                    {params.canTermination === 'termination-120'
                      ? '120 Ω CAN termination active'
                      : 'External CAN termination'}
                  </div>
                </div>
              </div>

              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium"
                style={{
                  backgroundColor:
                    pulseActive && ebsActive ? '#FEE2E2' : ebsActive ? '#ECFDF3' : '#FEF3C7',
                  color:
                    pulseActive && ebsActive ? '#B91C1C' : ebsActive ? '#15803D' : '#B45309'
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      pulseActive && ebsActive ? '#DC2626' : ebsActive ? '#16A34A' : '#D97706'
                  }}
                />
                {pulseActive && ebsActive ? 'Braking' : ebsActive ? 'Active' : 'Off'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
