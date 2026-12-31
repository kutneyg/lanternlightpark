import {
  BackgroundTuningConfig,
  BridgePath,
  ChimneyPoint,
  HolidayLightString,
  LightGlowPoint,
} from './types';

export const TUNING_STORAGE_KEY = 'lanternlight-park-tuning-v1';

/**
 * Vintage muted Christmas light bulb palette — cohesive with the warm oil-painted twilight park.
 */
export const HOLIDAY_BULB_PALETTE = [
  { core: '#fff5da', glow: '255, 224, 152' }, // warm white
  { core: '#e88b7d', glow: '225, 102, 86' },  // muted red
  { core: '#93cfa8', glow: '110, 194, 140' }, // soft pine green
  { core: '#ffd085', glow: '255, 188, 92' },  // warm amber
  { core: '#9ec4eb', glow: '122, 174, 232' }, // gentle twilight blue
];

export const DEFAULT_LIGHT_POINTS: LightGlowPoint[] = [
  // Vintage streetlamps
  { id: 'lamp_fg_left', label: 'FG Left Lamp', x: 0.205, y: 0.346, radius: 0.115, baseAlpha: 0.31, pulseSpeed: 1.05, pulseAmp: 0.068, phase: 0.2, color: '255, 200, 110', kind: 'lamp' },
  { id: 'lamp_fg_left_core', label: 'FG Left Core', x: 0.205, y: 0.346, radius: 0.036, baseAlpha: 0.45, pulseSpeed: 2.1, pulseAmp: 0.075, phase: 1.1, color: '255, 236, 180', kind: 'lamp' },
  { id: 'lamp_mid_left', label: 'Mid Left Lamp', x: 0.341, y: 0.431, radius: 0.058, baseAlpha: 0.28, pulseSpeed: 1.25, pulseAmp: 0.062, phase: 1.7, color: '255, 198, 108', kind: 'lamp' },
  { id: 'lamp_bridge_fl', label: 'Bridge Lamp 1', x: 0.438, y: 0.411, radius: 0.048, baseAlpha: 0.29, pulseSpeed: 1.4, pulseAmp: 0.065, phase: 2.5, color: '255, 202, 116', kind: 'lamp' },
  { id: 'lamp_bridge_ml', label: 'Bridge Lamp 2', x: 0.466, y: 0.422, radius: 0.038, baseAlpha: 0.25, pulseSpeed: 1.1, pulseAmp: 0.055, phase: 3.1, color: '255, 196, 104', kind: 'lamp' },
  { id: 'lamp_bridge_mr', label: 'Bridge Lamp 3', x: 0.718, y: 0.405, radius: 0.052, baseAlpha: 0.30, pulseSpeed: 1.32, pulseAmp: 0.065, phase: 0.8, color: '255, 202, 112', kind: 'lamp' },
  { id: 'lamp_bridge_fr', label: 'Bridge Lamp 4', x: 0.740, y: 0.420, radius: 0.040, baseAlpha: 0.25, pulseSpeed: 1.6, pulseAmp: 0.058, phase: 4.0, color: '255, 198, 108', kind: 'lamp' },
  { id: 'lamp_far_right', label: 'Far Right Lamp', x: 0.824, y: 0.438, radius: 0.038, baseAlpha: 0.23, pulseSpeed: 1.15, pulseAmp: 0.055, phase: 2.2, color: '255, 196, 104', kind: 'lamp' },

  // Distant promenade lamps behind bridge
  { id: 'lamp_prom_1', label: 'Promenade 1', x: 0.528, y: 0.438, radius: 0.022, baseAlpha: 0.20, pulseSpeed: 0.9, pulseAmp: 0.045, phase: 0.5, color: '255, 196, 112', kind: 'lamp' },
  { id: 'lamp_prom_2', label: 'Promenade 2', x: 0.556, y: 0.440, radius: 0.022, baseAlpha: 0.20, pulseSpeed: 1.0, pulseAmp: 0.045, phase: 1.9, color: '255, 196, 112', kind: 'lamp' },
  { id: 'lamp_prom_3', label: 'Promenade 3', x: 0.585, y: 0.444, radius: 0.024, baseAlpha: 0.22, pulseSpeed: 1.15, pulseAmp: 0.055, phase: 2.8, color: '255, 196, 112', kind: 'lamp' },
  { id: 'lamp_prom_4', label: 'Promenade 4', x: 0.616, y: 0.442, radius: 0.022, baseAlpha: 0.20, pulseSpeed: 0.85, pulseAmp: 0.045, phase: 3.7, color: '255, 196, 112', kind: 'lamp' },
  { id: 'lamp_prom_5', label: 'Promenade 5', x: 0.648, y: 0.440, radius: 0.022, baseAlpha: 0.20, pulseSpeed: 1.25, pulseAmp: 0.045, phase: 4.9, color: '255, 196, 112', kind: 'lamp' },
  { id: 'lamp_prom_6', label: 'Promenade 6', x: 0.678, y: 0.440, radius: 0.022, baseAlpha: 0.20, pulseSpeed: 0.95, pulseAmp: 0.045, phase: 5.5, color: '255, 196, 112', kind: 'lamp' },

  // Clock tower face glow
  { id: 'win_clock', label: 'Clock Tower', x: 0.427, y: 0.240, radius: 0.032, baseAlpha: 0.17, pulseSpeed: 0.55, pulseAmp: 0.04, phase: 0.4, color: '255, 212, 134', kind: 'window', canToggle: false },

  // Warm brick & townhouse windows (left)
  { id: 'win_brick_1', label: 'Brick Win 1', x: 0.228, y: 0.445, radius: 0.026, baseAlpha: 0.16, pulseSpeed: 0.65, pulseAmp: 0.04, phase: 1.2, color: '255, 192, 108', kind: 'window', canToggle: true },
  { id: 'win_brick_2', label: 'Brick Win 2', x: 0.264, y: 0.445, radius: 0.026, baseAlpha: 0.17, pulseSpeed: 0.72, pulseAmp: 0.045, phase: 2.7, color: '255, 192, 108', kind: 'window', canToggle: true },
  { id: 'win_brick_3', label: 'Brick Win 3', x: 0.295, y: 0.448, radius: 0.022, baseAlpha: 0.15, pulseSpeed: 0.6, pulseAmp: 0.035, phase: 3.9, color: '255, 192, 108', kind: 'window', canToggle: true },
  { id: 'win_brick_4', label: 'Brick Door 1', x: 0.258, y: 0.515, radius: 0.032, baseAlpha: 0.19, pulseSpeed: 0.78, pulseAmp: 0.045, phase: 0.9, color: '255, 188, 104', kind: 'window', canToggle: false },
  { id: 'win_brick_5', label: 'Brick Door 2', x: 0.305, y: 0.520, radius: 0.028, baseAlpha: 0.16, pulseSpeed: 0.58, pulseAmp: 0.04, phase: 4.4, color: '255, 188, 104', kind: 'window', canToggle: true },
  { id: 'win_brick_6', label: 'Brick Left', x: 0.172, y: 0.425, radius: 0.024, baseAlpha: 0.14, pulseSpeed: 0.5, pulseAmp: 0.035, phase: 2.1, color: '255, 188, 104', kind: 'window', canToggle: true },
  { id: 'win_town_1', label: 'Townhouse 1', x: 0.372, y: 0.365, radius: 0.024, baseAlpha: 0.14, pulseSpeed: 0.62, pulseAmp: 0.038, phase: 3.3, color: '255, 196, 118', kind: 'window', canToggle: true },
  { id: 'win_town_2', label: 'Townhouse 2', x: 0.400, y: 0.382, radius: 0.024, baseAlpha: 0.13, pulseSpeed: 0.68, pulseAmp: 0.035, phase: 5.1, color: '255, 196, 118', kind: 'window', canToggle: true },

  // Distant skyscraper windows (gentle occasional fade on/off)
  { id: 'win_sky_1', label: 'Skyline Left', x: 0.496, y: 0.232, radius: 0.038, baseAlpha: 0.11, pulseSpeed: 0.42, pulseAmp: 0.03, phase: 1.5, color: '255, 208, 136', kind: 'window', canToggle: true },
  { id: 'win_sky_2', label: 'Skyline Right', x: 0.712, y: 0.235, radius: 0.038, baseAlpha: 0.11, pulseSpeed: 0.48, pulseAmp: 0.03, phase: 4.1, color: '255, 208, 136', kind: 'window', canToggle: true },

  // Right-side building windows
  { id: 'win_right_1', label: 'Right Bldg 1', x: 0.656, y: 0.376, radius: 0.022, baseAlpha: 0.14, pulseSpeed: 0.55, pulseAmp: 0.035, phase: 2.6, color: '255, 194, 112', kind: 'window', canToggle: true },
  { id: 'win_right_2', label: 'Right Bldg 2', x: 0.692, y: 0.378, radius: 0.024, baseAlpha: 0.15, pulseSpeed: 0.64, pulseAmp: 0.04, phase: 0.7, color: '255, 194, 112', kind: 'window', canToggle: true },
  { id: 'win_right_3', label: 'Right Bldg 3', x: 0.768, y: 0.390, radius: 0.028, baseAlpha: 0.15, pulseSpeed: 0.7, pulseAmp: 0.042, phase: 3.5, color: '255, 194, 112', kind: 'window', canToggle: true },
  { id: 'win_right_4', label: 'Right Bldg 4', x: 0.665, y: 0.426, radius: 0.024, baseAlpha: 0.13, pulseSpeed: 0.52, pulseAmp: 0.035, phase: 5.2, color: '255, 194, 112', kind: 'window', canToggle: true },

  // Pond water shimmering reflections
  { id: 'shim_1', label: 'Pond Shimmer 1', x: 0.468, y: 0.635, radius: 0.048, baseAlpha: 0.15, pulseSpeed: 1.5, pulseAmp: 0.06, phase: 0.3, color: '255, 196, 112', kind: 'shimmer' },
  { id: 'shim_2', label: 'Pond Shimmer 2', x: 0.585, y: 0.602, radius: 0.056, baseAlpha: 0.13, pulseSpeed: 1.2, pulseAmp: 0.05, phase: 1.8, color: '255, 196, 112', kind: 'shimmer' },
  { id: 'shim_3', label: 'Pond Shimmer 3', x: 0.452, y: 0.682, radius: 0.040, baseAlpha: 0.14, pulseSpeed: 1.8, pulseAmp: 0.06, phase: 3.0, color: '255, 196, 112', kind: 'shimmer' },
  { id: 'shim_4', label: 'Pond Shimmer 4', x: 0.635, y: 0.665, radius: 0.044, baseAlpha: 0.12, pulseSpeed: 1.35, pulseAmp: 0.05, phase: 4.5, color: '255, 196, 112', kind: 'shimmer' },
];

