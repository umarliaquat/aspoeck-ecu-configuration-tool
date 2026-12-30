import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { SCREEN_META } from '../types/ecu';

interface TopBarProps {
  onOpenGuide: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenGuide }) => {
  const {
    activeScreen,
    device,
    accessMode,
    setAccessMode,
    togglePcanConnection,
    toggleCanConfigConnection
  } = useEcu();

  const [hwOpen, setHwOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setHwOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const connected = device.pcanUsbConnected && device.canConfigConnected;
  const meta = SCREEN_META[activeScreen];

  return (
    <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#EAECEF] bg-white px-6 select-none">
      {/* Left: Quiet Databricks/Mixpanel-style breadcrumb */}
      <div className="flex items-center gap-2 text-[13px]">
        <span className="text-[#9CA3AF]">ECU Configuration</span>
        <span className="text-[#D1D5DB]">/</span>
        <span className="font-medium text-[#111827]">{meta.label}</span>
      </div>

      {/* Right: Quiet status pill + mode switch + help */}
      <div className="flex items-center gap-2.5">
        <div className="relative" ref={popRef} data-tour="hw-telemetry">
          <button
            type="button"
            onClick={() => setHwOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[12.5px] font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB]"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: connected ? '#16A34A' : '#DC2626' }}
            />
            <span>{connected ? 'ECU Connected' : 'Disconnected'}</span>
            <ChevronDown className="h-3.5 w-3.5 text-[#9CA3AF]" />
          </button>

          {hwOpen && (
            <div className="absolute right-0 top-10 z-50 w-72 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-lg">
              <div className="text-[13px] font-semibold text-[#111827]">Device status</div>
              <div className="mt-3 grid grid-cols-[1fr_auto] gap-y-2 text-[12.5px]">
                <span className="text-[#6B7280]">PCAN-USB</span>
                <button
                  type="button"
                  onClick={togglePcanConnection}
                  className="font-medium hover:underline"
                  style={{ color: device.pcanUsbConnected ? '#16A34A' : '#DC2626' }}
                >
                  {device.pcanUsbConnected ? 'Connected' : 'Disconnected'}
                </button>
                <span className="text-[#6B7280]">CAN configuration</span>
                <button
                  type="button"
                  onClick={toggleCanConfigConnection}
                  className="font-medium hover:underline"
                  style={{ color: device.canConfigConnected ? '#16A34A' : '#DC2626' }}
                >
                  {device.canConfigConnected ? 'Connected' : 'Disconnected'}
                </button>
                <span className="text-[#6B7280]">Baud rate</span>
                <span className="font-medium text-[#111827] tabular-nums">{device.baudRate}</span>
                <span className="text-[#6B7280]">Serial number</span>
                <span className="font-medium text-[#111827] tabular-nums">
                  {device.hardwareSerial}
                </span>
                <span className="text-[#6B7280]">Module / Firmware</span>
                <span className="font-medium text-[#111827] tabular-nums">
                  {device.moduleData} · {device.firmwareData}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Calm segmented Normal / Expert */}
        <div className="inline-flex h-8 items-center rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5 text-[12px]">
          <button
            type="button"
            onClick={() => setAccessMode('normal')}
            className="h-full rounded-md px-2.5 font-medium transition-colors"
            style={{
              backgroundColor: accessMode === 'normal' ? '#FFFFFF' : 'transparent',
              color: accessMode === 'normal' ? '#111827' : '#6B7280',
              boxShadow: accessMode === 'normal' ? '0 1px 2px rgba(0,0,0,0.05)' : undefined
            }}
          >
            Normal
          </button>
          <button
            type="button"
            onClick={() => setAccessMode('expert')}
            className="h-full rounded-md px-2.5 font-medium transition-colors"
            style={{
              backgroundColor: accessMode === 'expert' ? '#FFFFFF' : 'transparent',
              color: accessMode === 'expert' ? '#111827' : '#6B7280',
              boxShadow: accessMode === 'expert' ? '0 1px 2px rgba(0,0,0,0.05)' : undefined
            }}
          >
            Expert
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenGuide}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#6B7280] transition-colors hover:bg-[#F9FAFB] hover:text-[#111827]"
          title="Replay quick walkthrough"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
