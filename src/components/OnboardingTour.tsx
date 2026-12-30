import React, { useEffect, useState, useCallback } from 'react';
import { X } from 'lucide-react';
import { ScreenId } from '../types/ecu';

interface TourStep {
  id: string;
  screen: ScreenId;
  targetSelector?: string;
  placement: 'center' | 'bottom-right' | 'right' | 'left';
  title: string;
  body: string;
  visual: 'welcome' | 'hardware' | 'ebs' | 'geometry' | 'test';
}

const STEPS: TourStep[] = [
  {
    id: 'welcome',
    screen: 'live-test',
    placement: 'center',
    title: 'Welcome to Aspöck ECU Configuration',
    body: 'This tool calibrates the rear radar sensor on a semi-trailer so it slows down automatically near loading docks and stops if a forklift crosses behind. Here is a quick 5-step overview.',
    visual: 'welcome'
  },
  {
    id: 'hardware',
    screen: 'live-test',
    targetSelector: '[data-tour="hw-telemetry"]',
    placement: 'bottom-right',
    title: 'Live ECU connection',
    body: 'Check your PCAN-USB cable, CAN status, baud rate, and firmware version here anytime.',
    visual: 'hardware'
  },
  {
    id: 'test',
    screen: 'live-test',
    targetSelector: '[data-tour="nav-test"]',
    placement: 'right',
    title: 'Start in Reverse Sensor Test',
    body: 'Test dock auto-stop, crossing forklifts, or hold [R] to reverse the trailer and watch your configured zones brake live.',
    visual: 'test'
  },
  {
    id: 'geometry',
    screen: 'width-offset',
    targetSelector: '[data-tour="width-cad"]',
    placement: 'left',
    title: 'Align the radar to your trailer',
    body: 'Set the trailer width and drag the yellow radar sensor directly along the rear bumper so coverage matches the trailer corners.',
    visual: 'geometry'
  },
  {
    id: 'ebs',
    screen: 'basic',
    targetSelector: '[data-tour="basic-controls"]',
    placement: 'right',
    title: 'Configure EBS & CAN bus',
    body: 'Enable automatic trailer EBS braking and test the brake signal directly on the connected trailer.',
    visual: 'ebs'
  }
];

interface OnboardingTourProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (screen: ScreenId) => void;
  onFinishWithDemo: () => void;
}

