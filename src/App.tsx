import React, { useState, useEffect, useRef } from 'react';
import { useEcu } from './store/ecuStore';
import { LoginScreen } from './components/LoginScreen';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { ResetConfirmModal, SyncModal, ToastStack } from './components/SyncModal';
import { OnboardingTour } from './components/OnboardingTour';
import { BasicParametersScreen } from './screens/BasicParametersScreen';
import { SensorWidthOffsetScreen } from './screens/SensorWidthOffsetScreen';
import { SensorStaticOffsetScreen } from './screens/SensorStaticOffsetScreen';
import { RampWarningZonesScreen } from './screens/RampWarningZonesScreen';
import { CrosstrafficAssistScreen } from './screens/CrosstrafficAssistScreen';
import { ParameterOverviewScreen } from './screens/ParameterOverviewScreen';
import { LiveReverseTestScreen } from './screens/LiveReverseTestScreen';
import { SCREEN_ORDER } from './types/ecu';

export function App() {
  const {
    authenticated,
    activeScreen,
    setActiveScreen,
    resetAllParameters
  } = useEcu();

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [demoSignal, setDemoSignal] = useState(0);
  const wasAuthRef = useRef(false);

  useEffect(() => {
    if (authenticated && !wasAuthRef.current) {
      setTourOpen(true);
    }
    wasAuthRef.current = authenticated;
  }, [authenticated]);

  const finishTourWithLiveDemo = () => {
    setActiveScreen('live-test');
    setDemoSignal((s) => s + 1);
  };

  if (!authenticated) {
    return (
      <>
        <LoginScreen />
        <ToastStack />
      </>
    );
  }

  const stepIndex = SCREEN_ORDER.indexOf(activeScreen);
  const canGoBack = stepIndex > 0;
  const canGoNext = stepIndex >= 0 && stepIndex < SCREEN_ORDER.length - 1;

  const renderScreen = () => {
    switch (activeScreen) {
      case 'basic':
        return <BasicParametersScreen />;
      case 'width-offset':
        return <SensorWidthOffsetScreen />;
      case 'static-offset':
        return <SensorStaticOffsetScreen />;
      case 'warning-zones':
        return <RampWarningZonesScreen />;
      case 'crosstraffic':
        return <CrosstrafficAssistScreen />;
      case 'overview':
        return <ParameterOverviewScreen onRequestReset={() => setResetModalOpen(true)} />;
      case 'live-test':
        return <LiveReverseTestScreen autoStartSignal={demoSignal} />;
    }
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#F7F8FA]">
      <Sidebar onRequestReset={() => setResetModalOpen(true)} />

      <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
        <TopBar onOpenGuide={() => setTourOpen(true)} />

        <main className="flex-1 min-h-0 overflow-hidden">{renderScreen()}</main>

        {/* Quiet, clean bottom step bar */}
        {activeScreen !== 'overview' && activeScreen !== 'live-test' && (
          <footer className="flex h-14 shrink-0 items-center justify-end gap-2.5 border-t border-[#EAECEF] bg-white px-6 select-none">
            <button
              type="button"
              disabled={!canGoBack}
              onClick={() => canGoBack && setActiveScreen(SCREEN_ORDER[stepIndex - 1])}
              className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-4 text-[13px] font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB] disabled:opacity-40"
            >
              Back
            </button>
            {canGoNext && (
              <button
                type="button"
                onClick={() => setActiveScreen(SCREEN_ORDER[stepIndex + 1])}
                className="h-9 rounded-lg bg-[#FBB900] px-5 text-[13px] font-semibold text-[#111827] transition-colors hover:bg-[#E8AC00]"
              >
                Next
              </button>
            )}
          </footer>
        )}
      </div>

      <OnboardingTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onNavigate={(screen) => setActiveScreen(screen)}
        onFinishWithDemo={finishTourWithLiveDemo}
      />
      <SyncModal />
      <ResetConfirmModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={resetAllParameters}
      />
      <ToastStack />
    </div>
  );
}

export default App;
