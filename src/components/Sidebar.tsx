import React, { useRef } from 'react';
import {
  SlidersHorizontal,
  MoveHorizontal,
  Ruler,
  Radar,
  ScanLine,
  LayoutList,
  PlayCircle,
  Upload,
  Download,
  RotateCcw,
  FileDown,
  FileUp,
  LogOut
} from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { EcuParameters, ScreenId } from '../types/ecu';
import { downloadSetupJson } from '../utils/exportUtils';
import { AspoeckLogo } from './Controls';

interface SidebarProps {
  onRequestReset: () => void;
}

const PARAM_NAV: { id: ScreenId; label: string; icon: React.ReactNode }[] = [
  { id: 'width-offset', label: 'Sensor Width Offset', icon: <MoveHorizontal className="h-4 w-4" /> },
  { id: 'basic', label: 'Basic Parameters', icon: <SlidersHorizontal className="h-4 w-4" /> },
  { id: 'static-offset', label: 'Sensor Static Offset', icon: <Ruler className="h-4 w-4" /> },
  { id: 'warning-zones', label: 'Ramp Warning Zones', icon: <Radar className="h-4 w-4" /> },
  { id: 'crosstraffic', label: 'Crosstraffic Assist', icon: <ScanLine className="h-4 w-4" /> },
  { id: 'overview', label: 'Parameter Overview', icon: <LayoutList className="h-4 w-4" /> }
];

export const Sidebar: React.FC<SidebarProps> = ({ onRequestReset }) => {
  const {
    activeScreen,
    setActiveScreen,
    params,
    device,
    dirtyFields,
    loadParametersFromObject,
    readFromEcu,
    writeToEcu,
    logout,
    notify
  } = useEcu();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileLoad = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming: Partial<EcuParameters> = parsed.parameters ?? parsed;
        if (typeof incoming.trailerWidthCm !== 'number') {
          notify('error', 'Invalid ECU setup file.');
          return;
        }
        loadParametersFromObject(incoming);
      } catch {
        notify('error', 'Could not read JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <aside className="flex w-[240px] shrink-0 flex-col justify-between border-r border-[#EAECEF] bg-white select-none">
      {/* Top OEM Logo (Exact 52px match with TopBar) */}
      <div className="flex h-[52px] shrink-0 items-center border-b border-[#EAECEF] px-4">
        <AspoeckLogo compact />
      </div>

      {/* Scrollable Navigation (Testing first, then Parameters, Manage, ECU) */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-[#9CA3AF]">
            Testing
          </div>
          <button
            type="button"
            data-tour="nav-test"
            onClick={() => setActiveScreen('live-test')}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors"
            style={{
              backgroundColor: activeScreen === 'live-test' ? '#FEF7DF' : 'transparent',
              color: activeScreen === 'live-test' ? '#111827' : '#4B5563',
              fontWeight: activeScreen === 'live-test' ? 600 : 400
            }}
          >
            <PlayCircle
              className={`h-4 w-4 ${activeScreen === 'live-test' ? 'text-[#D99300]' : 'text-[#9CA3AF]'}`}
            />
            <span>Reverse Sensor Test</span>
          </button>
        </div>

        <div>
          <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-[#9CA3AF]">
            Parameters
          </div>
          <nav className="space-y-0.5">
            {PARAM_NAV.map((item) => {
              const active = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors"
                  style={{
                    backgroundColor: active ? '#FEF7DF' : 'transparent',
                    color: active ? '#111827' : '#4B5563',
                    fontWeight: active ? 600 : 400
                  }}
                >
                  <span className={active ? 'text-[#D99300]' : 'text-[#9CA3AF]'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-[#9CA3AF]">
            Manage
          </div>
          <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleFileLoad} />
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#4B5563] hover:bg-[#F1F2F4] hover:text-[#111827]"
            >
              <Upload className="h-4 w-4 text-[#9CA3AF]" />
              <span>Load Setup</span>
            </button>
            <button
              type="button"
              onClick={() => {
                downloadSetupJson(params, device);
                notify('success', 'Parameter setup saved.');
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#4B5563] hover:bg-[#F1F2F4] hover:text-[#111827]"
            >
              <Download className="h-4 w-4 text-[#9CA3AF]" />
              <span>Save Setup</span>
            </button>
            <button
              type="button"
              onClick={onRequestReset}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#4B5563] hover:bg-[#F1F2F4] hover:text-[#111827]"
            >
              <RotateCcw className="h-4 w-4 text-[#9CA3AF]" />
              <span>Reset Setup</span>
            </button>
          </div>
        </div>

        <div>
          <div className="px-2.5 pb-1.5 text-[11.5px] font-medium text-[#9CA3AF]">
            ECU
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={readFromEcu}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#4B5563] hover:bg-[#F1F2F4] hover:text-[#111827]"
            >
              <FileDown className="h-4 w-4 text-[#9CA3AF]" />
              <span>Read from ECU</span>
            </button>
            <button
              type="button"
              onClick={writeToEcu}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] text-[#4B5563] hover:bg-[#F1F2F4] hover:text-[#111827]"
            >
              <span className="flex items-center gap-2.5">
                <FileUp className="h-4 w-4 text-[#9CA3AF]" />
                <span>Write to ECU</span>
              </span>
              {dirtyFields.length > 0 && (
                <span className="h-2 w-2 rounded-full bg-[#FBB900]" title="Unsaved changes" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom logout (Exact 56px / h-14 match with bottom footer bar) */}
      <div className="flex h-14 shrink-0 items-center border-t border-[#EAECEF] px-3">
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
        >
          <LogOut className="h-4 w-4" />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
};
