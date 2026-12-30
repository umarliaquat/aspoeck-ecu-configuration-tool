import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import {
  AccessMode,
  CanFrame,
  DeviceStatus,
  EcuParameters,
  INITIAL_ECU_PARAMETERS,
  PRESET_PARAMETERS,
  ScreenId,
  ThemeMode,
  ValidationIssue
} from '../types/ecu';

export interface SyncOperation {
  type: 'read' | 'write';
  progress: number;
  stage: string;
  done: boolean;
  error?: string;
}

export interface ToastNotice {
  id: string;
  kind: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

interface EcuContextValue {
  authenticated: boolean;
  accessMode: AccessMode;
  theme: ThemeMode;
  activeScreen: ScreenId;
  params: EcuParameters;
  ecuStoredParams: EcuParameters;
  device: DeviceStatus;
  canLog: CanFrame[];
  syncOp: SyncOperation | null;
  toasts: ToastNotice[];
  validationIssues: ValidationIssue[];
  dirtyFields: (keyof EcuParameters)[];
  hasErrors: boolean;

  login: (mode: AccessMode) => void;
  logout: () => void;
  setAccessMode: (mode: AccessMode) => void;
  toggleTheme: () => void;
  setActiveScreen: (screen: ScreenId) => void;
  updateParam: <K extends keyof EcuParameters>(key: K, value: EcuParameters[K]) => void;
  applySectionPresets: (fields: (keyof EcuParameters)[]) => void;
  resetAllParameters: () => void;
  loadParametersFromObject: (incoming: Partial<EcuParameters>) => void;
  togglePcanConnection: () => void;
  toggleCanConfigConnection: () => void;
  setBaudRate: (baud: DeviceStatus['baudRate']) => void;
  readFromEcu: () => void;
  writeToEcu: () => void;
  pushCanFrame: (frame: Omit<CanFrame, 'id' | 'timestamp'>) => void;
  notify: (kind: ToastNotice['kind'], message: string) => void;
  dismissToast: (id: string) => void;
}

const EcuContext = createContext<EcuContextValue | null>(null);

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number, l = 2) => String(n).padStart(l, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
}

export function validateParameters(p: EcuParameters): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (p.trailerWidthCm < 150 || p.trailerWidthCm > 300) {
    issues.push({
      field: 'trailerWidthCm',
      screen: 'width-offset',
      severity: 'error',
      message: 'Trailer width must be between 150 cm and 300 cm.'
    });
  }

  if (p.sensorAlignmentCm < 10 || p.sensorAlignmentCm > p.trailerWidthCm - 10) {
    issues.push({
      field: 'sensorAlignmentCm',
      screen: 'width-offset',
      severity: 'error',
      message: `Sensor alignment (${p.sensorAlignmentCm} cm) must stay within trailer width (10–${Math.max(10, p.trailerWidthCm - 10)} cm).`
    });
  }

  if (p.staticOffsetEnabled && (p.staticOffsetCm < 0 || p.staticOffsetCm > 150)) {
    issues.push({
      field: 'staticOffsetCm',
      screen: 'static-offset',
      severity: 'error',
      message: 'Static longitudinal offset must be between 0 cm and 150 cm.'
    });
  }

  if (p.warningZoneRedCm >= p.warningZoneYellowCm) {
    issues.push({
      field: 'warningZoneRedCm',
      screen: 'warning-zones',
      severity: 'error',
      message: 'Red zone distance must be strictly smaller than Yellow zone distance.'
    });
  }

  if (p.warningZoneYellowCm >= p.warningZoneGreenCm) {
    issues.push({
      field: 'warningZoneYellowCm',
      screen: 'warning-zones',
      severity: 'error',
      message: 'Yellow zone distance must be strictly smaller than Green zone distance.'
    });
  }

  if (p.warningZoneGreenCm > 500 || p.warningZoneGreenCm < 80) {
    issues.push({
      field: 'warningZoneGreenCm',
      screen: 'warning-zones',
      severity: 'error',
      message: 'Green zone distance must be between 80 cm and 500 cm.'
    });
  }

  if (p.lowBrakePressureBar >= p.highBrakePressureBar) {
    issues.push({
      field: 'highBrakePressureBar',
      screen: 'warning-zones',
      severity: 'error',
      message: 'High brake pressure must exceed Low brake pressure.'
    });
  }

  if (p.emergencyBrakePressureBar < p.highBrakePressureBar) {
    issues.push({
      field: 'emergencyBrakePressureBar',
      screen: 'crosstraffic',
      severity: 'warning',
      message: 'Emergency brake pressure is normally higher than High ramp brake pressure.'
    });
  }

  if (p.crosstrafficLongitudeCm < p.warningZoneGreenCm) {
    issues.push({
      field: 'crosstrafficLongitudeCm',
      screen: 'crosstraffic',
      severity: 'warning',
      message: 'Crosstraffic longitude is shorter than Ramp Green zone.'
    });
  }

  if (p.ebsIdentify === 'non-ebs') {
    issues.push({
      field: 'ebsIdentify',
      screen: 'basic',
      severity: 'warning',
      message: 'EBS activation is disabled — automated trailer brake pressure outputs are inactive.'
    });
  }

  return issues;
}

