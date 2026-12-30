# Aspöck ECU Configuration Software (RADC)

**Live Demo:** https://aspoeck-ecu-configuration-tool.netlify.app

An interactive web-based engineering workstation for configuring and validating **Aspöck Systems** semi-trailer reverse-assist radar & crosstraffic-detection ECUs (ISO 11992 / Trailer EBS).

Originally designed as a Windows test-bay HMI for German commercial trailer testing halls, this interactive application brings the full calibration and live reverse-testing workflow into the browser.

## Key Capabilities

- **Reverse Sensor Test Bay (Live Simulation)**
  - Run 1-click validation scenarios (**Dock Auto-Stop**, **Forklift Crossing**, **EBS Off Comparison**, and **Sensor Fault**) or hold `[R]` to manually reverse the semi-trailer toward a loading ramp.
  - Real-time Green / Yellow / Red ramp detection and extended Blue crosstraffic envelopes, live trailer EBS brake pressure barometer (`P_LOW`, `P_HIGH`, `P_EMERGE`), optional acoustic reverse buzzer, and live ISO 11992 / J1939 CAN bus frame monitor.
  - Switch between photorealistic 2D top-down bay mode and interactive **360° 3D WebGL orbit** (`Three.js`).
- **Sensor Width Offset (Latitude)**
  - Live trailer width scaling (`150–300 cm`) with a directly draggable yellow radar sensor along the rear bumper, center-snap control, and physical `TOP / DOWN` mounting height guide (`50–100 cm`).
- **Basic Parameters & Hardware Interface**
  - Configure CAN bus `120 Ω` termination and trailer EBS identification, trigger live EBS brake test pulses on the trailer, and unlock **Expert Mode** tuning (`Brake Pressure Release Time`, `Buzzer Alert`, and `Dynamic Offset`).
  - Interactive **PCAN-USB / CAN Configuration** device status controls (connection toggles, baud rate, serial number, module & firmware info).
- **Sensor Static Offset, Ramp Warning Zones & Crosstraffic Assist**
  - Longitudinal bumper recess calibration (`0–150 cm`), staged Green / Yellow / Red dock distances and brake pressures, and moving-object crosstraffic detection envelope.
- **Parameter Overview, File I/O & PDF Reports**
  - Consolidated validation review with real JSON setup **Load / Save**, factory **Reset**, simulated **Read / Write ECU** EEPROM sync with CRC-16 verification, and branded **PDF Engineering Report** export (`jsPDF`).
- **First-Time Guided Walkthrough**
  - Clean 5-step contextual onboarding tour introducing the hardware link, live reverse test bay, radar alignment, and EBS configuration.

## Tech Stack

- **React 19** + **TypeScript** + **Vite 6**
- **Tailwind CSS v4**
- **Three.js** (`OrbitControls` interactive 3D ECU & semi-trailer CAD viewers)
- **jsPDF** (client-side Aspöck configuration PDF report export)
- **Lucide React**

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
