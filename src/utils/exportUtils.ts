import { jsPDF } from 'jspdf';
import { DeviceStatus, EcuParameters } from '../types/ecu';

export function downloadSetupJson(params: EcuParameters, device: DeviceStatus): void {
  const payload = {
    schema: 'aspoeck-ecu-config-v1',
    exportedAt: new Date().toISOString(),
    device: {
      hardwareSerial: device.hardwareSerial,
      moduleData: device.moduleData,
      firmwareData: device.firmwareData,
      baudRate: device.baudRate
    },
    parameters: params
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `aspoeck-ecu-setup-${device.hardwareSerial}-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportParametersPdf(params: EcuParameters, device: DeviceStatus): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  // Top Aspöck yellow accent rule
  doc.setFillColor(251, 185, 0);
  doc.rect(0, 0, 210, 4, 'F');

  // Header
  doc.setTextColor(17, 20, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('ASPÖCK SYSTEMS — ECU CONFIGURATION REPORT', 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 98, 112);
  doc.text('Aspöck Systems GmbH · Enzing 4, 4722 Peuerbach, Austria · office@aspoeck.com', 14, 24);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 29);

  // Hardware metadata box
  doc.setDrawColor(212, 217, 225);
  doc.setFillColor(246, 247, 249);
  doc.rect(14, 34, 182, 22, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(17, 20, 25);
  doc.text('DEVICE IDENTIFICATION', 18, 40);

  doc.setFont('helvetica', 'normal');
  doc.text(`Hardware Serial: ${device.hardwareSerial}`, 18, 46);
  doc.text(`Module Version: ${device.moduleData}`, 85, 46);
  doc.text(`Firmware: ${device.firmwareData}`, 145, 46);
  doc.text(`PCAN-USB: ${device.pcanUsbConnected ? 'Connected' : 'Disconnected'}`, 18, 52);
  doc.text(`CAN Channel: ${device.canConfigConnected ? 'Connected' : 'Disconnected'}`, 85, 52);
  doc.text(`Baud Rate: ${device.baudRate} bps`, 145, 52);

  const sections: { title: string; rows: [string, string][] }[] = [
    {
      title: '01 · BASIC PARAMETERS',
      rows: [
        ['CAN Termination', params.canTermination === 'termination-120' ? '120 Ω Termination Active' : 'Non Termination'],
        [
          'EBS Identification',
          params.ebsIdentify === 'non-ebs'
            ? 'Non EBS Activation'
            : params.ebsIdentify === 'ebs-iso11992'
              ? 'ISO 11992 Trailer EBS Active'
              : 'WABCO / Knorr-Bremse EBS Active'
        ],
        ['Brake Pressure Release Time (Expert)', `${params.brakeReleaseTimeSec} sec`],
        ['Buzzer Alert Mode (Expert)', params.buzzerAlert]
      ]
    },
    {
      title: '02 · SENSOR WIDTH OFFSET (LATITUDE)',
      rows: [
        ['Trailer Width', `${params.trailerWidthCm} cm`],
        ['Sensor Lateral Alignment (from left edge)', `${params.sensorAlignmentCm} cm`],
        ['Offset from Centerline', `${Math.round(params.sensorAlignmentCm - params.trailerWidthCm / 2)} cm`]
      ]
    },
    {
      title: '03 · SENSOR STATIC OFFSET (LONGITUDE)',
      rows: [
        ['Static Offset Compensation', params.staticOffsetEnabled ? 'Enabled' : 'Disabled'],
        ['Static Longitudinal Setback', `${params.staticOffsetCm} cm`],
        ['Dynamic Offset (Expert)', params.dynamicOffsetEnabled ? `${params.dynamicOffsetCm} cm (${params.linearMeasurementCmPerV} cm/V)` : 'Disabled']
      ]
    },
    {
      title: '04 · RAMP DETECTION WARNING ZONES',
      rows: [
        ['Warning Zone Green', `${params.warningZoneGreenCm} cm`],
        ['Warning Zone Yellow', `${params.warningZoneYellowCm} cm`],
        ['Warning Zone Red', `${params.warningZoneRedCm} cm`],
        ['Low Brake Pressure (P_LOW)', `${params.lowBrakePressureBar.toFixed(2)} bar`],
        ['High Brake Pressure (P_HIGH)', `${params.highBrakePressureBar.toFixed(2)} bar`]
      ]
    },
    {
      title: '05 · CROSSTRAFFIC DETECTION ASSIST',
      rows: [
        ['Crosstraffic Latitude Envelope', `${params.crosstrafficLatitudeCm} cm`],
        ['Crosstraffic Longitude Envelope', `${params.crosstrafficLongitudeCm} cm`],
        ['Emergency Brake Pressure (P_EMERGE)', `${params.emergencyBrakePressureBar.toFixed(2)} bar`]
      ]
    }
  ];

  let y = 66;
  for (const sec of sections) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(17, 20, 25);
    doc.text(sec.title, 14, y);
    doc.setDrawColor(251, 185, 0);
    doc.setLineWidth(0.5);
    doc.line(14, y + 1.8, 196, y + 1.8);
    y += 7;

    doc.setFontSize(9);
    for (const [k, v] of sec.rows) {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(74, 82, 96);
      doc.text(k, 18, y);
      doc.setFont('courier', 'bold');
      doc.setTextColor(17, 20, 25);
      doc.text(v, 142, y);
      doc.setDrawColor(232, 235, 240);
      doc.setLineWidth(0.2);
      doc.line(14, y + 2, 196, y + 2);
      y += 6.8;
    }
    y += 5;
  }

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120, 128, 142);
  doc.text('© 2026 Aspöck Systems GmbH · Verified by Aspöck ECU Configuration Software v1.88.4.3', 14, 286);

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`Aspoeck-ECU-Report-${device.hardwareSerial}-${stamp}.pdf`);
}
