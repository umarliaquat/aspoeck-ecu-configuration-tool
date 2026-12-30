import React from 'react';
import { CheckCircle2, AlertTriangle, Info, AlertCircle, X, Cpu } from 'lucide-react';
import { useEcu } from '../store/ecuStore';

export const SyncModal: React.FC = () => {
  const { syncOp, device } = useEcu();
  if (!syncOp) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="w-full max-w-md rounded-[3px] border shadow-xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)'
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{
            borderColor: 'var(--border)',
            borderLeft: '3px solid var(--brand-yellow)'
          }}
        >
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[var(--brand-yellow)]" />
            <span className="text-[13px] font-bold uppercase tracking-wide text-[var(--ink-primary)]">
              {syncOp.type === 'write' ? 'Writing Parameters to ECU' : 'Reading Parameters from ECU'}
            </span>
          </div>
          <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
            S/N {device.hardwareSerial}
          </span>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[var(--ink-secondary)]">{syncOp.stage}</span>
            <span className="font-mono-tech font-semibold text-[var(--ink-primary)]">
              {syncOp.progress}%
            </span>
          </div>

          <div
            className="h-2 w-full overflow-hidden rounded-[1px]"
            style={{ backgroundColor: 'var(--border-subtle)' }}
          >
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${syncOp.progress}%`,
                backgroundColor: syncOp.done ? 'var(--signal-green)' : 'var(--brand-yellow)'
              }}
            />
          </div>

          <div className="flex items-center justify-between font-mono-tech text-[10.5px] text-[var(--ink-muted)]">
            <span>INTERFACE: PCAN-USB ({device.baudRate} bps)</span>
            <span>{syncOp.done ? 'CRC-16 VERIFIED' : 'ISO 15765-2'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ResetModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ResetConfirmModal: React.FC<ResetModalProps> = ({ open, onClose, onConfirm }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="w-full max-w-md rounded-[3px] border shadow-xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)'
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{
            borderColor: 'var(--border)',
            borderLeft: '3px solid var(--signal-amber)'
          }}
        >
          <span className="text-[13px] font-bold text-[var(--ink-primary)]">
            Reset Parameter Setup?
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
          This restores all workspace geometry, warning zone distances, and EBS brake pressure
          values to Aspöck factory defaults. Stored ECU EEPROM memory will remain unchanged until
          you execute <strong className="text-[var(--ink-primary)]">Write Parameter ECU</strong>.
        </div>

        <div
          className="flex items-center justify-end gap-2 border-t px-4 py-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-[3px] border px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="h-8 rounded-[3px] px-3.5 text-[12px] font-semibold"
            style={{ backgroundColor: 'var(--brand-yellow)', color: '#111419' }}
          >
            Restore Factory Presets
          </button>
        </div>
      </div>
    </div>
  );
};

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useEcu();
  if (toasts.length === 0) return null;

  const iconFor = (kind: string) => {
    if (kind === 'success') return <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--signal-green)]" />;
    if (kind === 'warning') return <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--signal-amber)]" />;
    if (kind === 'error') return <AlertCircle className="h-4 w-4 shrink-0 text-[var(--signal-red)]" />;
    return <Info className="h-4 w-4 shrink-0 text-[var(--signal-blue)]" />;
  };

  return (
    <div className="fixed bottom-14 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-2.5 rounded-[3px] border px-3 py-2 text-[12px] shadow-md"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--ink-primary)'
          }}
        >
          {iconFor(t.kind)}
          <span className="max-w-xs">{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="ml-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
