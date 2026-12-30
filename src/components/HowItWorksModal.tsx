import React from 'react';
import { X, Play, Sliders, Radar, ShieldCheck, ArrowRight } from 'lucide-react';
import { ScreenId } from '../types/ecu';

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
  onLaunchDemo: () => void;
  onJumpTo: (screen: ScreenId) => void;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({
  open,
  onClose,
  onLaunchDemo,
  onJumpTo
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        className="w-full max-w-2xl overflow-hidden rounded-[3px] border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)'
        }}
      >
        {/* Top Accent Strip */}
        <div className="h-1 w-full" style={{ backgroundColor: 'var(--brand-yellow)' }} />

        <div
          className="flex items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              FIRST-TIME GUIDE · PLAIN ENGLISH OVERVIEW
            </div>
            <h2 className="mt-0.5 text-[16px] font-bold text-[var(--ink-primary)]">
              What Is This Software &amp; How Do You Use It?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[2px] p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Plain-English Core Story */}
          <div
            className="rounded-[3px] border p-3.5 text-[12.5px] leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border)'
            }}
          >
            <p className="text-[var(--ink-primary)] font-medium">
              When a 40-ton semi-trailer reverses toward a loading dock, the driver has massive
              blind spots behind the trailer.
            </p>
            <p className="mt-1.5 text-[var(--ink-secondary)]">
              An <strong>Aspöck Radar ECU</strong> mounted under the rear bumper detects the dock
              wall and any crossing forklifts—then automatically applies the trailer&apos;s{' '}
              <strong>EBS air brakes</strong> to prevent collisions. Workshop technicians use this
              desktop tool to calibrate that sensor to each specific trailer and verify it works
              before the truck leaves the bay.
            </p>
          </div>

          {/* 3 Simple Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => {
                onJumpTo('basic');
                onClose();
              }}
              className="group rounded-[3px] border p-3.5 text-left transition-colors hover:border-[var(--brand-yellow)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-bold text-[#111419] bg-[#FBB900] px-1.5 py-0.5 rounded-[2px]">
                  STEP 1
                </span>
                <Sliders className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-[var(--brand-yellow)]" />
              </div>
              <div className="mt-2.5 text-[13px] font-bold text-[var(--ink-primary)]">
                Set Trailer &amp; Sensor Position
              </div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--ink-secondary)]">
                Screens 01–03: Enable automatic braking (EBS), set trailer width, and drag where
                the yellow radar sensor is bolted under the bumper.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                onJumpTo('warning-zones');
                onClose();
              }}
              className="group rounded-[3px] border p-3.5 text-left transition-colors hover:border-[var(--brand-yellow)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-bold text-[#111419] bg-[#FBB900] px-1.5 py-0.5 rounded-[2px]">
                  STEP 2
                </span>
                <Radar className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-[var(--brand-yellow)]" />
              </div>
              <div className="mt-2.5 text-[13px] font-bold text-[var(--ink-primary)]">
                Tune Stopping Zones &amp; Brakes
              </div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--ink-secondary)]">
                Screens 04–05: Choose how far behind the truck Green, Yellow, Red &amp; Crosstraffic
                zones trigger gentle slowdown or emergency braking.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                onLaunchDemo();
                onClose();
              }}
              className="group rounded-[3px] border p-3.5 text-left transition-colors hover:border-[var(--brand-yellow)]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--brand-yellow)' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-bold text-[#111419] bg-[#FBB900] px-1.5 py-0.5 rounded-[2px]">
                  STEP 3
                </span>
                <ShieldCheck className="h-4 w-4 text-[var(--brand-yellow)]" />
              </div>
              <div className="mt-2.5 text-[13px] font-bold text-[var(--ink-primary)]">
                Reverse Truck &amp; Test Live
              </div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--ink-secondary)]">
                In the Live Reverse Test Bay, back the truck toward a dock or send a forklift
                across to watch your exact settings brake the trailer live.
              </p>
            </button>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3.5"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[3px] border px-3.5 text-[12px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
          >
            Start Step-by-Step Setup
          </button>

          <button
            type="button"
            onClick={() => {
              onLaunchDemo();
              onClose();
            }}
            className="inline-flex h-9 items-center gap-2 rounded-[3px] px-4 text-[12.5px] font-bold"
            style={{ backgroundColor: 'var(--brand-yellow)', color: '#111419' }}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Watch Live Truck Reverse Demo Now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