export const DEFAULT_CHIMNEYS: ChimneyPoint[] = [
  { id: 'chim_left_mansion', label: 'Left Mansion Chimney', x: 0.258, y: 0.236, scale: 1.0 },
  { id: 'chim_mid_brick', label: 'Mid Brick Chimney', x: 0.468, y: 0.285, scale: 0.85 },
  { id: 'chim_right_roof', label: 'Right Roof Chimney', x: 0.685, y: 0.312, scale: 0.8 },
];

export const DEFAULT_BRIDGE_PATH: BridgePath = {
  left: { x: 0.432, y: 0.482 },
  peak: { x: 0.584, y: 0.448 },
  right: { x: 0.736, y: 0.482 },
};

export const DEFAULT_HOLIDAY_STRINGS: HolidayLightString[] = [
  {
    id: 'str_bridge_left',
    label: 'Bridge Left',
    start: { x: 0.438, y: 0.468 },
    end: { x: 0.586, y: 0.442 },
    sag: 0.02,
    bulbCount: 11,
    bulbSize: 0.9,
  },
  {
    id: 'str_bridge_right',
    label: 'Bridge Right',
    start: { x: 0.586, y: 0.442 },
    end: { x: 0.734, y: 0.468 },
    sag: 0.02,
    bulbCount: 11,
    bulbSize: 0.9,
  },
  {
    id: 'str_left_tree',
    label: 'Left Tree Bough',
    start: { x: 0.028, y: 0.355 },
    end: { x: 0.148, y: 0.415 },
    sag: 0.028,
    bulbCount: 10,
    bulbSize: 1.05,
  },
  {
    id: 'str_right_tree',
    label: 'Right Evergreen',
    start: { x: 0.822, y: 0.365 },
    end: { x: 0.968, y: 0.315 },
    sag: 0.03,
    bulbCount: 11,
    bulbSize: 1.05,
  },
  {
    id: 'str_brick_eave',
    label: 'Brick Roof Eave',
    start: { x: 0.222, y: 0.348 },
    end: { x: 0.326, y: 0.395 },
    sag: 0.015,
    bulbCount: 9,
    bulbSize: 0.82,
  },
];