const MiniGraphic: React.FC<{ kind: TourStep['visual'] }> = ({ kind }) => {
  if (kind === 'welcome') {
    return (
      <div className="flex h-28 items-center justify-center rounded-lg bg-[#F6F7F9]">
        <img
          src="/assets/ecu-unit.png"
          alt="Aspöck ECU"
          className="h-24 w-auto object-contain"
          draggable={false}
        />
      </div>
    );
  }
  if (kind === 'hardware') {
    return (
      <div className="flex h-20 items-center justify-center rounded-lg bg-[#F6F7F9] px-4">
        <div className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111827] shadow-xs">
          <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
          <span>PCAN-USB Connected</span>
          <span className="text-[#9CA3AF]">· 9600 bps</span>
        </div>
      </div>
    );
  }
  if (kind === 'ebs') {
    return (
      <div className="flex h-20 items-center justify-center rounded-lg bg-[#F6F7F9] px-4">
        <div className="flex items-center gap-2 text-[11.5px] font-medium text-[#374151]">
          <span className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1">Radar</span>
          <span className="text-[#9CA3AF]">→</span>
          <span className="rounded-md border border-[#F3D576] bg-[#FEF9E7] px-2.5 py-1 text-[#111827]">
            ECU
          </span>
          <span className="text-[#9CA3AF]">→</span>
          <span className="rounded-md bg-[#ECFDF3] px-2.5 py-1 text-[#15803D]">EBS Brakes</span>
        </div>
      </div>
    );
  }
  if (kind === 'geometry') {
    return (
      <div className="flex h-20 items-center justify-center rounded-lg bg-[#F6F7F9]">
        <svg viewBox="0 0 220 60" className="h-14 w-52">
          <rect x="60" y="6" width="100" height="34" rx="3" fill="#2A2F38" />
          <line x1="65" y1="48" x2="155" y2="48" stroke="#E5E7EB" strokeWidth="2" />
          <rect x="102" y="42" width="16" height="11" rx="2" fill="#FBB900" stroke="#111827" strokeWidth="1.2" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-20 items-center justify-center rounded-lg bg-[#F6F7F9]">
      <div className="flex items-center gap-1.5">
        <span className="h-3 w-10 rounded-xs bg-[#22A06B]" />
        <span className="h-3 w-8 rounded-xs bg-[#FBB900]" />
        <span className="h-3 w-6 rounded-xs bg-[#DC2626]" />
        <span className="ml-2 text-[11.5px] font-medium text-[#374151]">Live dock test</span>
      </div>
    </div>
  );
};

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  open,
  onClose,
  onNavigate,
  onFinishWithDemo
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const step = STEPS[stepIdx];

  useEffect(() => {
    if (open) setStepIdx(0);
  }, [open]);

  const measure = useCallback(() => {
    if (!open || !step.targetSelector) {
      setRect(null);
      return;
    }
    const el = document.querySelector(step.targetSelector);
    setRect(el ? el.getBoundingClientRect() : null);
  }, [open, step.targetSelector]);

  useEffect(() => {
    if (!open) return;
    onNavigate(step.screen);
    const t = window.setTimeout(measure, 70);
    window.addEventListener('resize', measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [open, stepIdx, step.screen, onNavigate, measure]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isLast = stepIdx === STEPS.length - 1;

  // Step 1: Compact centered welcome card (Superhuman / folk restraint)
  if (step.placement === 'center') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4">
        <div className="w-full max-w-[380px] rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xl">
          <div className="relative">
            <MiniGraphic kind="welcome" />
            <button
              type="button"
              onClick={onClose}
              className="absolute right-2 top-2 rounded-md p-1 text-[#9CA3AF] hover:bg-white hover:text-[#374151]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h2 className="mt-4 text-[16px] font-semibold text-[#111827]">{step.title}</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">{step.body}</p>

          <div className="mt-5 flex items-center justify-between">
            <span className="text-[12px] text-[#9CA3AF] tabular-nums">
              1 / {STEPS.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-8 rounded-lg px-3 text-[12.5px] font-medium text-[#6B7280] hover:text-[#111827]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setStepIdx(1)}
                className="h-8 rounded-lg bg-[#111827] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#1F2937]"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Steps 2–5: Crisp anchored Superhuman Docs-style popover
  const cardW = 316;
  let posStyle: React.CSSProperties = { top: '50%', left: '50%', transform: 'translate(-50%,-50%)' };
  let caretClass = '';

  if (rect) {
    const gap = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (step.placement === 'bottom-right') {
      posStyle = {
        top: Math.min(vh - 280, rect.bottom + gap),
        left: Math.max(16, Math.min(vw - cardW - 16, rect.right - cardW))
      };
      caretClass = 'top-[-6px] right-8 border-t border-l rotate-45';
    } else if (step.placement === 'right') {
      posStyle = {
        top: Math.max(64, Math.min(vh - 280, rect.top)),
        left: Math.min(vw - cardW - 16, rect.right + gap)
      };
      caretClass = 'left-[-6px] top-6 border-b border-l rotate-45';
    } else if (step.placement === 'left') {
      posStyle = {
        top: Math.max(64, Math.min(vh - 280, rect.top + 32)),
        left: Math.max(16, rect.left - cardW - gap)
      };
      caretClass = 'right-[-6px] top-8 border-t border-r rotate-45';
    }
  }

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {rect && (
        <div
          className="fixed rounded-lg transition-all duration-200 pointer-events-none"
          style={{
            top: rect.top - 4,
            left: rect.left - 4,
            width: rect.width + 8,
            height: rect.height + 8,
            boxShadow: '0 0 0 9999px rgba(17, 24, 39, 0.22), 0 0 0 2px #FBB900'
          }}
        />
      )}

      <div
        className="fixed pointer-events-auto w-[316px] rounded-xl border border-[#D1D5DB] bg-white p-4 shadow-xl transition-all duration-200"
        style={posStyle}
      >
        {caretClass && (
          <div className={`absolute h-3 w-3 bg-white border-[#D1D5DB] ${caretClass}`} />
        )}

        <MiniGraphic kind={step.visual} />

        <h3 className="mt-3.5 text-[14px] font-semibold text-[#111827]">{step.title}</h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[#6B7280]">{step.body}</p>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-[12px] text-[#9CA3AF] tabular-nums">
            {stepIdx + 1} / {STEPS.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="h-8 rounded-lg px-2.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827]"
            >
              Close
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFinishWithDemo();
                }}
                className="h-8 rounded-lg bg-[#FBB900] px-3 text-[12px] font-semibold text-[#111827] hover:bg-[#E8AC00]"
              >
                Try Reverse Test
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="h-8 rounded-lg bg-[#111827] px-3 text-[12px] font-medium text-white hover:bg-[#1F2937]"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
