import React, { useRef } from 'react';
import {
  FileText,
  RotateCcw,
  Upload,
  Download,
  FileDown,
  FileUp,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  AlertTriangle
} from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { EcuParameters, PRESET_PARAMETERS, ScreenId } from '../types/ecu';
import { downloadSetupJson, exportParametersPdf } from '../utils/exportUtils';

interface OverviewProps {
  onRequestReset: () => void;
}

export const ParameterOverviewScreen: React.FC<OverviewProps> = ({ onRequestReset }) => {
  const {
    params,
    device,
    accessMode,
    dirtyFields,
    validationIssues,
    hasErrors,
    setActiveScreen,
    loadParametersFromObject,
    readFromEcu,
    writeToEcu,
    notify
  } = useEcu();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLoadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming: Partial<EcuParameters> = parsed.parameters ?? parsed;
        if (typeof incoming.trailerWidthCm !== 'number') {
          notify('error', 'Invalid Aspöck parameter JSON file.');
          return;
        }
        loadParametersFromObject(incoming);
      } catch {
        notify('error', 'Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderRow = (
    label: string,
    value: string,
    field: keyof EcuParameters,
    preset?: string
  ) => {
    const isDirty = dirtyFields.includes(field);
    const issue = validationIssues.find((i) => i.field === field);
    return (
      <div
        key={label}
        className="flex items-center justify-between gap-3 border-b py-2.5 last:border-b-0"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--ink-secondary)]">
            <span>{label}</span>
            {isDirty && (
              <span
                className="rounded-[2px] px-1.5 py-0.5 font-mono-tech text-[9.5px] font-bold"
                style={{ backgroundColor: 'var(--brand-yellow-tint)', color: 'var(--ink-primary)', border: '1px solid var(--brand-yellow-border)' }}
              >
                MODIFIED
              </span>
            )}
            {issue && (
              <span
                className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-semibold"
                style={{ color: issue.severity === 'error' ? 'var(--signal-red)' : 'var(--signal-amber)' }}
              >
                {issue.severity === 'error' ? (
                  <AlertCircle className="h-3 w-3" />
                ) : (
                  <AlertTriangle className="h-3 w-3" />
                )}
                <span>{issue.severity.toUpperCase()}</span>
              </span>
            )}
          </div>
          {issue && (
            <div className="mt-0.5 text-[11px] text-[var(--signal-red)]">{issue.message}</div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {preset && (
            <span className="hidden sm:inline font-mono-tech text-[10.5px] text-[var(--ink-muted)]">
              Preset: {preset}
            </span>
          )}
          <span
            className="min-w-[116px] rounded-[2px] border px-2.5 py-1 text-right font-mono-tech text-[12.5px] font-semibold"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: issue?.severity === 'error' ? 'var(--signal-red)' : 'var(--border)',
              color: 'var(--ink-primary)'
            }}
          >
            {value}
          </span>
        </div>
      </div>
    );
  };

  const renderSection = (
    code: string,
    title: string,
    targetScreen: ScreenId,
    rows: React.ReactNode
  ) => (
    <section
      className="rounded-[3px] border"
      style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-2.5"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono-tech text-[10.5px] font-bold text-[var(--brand-yellow)] bg-[#111419] px-1.5 py-0.5 rounded-[2px]">
            {code}
          </span>
          <h3 className="text-[13px] font-bold text-[var(--ink-primary)]">{title}</h3>
        </div>
        <button
          type="button"
          onClick={() => setActiveScreen(targetScreen)}
          className="inline-flex items-center gap-1 font-mono-tech text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <span>Edit Step</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="px-4 py-1">{rows}</div>
    </section>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Top Validation & Sync Banner */}
        <div
          className="relative overflow-hidden flex flex-wrap items-center justify-between gap-3 rounded-[3px] border pl-5 pr-4 py-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: hasErrors ? 'var(--signal-red)' : 'var(--border)'
          }}
        >
          <div
            className="absolute bottom-0 left-0 top-0 w-[3px]"
            style={{
              backgroundColor: hasErrors
                ? 'var(--signal-red)'
                : dirtyFields.length > 0
                  ? 'var(--brand-yellow)'
                  : 'var(--signal-green)'
            }}
          />
          <div className="flex items-center gap-2.5">
            {hasErrors ? (
              <AlertCircle className="h-4 w-4 text-[var(--signal-red)]" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[var(--signal-green)]" />
            )}
            <div className="text-[12.5px]">
              <span className="font-bold text-[var(--ink-primary)]">
                {hasErrors
                  ? 'Validation errors detected — resolve before writing to ECU.'
                  : dirtyFields.length > 0
                    ? `${dirtyFields.length} modified parameter(s) ready to commit to ECU EEPROM.`
                    : 'All parameters valid and synchronized with Aspöck ECU.'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveScreen('live-test')}
            className="rounded-[3px] border px-3 py-1 font-mono-tech text-[11px] font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-yellow)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-strong)' }}
          >
            Verify in Live Reverse Test →
          </button>
        </div>

        {/* Structured Two-Column Engineering Sheet */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {renderSection(
            '01',
            'Basic Parameters',
            'basic',
            <>
              {renderRow(
                'CAN Termination',
                params.canTermination === 'termination-120' ? '120 Ω Termination' : 'Non Termination',
                'canTermination',
                'Non Termination'
              )}
              {renderRow(
                'EBS Identify',
                params.ebsIdentify === 'non-ebs'
                  ? 'Non EBS Activation'
                  : params.ebsIdentify === 'ebs-iso11992'
                    ? 'ISO 11992 Active'
                    : 'WABCO / Knorr EBS',
                'ebsIdentify',
                'ISO 11992 Active'
              )}
              {accessMode === 'expert' &&
                renderRow(
                  'Brake Pressure Release Time',
                  `${params.brakeReleaseTimeSec.toFixed(1)} sec`,
                  'brakeReleaseTimeSec',
                  `${PRESET_PARAMETERS.brakeReleaseTimeSec} sec`
                )}
              {accessMode === 'expert' &&
                renderRow('Buzzer Alert', params.buzzerAlert, 'buzzerAlert', 'crosstraffic-only')}
            </>
          )}

          {renderSection(
            '02',
            'Sensor Width Offset (Latitude)',
            'width-offset',
            <>
              {renderRow(
                'Trailer Width',
                `${params.trailerWidthCm} cm`,
                'trailerWidthCm',
                `${PRESET_PARAMETERS.trailerWidthCm} cm`
              )}
              {renderRow(
                'Sensor Alignment (from left edge)',
                `${params.sensorAlignmentCm} cm`,
                'sensorAlignmentCm',
                '120 cm'
              )}
            </>
          )}

          {renderSection(
            '03',
            'Sensor Static Offset (Longitude)',
            'static-offset',
            <>
              {renderRow(
                'Static Offset Compensation',
                params.staticOffsetEnabled ? 'Enabled' : 'Disabled',
                'staticOffsetEnabled',
                'Enabled'
              )}
              {renderRow(
                'Static Offset',
                `${params.staticOffsetCm} cm`,
                'staticOffsetCm',
                `${PRESET_PARAMETERS.staticOffsetCm} cm`
              )}
              {accessMode === 'expert' &&
                renderRow(
                  'Dynamic Offset (Expert)',
                  params.dynamicOffsetEnabled
                    ? `${params.dynamicOffsetCm} cm (${params.linearMeasurementCmPerV} cm/V)`
                    : 'Disabled',
                  'dynamicOffsetEnabled'
                )}
            </>
          )}

          {renderSection(
            '05',
            'Crosstraffic Detection Assist',
            'crosstraffic',
            <>
              {renderRow(
                'Crosstraffic Zone (Latitude)',
                `${params.crosstrafficLatitudeCm} cm`,
                'crosstrafficLatitudeCm',
                `${PRESET_PARAMETERS.crosstrafficLatitudeCm} cm`
              )}
              {renderRow(
                'Crosstraffic Zone (Longitude)',
                `${params.crosstrafficLongitudeCm} cm`,
                'crosstrafficLongitudeCm',
                `${PRESET_PARAMETERS.crosstrafficLongitudeCm} cm`
              )}
              {renderRow(
                'Emergency Brake Pressure (P_EMERGE)',
                `${params.emergencyBrakePressureBar.toFixed(2)} bar`,
                'emergencyBrakePressureBar',
                `${PRESET_PARAMETERS.emergencyBrakePressureBar.toFixed(1)} bar`
              )}
            </>
          )}
        </div>

        {/* Full-Width Section 04 Ramp Detection Warning Zones */}
        {renderSection(
          '04',
          'Ramp Detection Warning Zones',
          'warning-zones',
          <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-8">
            <div>
              {renderRow(
                'Warning Zone Green',
                `${params.warningZoneGreenCm} cm`,
                'warningZoneGreenCm',
                `${PRESET_PARAMETERS.warningZoneGreenCm} cm`
              )}
              {renderRow(
                'Warning Zone Yellow',
                `${params.warningZoneYellowCm} cm`,
                'warningZoneYellowCm',
                `${PRESET_PARAMETERS.warningZoneYellowCm} cm`
              )}
              {renderRow(
                'Warning Zone Red',
                `${params.warningZoneRedCm} cm`,
                'warningZoneRedCm',
                `${PRESET_PARAMETERS.warningZoneRedCm} cm`
              )}
            </div>
            <div>
              {renderRow(
                'Low Brake Pressure (P_LOW)',
                `${params.lowBrakePressureBar.toFixed(2)} bar`,
                'lowBrakePressureBar',
                `${PRESET_PARAMETERS.lowBrakePressureBar.toFixed(1)} bar`
              )}
              {renderRow(
                'High Brake Pressure (P_HIGH)',
                `${params.highBrakePressureBar.toFixed(2)} bar`,
                'highBrakePressureBar',
                `${PRESET_PARAMETERS.highBrakePressureBar.toFixed(1)} bar`
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Overview Command Bar (All 6 Actions from Figma, 100% Working) */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={handleLoadFile}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              exportParametersPdf(params, device);
              notify('success', 'Aspöck ECU Engineering PDF report generated.');
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border px-3 text-[12px] font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
          >
            <FileText className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <span>Export as PDF</span>
          </button>

          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Parameters</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Load Parameters</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadSetupJson(params, device);
              notify('success', 'Setup JSON downloaded.');
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Save Parameters to File</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={readFromEcu}
            className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border px-3.5 text-[12px] font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--brand-yellow-tint)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--brand-yellow)'
            }}
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Read Parameter ECU</span>
          </button>

          <button
            type="button"
            disabled={hasErrors}
            onClick={writeToEcu}
            className="inline-flex h-9 items-center gap-1.5 rounded-[3px] px-4 text-[12.5px] font-bold transition-colors disabled:opacity-45"
            style={{
              backgroundColor: 'var(--brand-yellow)',
              color: '#111419'
            }}
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>Update Parameter to ECU</span>
          </button>
        </div>
      </div>
    </div>
  );
};
