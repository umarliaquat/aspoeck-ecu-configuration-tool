import React, { useState, useRef } from 'react';
import { Eye, EyeOff, ChevronDown, ChevronUp, Rotate3d } from 'lucide-react';
import { useEcu } from '../store/ecuStore';
import { AspoeckLogo } from './Controls';
import { Ecu3DViewer } from './Ecu3DViewer';

export const LoginScreen: React.FC = () => {
  const {
    device,
    login,
    togglePcanConnection,
    toggleCanConfigConnection
  } = useEcu();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showDeviceDetails, setShowDeviceDetails] = useState(false);
  const [show3D, setShow3D] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const draggingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Enter your password to continue.');
      return;
    }
    setError('');
    login('normal');
  };

  const connected = device.pcanUsbConnected && device.canConfigConnected;

  return (
    <div className="flex h-full w-full flex-col lg:flex-row bg-white">
      {/* LEFT: Calm, minimal login */}
      <div className="flex w-full lg:w-[46%] shrink-0 flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#EAECEF] px-8 py-8 lg:px-16 lg:py-10 bg-white">
        <div>
          <AspoeckLogo />
        </div>

        <div className="mx-auto my-auto w-full max-w-[340px] py-8">
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111827]">
            ECU Configuration
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#6B7280]">
            Sign in to configure and test your connected trailer ECU.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-medium text-[#374151]">
                Password
              </label>
              <div
                className="flex h-10 items-center rounded-lg border px-3 transition-colors focus-within:border-[#111827]"
                style={{
                  borderColor: error ? '#DC2626' : '#D1D5DB',
                  backgroundColor: '#FFFFFF'
                }}
              >
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-transparent text-[13.5px] text-[#111827] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="ml-2 text-[#9CA3AF] hover:text-[#374151]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {error && <p className="text-[12px] text-[#DC2626]">{error}</p>}
            </div>

            <button
              type="submit"
              className="h-10 w-full rounded-lg bg-[#FBB900] text-[13.5px] font-semibold text-[#111827] transition-colors hover:bg-[#E8AC00]"
            >
              Login
            </button>
          </form>

          {/* Clean Divider + Secondary Live Demo CTA */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-[1px] flex-1 bg-[#E5E7EB]" />
            <span className="text-[12px] text-[#9CA3AF]">or</span>
            <div className="h-[1px] flex-1 bg-[#E5E7EB]" />
          </div>

          <button
            type="button"
            onClick={() => login('normal')}
            className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-white text-[13.5px] font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
          >
            Live Demo
          </button>

          {/* Quiet collapsible hardware status */}
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setShowDeviceDetails((v) => !v)}
              className="flex w-full items-center justify-between rounded-lg border border-[#EAECEF] bg-[#FAFAFB] px-3 py-2 text-[12.5px] text-[#4B5563] transition-colors hover:border-[#D1D5DB]"
            >
              <span className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: connected ? '#16A34A' : '#DC2626' }}
                />
                <span className="font-medium text-[#111827]">
                  {connected ? 'PCAN-USB Connected' : 'Device Disconnected'}
                </span>
                <span className="text-[#9CA3AF] tabular-nums">· {device.baudRate} bps</span>
              </span>
              {showDeviceDetails ? (
                <ChevronUp className="h-3.5 w-3.5 text-[#9CA3AF]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[#9CA3AF]" />
              )}
            </button>

            {showDeviceDetails && (
              <div className="mt-2 grid grid-cols-[1fr_auto] gap-y-2 rounded-lg border border-[#EAECEF] bg-[#FAFAFB] px-3.5 py-3 text-[12px]">
                <span className="text-[#6B7280]">PCAN-USB connection</span>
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
                <span className="text-[#6B7280]">Hardware serial</span>
                <span className="font-medium text-[#111827] tabular-nums">
                  {device.hardwareSerial}
                </span>
                <span className="text-[#6B7280]">Module / Firmware</span>
                <span className="font-medium text-[#111827] tabular-nums">
                  {device.moduleData} · {device.firmwareData}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="text-[11.5px] text-[#9CA3AF]">
          © 2026 Aspöck Systems GmbH · Peuerbach, Austria
        </div>
      </div>

      {/* RIGHT: Clean, quiet hardware showcase on soft studio gray */}
      <div className="relative flex flex-1 items-center justify-center bg-[#F6F7F9] overflow-hidden min-h-[380px]">
        {show3D ? (
          <Ecu3DViewer connected={connected} theme="light" />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center p-12 cursor-grab active:cursor-grabbing select-none"
            style={{ perspective: '1000px' }}
            onPointerDown={(e) => {
              draggingRef.current = true;
              lastPosRef.current = { x: e.clientX, y: e.clientY };
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              const dx = e.clientX - lastPosRef.current.x;
              const dy = e.clientY - lastPosRef.current.y;
              lastPosRef.current = { x: e.clientX, y: e.clientY };
              setTilt((t) => ({
                ry: Math.max(-24, Math.min(24, t.ry + dx * 0.25)),
                rx: Math.max(-18, Math.min(18, t.rx - dy * 0.25))
              }));
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onDoubleClick={() => setTilt({ rx: 0, ry: 0 })}
          >
            <div
              className="transition-transform duration-100 ease-out"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
              }}
            >
              <img
                src="/assets/ecu-unit.png"
                alt="Aspöck ECU Hardware Unit"
                className="max-h-[380px] w-auto object-contain drop-shadow-[0_24px_40px_rgba(17,24,39,0.16)]"
                draggable={false}
              />
            </div>
          </div>
        )}

        {/* Single quiet 360° toggle pill in bottom-right */}
        <button
          type="button"
          onClick={() => setShow3D((v) => !v)}
          className="absolute bottom-6 right-6 z-20 inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#374151] shadow-xs transition-colors hover:border-[#D1D5DB] hover:text-[#111827]"
        >
          <Rotate3d className="h-3.5 w-3.5 text-[#6B7280]" />
          <span>{show3D ? 'OEM photo' : 'Rotate 360°'}</span>
        </button>
      </div>
    </div>
  );
};