export function cloneDefaultTuning(): BackgroundTuningConfig {
  return {
    version: 1,
    lights: DEFAULT_LIGHT_POINTS.map((l) => ({ ...l })),
    chimneys: DEFAULT_CHIMNEYS.map((c) => ({ ...c })),
    strings: DEFAULT_HOLIDAY_STRINGS.map((s) => ({
      ...s,
      start: { ...s.start },
      end: { ...s.end },
    })),
    bridge: {
      left: { ...DEFAULT_BRIDGE_PATH.left },
      peak: { ...DEFAULT_BRIDGE_PATH.peak },
      right: { ...DEFAULT_BRIDGE_PATH.right },
    },
  };
}

export function loadTuningConfig(): BackgroundTuningConfig {
  try {
    const raw = window.localStorage.getItem(TUNING_STORAGE_KEY);
    if (!raw) return cloneDefaultTuning();
    const parsed = JSON.parse(raw) as BackgroundTuningConfig;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.lights) ||
      !Array.isArray(parsed.chimneys) ||
      !Array.isArray(parsed.strings) ||
      !parsed.bridge
    ) {
      return cloneDefaultTuning();
    }
    return parsed;
  } catch {
    return cloneDefaultTuning();
  }
}

export function saveTuningConfig(cfg: BackgroundTuningConfig): void {
  try {
    window.localStorage.setItem(TUNING_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetTuningConfig(): BackgroundTuningConfig {
  try {
    window.localStorage.removeItem(TUNING_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return cloneDefaultTuning();
}
