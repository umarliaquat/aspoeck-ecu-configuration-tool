import React, { useState } from 'react';
import { Info, Minus, Plus, AlertCircle, AlertTriangle, RotateCcw } from 'lucide-react';
import { ValidationIssue } from '../types/ecu';

export const AspoeckLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div
      className={`inline-flex items-center justify-center select-none rounded-[2px] ${
        compact ? 'px-1.5 py-0.5' : 'px-2.5 py-1.5'
      }`}
      style={{ backgroundColor: '#ffffff' }}
    >
      <img
        src="/assets/aspoeck-logo.png"
        alt="Aspöck Systems"
        className={compact ? 'h-6 w-auto object-contain' : 'h-10 w-auto object-contain'}
        draggable={false}
      />
    </div>
  );
};

interface InfoTipProps {
  text: string;
}

export const InfoTip: React.FC<InfoTipProps> = ({ text }) => {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] focus:outline-none"
        aria-label="Parameter info"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div
          className="absolute left-0 top-5 z-50 w-64 rounded-[3px] border px-2.5 py-2 text-[11.5px] leading-snug shadow-md"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--ink-secondary)'
          }}
        >
          {text}
        </div>
      )}
    </span>
  );
};

interface NumericFieldProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step?: number;
  presetValue?: number;
  tooltip?: string;
  disabled?: boolean;
  isDirty?: boolean;
  issue?: ValidationIssue;
  accentColor?: string;
  showSlider?: boolean;
  onChange: (val: number) => void;
}

export const NumericField: React.FC<NumericFieldProps> = ({
  label,
  value,
  unit,
  min,
  max,
  step = 1,
  presetValue,
  tooltip,
  disabled = false,
  isDirty = false,
  issue,
  accentColor,
  showSlider = true,
  onChange
}) => {
  const decimals = step < 1 ? (step < 0.1 ? 2 : 1) : 0;
  const formatNum = (n: number) => (decimals > 0 ? n.toFixed(decimals) : String(Math.round(n)));

  const handleStep = (dir: -1 | 1) => {
    if (disabled) return;
    const raw = value + dir * step;
    const rounded = Number(raw.toFixed(decimals));
    onChange(Math.min(max, Math.max(min, rounded)));
  };

  const borderColor = issue
    ? issue.severity === 'error'
      ? 'var(--signal-red)'
      : 'var(--signal-amber)'
    : 'var(--border)';

  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-50' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {accentColor && (
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-[1px]"
              style={{ backgroundColor: accentColor }}
            />
          )}
          <label className="text-[12.5px] font-semibold tracking-[-0.01em] text-[var(--ink-primary)]">
            {label}
          </label>
          {tooltip && <InfoTip text={tooltip} />}
          {isDirty && (
            <span
              title="Modified from ECU stored value"
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--brand-yellow)' }}
            />
          )}
        </div>
        {presetValue !== undefined && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(presetValue)}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono-tech text-[10.5px] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink-secondary)'
            }}
            title={`Apply factory preset (${formatNum(presetValue)} ${unit})`}
          >
            <RotateCcw className="h-2.5 w-2.5 opacity-60" />
            <span>
              Preset: {formatNum(presetValue)} {unit}
            </span>
          </button>
        )}
      </div>

      <div
        className="flex h-10 items-stretch overflow-hidden rounded-lg border transition-colors focus-within:border-[#111827]"
        style={{
          backgroundColor: 'var(--bg-input)',
          borderColor
        }}
      >
        <button
          type="button"
          disabled={disabled || value <= min}
          onClick={() => handleStep(-1)}
          className="flex w-8 shrink-0 items-center justify-center border-r text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-35"
          style={{ borderColor: 'var(--border-subtle)' }}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <input
          type="number"
          value={Number.isNaN(value) ? '' : value}
          step={step}
          min={min}
          max={max}
          disabled={disabled}
          onChange={(e) => {
            const parsed = parseFloat(e.target.value);
            if (!Number.isNaN(parsed)) {
              onChange(parsed);
            }
          }}
          className="w-full min-w-0 bg-transparent px-2.5 font-mono-tech text-[13.5px] font-medium text-[var(--ink-primary)] outline-none"
        />

        <span
          className="flex shrink-0 items-center border-l px-2.5 font-mono-tech text-[11px] font-medium text-[var(--ink-muted)]"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          {unit}
        </span>

        <button
          type="button"
          disabled={disabled || value >= max}
          onClick={() => handleStep(1)}
          className="flex w-8 shrink-0 items-center justify-center border-l text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-35"
          style={{ borderColor: 'var(--border-subtle)' }}
          aria-label={`Increase ${label}`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {showSlider && (
        <div className="flex items-center gap-2 pt-0.5">
          <span className="font-mono-tech text-[10px] text-[var(--ink-muted)]">{min}</span>
          <input
            type="range"
            className="ecu-slider"
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            value={Math.min(max, Math.max(min, value))}
            onChange={(e) => onChange(parseFloat(e.target.value))}
          />
          <span className="font-mono-tech text-[10px] text-[var(--ink-muted)]">{max}</span>
        </div>
      )}

      {issue && (
        <div
          className="flex items-start gap-1.5 rounded-[2px] border px-2 py-1 text-[11px] leading-snug"
          style={{
            borderColor: issue.severity === 'error' ? 'var(--signal-red)' : 'var(--signal-amber)',
            backgroundColor:
              issue.severity === 'error' ? 'rgba(207,46,50,0.08)' : 'rgba(217,147,0,0.09)',
            color: issue.severity === 'error' ? 'var(--signal-red)' : 'var(--signal-amber)'
          }}
        >
          {issue.severity === 'error' ? (
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span>{issue.message}</span>
        </div>
      )}
    </div>
  );
};

interface SelectFieldProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string; hint?: string }[];
  tooltip?: string;
  isDirty?: boolean;
  issue?: ValidationIssue;
  onChange: (value: T) => void;
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  tooltip,
  isDirty = false,
  issue,
  onChange
}: SelectFieldProps<T>) {
  const selected = options.find((o) => o.value === value);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <label className="text-[12.5px] font-semibold tracking-[-0.01em] text-[var(--ink-primary)]">
          {label}
        </label>
        {tooltip && <InfoTip text={tooltip} />}
        {isDirty && (
          <span
            title="Modified from ECU stored value"
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: 'var(--brand-yellow)' }}
          />
        )}
      </div>

      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-10 w-full rounded-lg border px-3 text-[13px] font-medium text-[var(--ink-primary)] outline-none transition-colors focus:border-[#111827]"
        style={{
          backgroundColor: 'var(--bg-input)',
          borderColor: issue ? 'var(--signal-amber)' : 'var(--border-strong)'
        }}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {selected?.hint && (
        <p className="text-[11px] leading-snug text-[var(--ink-muted)]">{selected.hint}</p>
      )}

      {issue && (
        <div
          className="flex items-start gap-1.5 rounded-[2px] border px-2 py-1 text-[11px] leading-snug"
          style={{
            borderColor: 'var(--signal-amber)',
            backgroundColor: 'rgba(217,147,0,0.09)',
            color: 'var(--signal-amber)'
          }}
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{issue.message}</span>
        </div>
      )}
    </div>
  );
}

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  labelOn?: string;
  labelOff?: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  labelOn = 'ON',
  labelOff = 'OFF'
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="inline-flex items-center gap-2 rounded-[3px] border px-2 py-1 transition-colors"
    style={{
      borderColor: checked ? 'var(--brand-yellow-border)' : 'var(--border)',
      backgroundColor: checked ? 'var(--brand-yellow-tint)' : 'var(--bg-elevated)'
    }}
  >
    <span className="font-mono-tech text-[10.5px] font-semibold tracking-wider text-[var(--ink-primary)]">
      {checked ? labelOn : labelOff}
    </span>
    <span
      className="relative inline-flex h-4 w-7 items-center rounded-[2px] border transition-colors"
      style={{
        backgroundColor: checked ? 'var(--brand-yellow)' : 'var(--border)',
        borderColor: checked ? '#111419' : 'var(--border-strong)'
      }}
    >
      <span
        className={`inline-block h-2.5 w-2.5 rounded-[1px] bg-[#111419] transition-transform ${
          checked ? 'translate-x-3.5' : 'translate-x-0.5'
        }`}
      />
    </span>
  </button>
);