const INITIAL_FRAMES: CanFrame[] = [
  {
    id: 'f-1',
    timestamp: nowTimestamp(),
    arbId: '0x18FF50E5',
    direction: 'RX',
    dlc: 8,
    data: '01 88 04 03 41 42 00 9A',
    meaning: 'ECU Heartbeat · FW 1.88.4.3 · Mod A.B'
  },
  {
    id: 'f-2',
    timestamp: nowTimestamp(),
    arbId: '0x18FEF121',
    direction: 'RX',
    dlc: 8,
    data: '00 00 F0 00 05 0A 1E 00',
    meaning: 'EBS ISO 11992 Status · Ready (0.0 bar)'
  }
];

export const EcuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authenticated, setAuthenticated] = useState(false);
  const [accessMode, setAccessMode] = useState<AccessMode>('normal');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [activeScreen, setActiveScreen] = useState<ScreenId>('live-test');
  const [params, setParams] = useState<EcuParameters>(INITIAL_ECU_PARAMETERS);
  const [ecuStoredParams, setEcuStoredParams] = useState<EcuParameters>(INITIAL_ECU_PARAMETERS);
  const [device, setDevice] = useState<DeviceStatus>({
    pcanUsbConnected: true,
    canConfigConnected: true,
    baudRate: 9600,
    hardwareSerial: '12345678xx',
    moduleData: 'A.B',
    firmwareData: '1.88.4.3',
    voltageV: 24.2,
    ecuTempC: 34
  });
  const [canLog, setCanLog] = useState<CanFrame[]>(INITIAL_FRAMES);
  const [syncOp, setSyncOp] = useState<SyncOperation | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (kind: ToastNotice['kind'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  const pushCanFrame = useCallback((frame: Omit<CanFrame, 'id' | 'timestamp'>) => {
    setCanLog((prev) => [
      {
        ...frame,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowTimestamp()
      },
      ...prev.slice(0, 39)
    ]);
  }, []);

  const validationIssues = useMemo(() => validateParameters(params), [params]);
  const hasErrors = useMemo(
    () => validationIssues.some((i) => i.severity === 'error'),
    [validationIssues]
  );

  const dirtyFields = useMemo(() => {
    const keys = Object.keys(params) as (keyof EcuParameters)[];
    return keys.filter((k) => params[k] !== ecuStoredParams[k]);
  }, [params, ecuStoredParams]);

  const login = useCallback(
    (mode: AccessMode) => {
      setAccessMode(mode);
      setAuthenticated(true);
      setActiveScreen('live-test');
      setDevice((d) => ({ ...d, pcanUsbConnected: true, canConfigConnected: true }));
      pushCanFrame({
        arbId: '0x18DA50F1',
        direction: 'TX',
        dlc: 8,
        data: mode === 'expert' ? '02 27 03 00 00 00 00 00' : '02 27 01 00 00 00 00 00',
        meaning: `UDS Security Access Granted (${mode === 'expert' ? 'Expert Engineer' : 'Normal Technician'})`
      });
      notify('success', `Authenticated in ${mode === 'expert' ? 'Expert Engineer' : 'Normal Technician'} mode.`);
    },
    [notify, pushCanFrame]
  );

  const logout = useCallback(() => {
    setAuthenticated(false);
    pushCanFrame({
      arbId: '0x18DA50F1',
      direction: 'TX',
      dlc: 8,
      data: '02 10 01 00 00 00 00 00',
      meaning: 'ECU Configuration Session Closed'
    });
  }, [pushCanFrame]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  }, []);

  const updateParam = useCallback(
    <K extends keyof EcuParameters>(key: K, value: EcuParameters[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const applySectionPresets = useCallback(
    (fields: (keyof EcuParameters)[]) => {
      setParams((prev) => {
        const next = { ...prev };
        for (const f of fields) {
          (next as Record<string, unknown>)[f] = PRESET_PARAMETERS[f];
        }
        return next;
      });
      notify('info', 'Factory preset values applied to this section.');
    },
    [notify]
  );

  const resetAllParameters = useCallback(() => {
    setParams({ ...PRESET_PARAMETERS });
    notify('info', 'All parameters restored to Aspöck factory defaults.');
    pushCanFrame({
      arbId: '0x18DA50F1',
      direction: 'TX',
      dlc: 8,
      data: '04 31 01 FF 00 00 00 00',
      meaning: 'Local Buffer Reset to Factory Presets'
    });
  }, [notify, pushCanFrame]);

  const loadParametersFromObject = useCallback(
    (incoming: Partial<EcuParameters>) => {
      setParams((prev) => ({
        ...prev,
        ...incoming
      }));
      notify('success', 'Parameter setup loaded into workspace.');
    },
    [notify]
  );

  const togglePcanConnection = useCallback(() => {
    setDevice((prev) => {
      const nextPcan = !prev.pcanUsbConnected;
      const nextCan = nextPcan ? prev.canConfigConnected : false;
      notify(
        nextPcan ? 'success' : 'warning',
        nextPcan ? 'PCAN-USB interface reconnected.' : 'PCAN-USB interface disconnected.'
      );
      return { ...prev, pcanUsbConnected: nextPcan, canConfigConnected: nextCan };
    });
  }, [notify]);

  const toggleCanConfigConnection = useCallback(() => {
    setDevice((prev) => {
      if (!prev.pcanUsbConnected) {
        notify('error', 'Connect PCAN-USB adapter before opening CAN configuration channel.');
        return prev;
      }
      const nextCan = !prev.canConfigConnected;
      notify(
        nextCan ? 'success' : 'warning',
        nextCan ? 'CAN configuration handshake established.' : 'CAN configuration channel closed.'
      );
      return { ...prev, canConfigConnected: nextCan };
    });
  }, [notify]);

  const setBaudRate = useCallback(
    (baudRate: DeviceStatus['baudRate']) => {
      setDevice((prev) => ({ ...prev, baudRate }));
      notify('info', `CAN bus baud rate set to ${baudRate.toLocaleString()} bps.`);
    },
    [notify]
  );

  const readFromEcu = useCallback(() => {
    if (!device.pcanUsbConnected || !device.canConfigConnected) {
      notify('error', 'Cannot read ECU: both PCAN-USB and CAN Configuration must be connected.');
      return;
    }
    setSyncOp({ type: 'read', progress: 15, stage: 'Opening UDS diagnostic session (0x10 03)...', done: false });
    pushCanFrame({
      arbId: '0x18DA50F1',
      direction: 'TX',
      dlc: 8,
      data: '03 22 F1 90 00 00 00 00',
      meaning: 'ReadDataByIdentifier — Requesting ECU Parameter Block'
    });

    window.setTimeout(() => {
      setSyncOp({ type: 'read', progress: 55, stage: 'Reading geometry & radar zone registers...', done: false });
    }, 380);
    window.setTimeout(() => {
      setSyncOp({ type: 'read', progress: 90, stage: 'Verifying CRC-16 parameter checksum...', done: false });
    }, 780);
    window.setTimeout(() => {
      setParams({ ...ecuStoredParams });
      setSyncOp({ type: 'read', progress: 100, stage: 'ECU parameters synchronized successfully.', done: true });
      pushCanFrame({
        arbId: '0x18DAF150',
        direction: 'RX',
        dlc: 8,
        data: '06 62 F1 90 00 F0 00 78',
        meaning: 'ECU Parameter Block Received · CRC-16 OK (0x4F2A)'
      });
      notify('success', 'Parameters read from Aspöck ECU (CRC-16 verified).');
      window.setTimeout(() => setSyncOp(null), 900);
    }, 1150);
  }, [device.canConfigConnected, device.pcanUsbConnected, ecuStoredParams, notify, pushCanFrame]);

  const writeToEcu = useCallback(() => {
    if (!device.pcanUsbConnected || !device.canConfigConnected) {
      notify('error', 'Cannot write to ECU: establish PCAN-USB and CAN Configuration connection first.');
      return;
    }
    if (hasErrors) {
      notify('error', 'Resolve parameter validation errors before writing to ECU.');
      return;
    }

    setSyncOp({ type: 'write', progress: 15, stage: 'Validating safety constraints & CRC...', done: false });
    pushCanFrame({
      arbId: '0x18DA50F1',
      direction: 'TX',
      dlc: 8,
      data: '10 1A 2E F1 90 00 F0 78',
      meaning: 'WriteDataByIdentifier — Flashing Geometry & Radar Zones'
    });

    window.setTimeout(() => {
      setSyncOp({ type: 'write', progress: 52, stage: 'Writing EEPROM registers (0xF190–0xF19F)...', done: false });
    }, 420);
    window.setTimeout(() => {
      setSyncOp({ type: 'write', progress: 86, stage: 'Reading back & verifying EEPROM checksum...', done: false });
    }, 880);
    window.setTimeout(() => {
      setEcuStoredParams({ ...params });
      setSyncOp({ type: 'write', progress: 100, stage: 'ECU EEPROM updated & verified.', done: true });
      pushCanFrame({
        arbId: '0x18DAF150',
        direction: 'RX',
        dlc: 8,
        data: '03 6E F1 90 00 00 00 00',
        meaning: 'Positive Response · ECU EEPROM Committed & Active'
      });
      notify('success', 'All parameters written to Aspöck ECU and verified.');
      window.setTimeout(() => setSyncOp(null), 1000);
    }, 1300);
  }, [device.canConfigConnected, device.pcanUsbConnected, hasErrors, notify, params, pushCanFrame]);

  return (
    <EcuContext.Provider
      value={{
        authenticated,
        accessMode,
        theme,
        activeScreen,
        params,
        ecuStoredParams,
        device,
        canLog,
        syncOp,
        toasts,
        validationIssues,
        dirtyFields,
        hasErrors,
        login,
        logout,
        setAccessMode,
        toggleTheme,
        setActiveScreen,
        updateParam,
        applySectionPresets,
        resetAllParameters,
        loadParametersFromObject,
        togglePcanConnection,
        toggleCanConfigConnection,
        setBaudRate,
        readFromEcu,
        writeToEcu,
        pushCanFrame,
        notify,
        dismissToast
      }}
    >
      {children}
    </EcuContext.Provider>
  );
};

export function useEcu(): EcuContextValue {
  const ctx = useContext(EcuContext);
  if (!ctx) throw new Error('useEcu must be used within EcuProvider');
  return ctx;
}
