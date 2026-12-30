export type AccessMode = 'normal' | 'expert';
export type ThemeMode = 'light' | 'dark';

export type ScreenId =
  | 'basic'
  | 'width-offset'
  | 'static-offset'
  | 'warning-zones'
  | 'crosstraffic'
  | 'overview'
  | 'live-test';

export type CanTerminationOption = 'non-termination' | 'termination-120';
export type EbsIdentifyOption = 'non-ebs' | 'ebs-iso11992' | 'ebs-wabco-knorr';
export type BuzzerAlertOption = 'crosstraffic-only' | 'all-warning-zones' | 'muted';

export interface EcuParameters {
  // 01 Basic Parameters
  canTermination: CanTerminationOption;
  ebsIdentify: EbsIdentifyOption;
  // Expert Basic Parameters (discovered in Figma layers)
  brakeReleaseTimeSec: number; // Recommended: 4 sec
  buzzerAlert: BuzzerAlertOption;

  // 02 Sensor Width Offset (Latitude)
  trailerWidthCm: number; // Preset: 240 cm
  sensorAlignmentCm: number; // Preset: 120 cm (center) or 80 cm off-center

  // 03 Sensor Static Offset (Longitude)
  staticOffsetEnabled: boolean;
  staticOffsetCm: number; // e.g. 40 cm
  // Expert Dynamic Offset (discovered in Figma layers)
  dynamicOffsetEnabled: boolean;
  dynamicOffsetCm: number;
  linearMeasurementCmPerV: number;

  // 04 Ramp Detection Warning Zones
  warningZoneGreenCm: number; // Preset: 300 cm
  warningZoneYellowCm: number; // Preset: 120 cm
  warningZoneRedCm: number; // Preset: 70 cm
  lowBrakePressureBar: number; // Preset: 0.5 bar
  highBrakePressureBar: number; // Preset: 1.0 bar

  // 05 Crosstraffic Detection Assist
  crosstrafficLatitudeCm: number; // Fixed/Expert 500 cm
  crosstrafficLongitudeCm: number; // Preset: 500 cm
  emergencyBrakePressureBar: number; // Preset: 3.0 bar
}

export interface DeviceStatus {
  pcanUsbConnected: boolean;
  canConfigConnected: boolean;
  baudRate: 9600 | 125000 | 250000 | 500000;
  hardwareSerial: string;
  moduleData: string;
  firmwareData: string;
  voltageV: number;
  ecuTempC: number;
}

export interface CanFrame {
  id: string;
  timestamp: string;
  arbId: string;
  direction: 'RX' | 'TX';
  dlc: number;
  data: string;
  meaning: string;
}

export interface ValidationIssue {
  field: keyof EcuParameters;
  screen: ScreenId;
  severity: 'error' | 'warning';
  message: string;
}

export const PRESET_PARAMETERS: EcuParameters = {
  canTermination: 'non-termination',
  ebsIdentify: 'ebs-iso11992',
  brakeReleaseTimeSec: 4,
  buzzerAlert: 'crosstraffic-only',

  trailerWidthCm: 240,
  sensorAlignmentCm: 120,

  staticOffsetEnabled: true,
  staticOffsetCm: 40,
  dynamicOffsetEnabled: false,
  dynamicOffsetCm: 20,
  linearMeasurementCmPerV: 50,

  warningZoneGreenCm: 300,
  warningZoneYellowCm: 120,
  warningZoneRedCm: 70,
  lowBrakePressureBar: 0.5,
  highBrakePressureBar: 1.0,

  crosstrafficLatitudeCm: 500,
  crosstrafficLongitudeCm: 500,
  emergencyBrakePressureBar: 3.0
};

export const INITIAL_ECU_PARAMETERS: EcuParameters = {
  ...PRESET_PARAMETERS,
  ebsIdentify: 'ebs-iso11992',
  sensorAlignmentCm: 120
};

export const SCREEN_ORDER: ScreenId[] = [
  'width-offset',
  'basic',
  'static-offset',
  'warning-zones',
  'crosstraffic',
  'overview'
];

export const SCREEN_META: Record<
  ScreenId,
  { code: string; label: string; title: string; subtitle: string }
> = {
  basic: {
    code: '01',
    label: 'Basic Parameters',
    title: 'Basic Parameters',
    subtitle: 'CAN bus termination, trailer EBS identification, and core ECU signaling'
  },
  'width-offset': {
    code: '02',
    label: 'Sensor Width Offset',
    title: 'Sensor Width Offset (Latitude)',
    subtitle: 'Trailer rear width and de-/central lateral radar mounting geometry'
  },
  'static-offset': {
    code: '03',
    label: 'Sensor Static Offset',
    title: 'Sensor Static Offset (Longitude)',
    subtitle: 'Longitudinal radar mounting setback relative to the trailer rear bumper edge'
  },
  'warning-zones': {
    code: '04',
    label: 'Ramp Warning Zones',
    title: 'Ramp Detection Warning Zones',
    subtitle: 'Staged reverse-distance detection thresholds and trailer EBS brake pressures'
  },
  crosstraffic: {
    code: '05',
    label: 'Crosstraffic Assist',
    title: 'Crosstraffic Detection Assist',
    subtitle: 'Extended moving-object detection envelope and emergency trailer EBS braking'
  },
  overview: {
    code: '06',
    label: 'Parameter Overview',
    title: 'Parameter Overview',
    subtitle: 'Review, validate, export, and commit all configured parameters to the ECU'
  },
  'live-test': {
    code: 'LIVE',
    label: 'Reverse Sensor Test',
    title: 'Live Reverse & Crosstraffic Test Bay',
    subtitle: 'Simulate trailer reversing toward a loading dock to verify radar zones, EBS braking & CAN frames'
  }
};