export const TrailerBrakeSymbol: React.FC<{
  variant: 'ebs' | 'low' | 'high' | 'emerge';
  active?: boolean;
  size?: number;
}> = ({ variant, active = false, size = 58 }) => {
  const fillMap = {
    ebs: 'transparent',
    low: '#FBB900',
    high: '#D9383A',
    emerge: '#0086C9'
  };
  const textColor = variant === 'ebs' ? 'currentColor' : variant === 'low' ? '#111419' : '#FFFFFF';

  return (
    <svg
      width={size}
      height={size * 1.1}
      viewBox="0 0 64 70"
      className="shrink-0 select-none"
      style={{
        filter: active ? 'drop-shadow(0 0 4px rgba(251,185,0,0.55))' : undefined
      }}
    >
      {/* Left & Right Brake Shoes */}
      <path
        d="M 11 12 A 24 24 0 0 0 11 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M 53 12 A 24 24 0 0 1 53 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Brake Drum Circle */}
      <circle
        cx="32"
        cy="26"
        r="17"
        fill={fillMap[variant]}
        stroke="currentColor"
        strokeWidth="2"
      />
      {variant === 'ebs' ? (
        <text
          x="32"
          y="30.5"
          textAnchor="middle"
          fill={textColor}
          fontSize="12.5"
          fontWeight="700"
          fontFamily="IBM Plex Sans, sans-serif"
        >
          EBS
        </text>
      ) : (
        <g>
          <text
            x="25.5"
            y="29.5"
            textAnchor="middle"
            fill={textColor}
            fontSize="14.5"
            fontWeight="700"
            fontFamily="IBM Plex Sans, sans-serif"
          >
            P
          </text>
          <text
            x="38"
            y="32.5"
            textAnchor="middle"
            fill={textColor}
            fontSize={variant === 'emerge' ? '6.2' : '7.4'}
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
          >
            {variant === 'low' ? 'LOW' : variant === 'high' ? 'HIGH' : 'EMRG'}
          </text>
        </g>
      )}
      {/* Trailer axle silhouette */}
      <line x1="8" y1="57" x2="18" y2="57" stroke="currentColor" strokeWidth="2" />
      <rect x="18" y="51" width="36" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="38" cy="60.5" r="3.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2" />
      <circle cx="48" cy="60.5" r="3.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
};
