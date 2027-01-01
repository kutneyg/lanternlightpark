import {
  BackgroundTuningConfig,
  BridgePath,
  ChimneyPoint,
  HolidayLightString,
  LightGlowPoint,
  PerSceneTuningMap,
  SceneId,
} from './types';

export const LEGACY_TUNING_STORAGE_KEY = 'lanternlight-park-tuning-v1';
export const TUNING_STORAGE_KEY = 'lanternlight-park-tuning-v2';

/**
 * Vintage muted Christmas light bulb palette — cohesive with the warm oil-painted twilight scenes.
 */
export const HOLIDAY_BULB_PALETTE = [
  { core: '#fff5da', glow: '255, 224, 152' }, // warm white
  { core: '#e88b7d', glow: '225, 102, 86' },  // muted red
  { core: '#93cfa8', glow: '110, 194, 140' }, // soft pine green
  { core: '#ffd085', glow: '255, 188, 92' },  // warm amber
  { core: '#9ec4eb', glow: '122, 174, 232' }, // gentle twilight blue
];

// --- Scene 1: Lanternlight Park ---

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

  // Clock tower & warm windows
  { id: 'win_clock', label: 'Clock Tower', x: 0.427, y: 0.240, radius: 0.032, baseAlpha: 0.17, pulseSpeed: 0.55, pulseAmp: 0.04, phase: 0.4, color: '255, 212, 134', kind: 'window', canToggle: false },
  { id: 'win_brick_1', label: 'Brick Win 1', x: 0.228, y: 0.445, radius: 0.026, baseAlpha: 0.16, pulseSpeed: 0.65, pulseAmp: 0.04, phase: 1.2, color: '255, 192, 108', kind: 'window', canToggle: true },
  { id: 'win_brick_2', label: 'Brick Win 2', x: 0.264, y: 0.445, radius: 0.026, baseAlpha: 0.17, pulseSpeed: 0.72, pulseAmp: 0.045, phase: 2.7, color: '255, 192, 108', kind: 'window', canToggle: true },
  { id: 'win_brick_3', label: 'Brick Win 3', x: 0.295, y: 0.448, radius: 0.022, baseAlpha: 0.15, pulseSpeed: 0.6, pulseAmp: 0.035, phase: 3.9, color: '255, 192, 108', kind: 'window', canToggle: true },
  { id: 'win_brick_4', label: 'Brick Door 1', x: 0.258, y: 0.515, radius: 0.032, baseAlpha: 0.19, pulseSpeed: 0.78, pulseAmp: 0.045, phase: 0.9, color: '255, 188, 104', kind: 'window', canToggle: false },
  { id: 'win_brick_5', label: 'Brick Door 2', x: 0.305, y: 0.520, radius: 0.028, baseAlpha: 0.16, pulseSpeed: 0.58, pulseAmp: 0.04, phase: 4.4, color: '255, 188, 104', kind: 'window', canToggle: true },
  { id: 'win_brick_6', label: 'Brick Left', x: 0.172, y: 0.425, radius: 0.024, baseAlpha: 0.14, pulseSpeed: 0.5, pulseAmp: 0.035, phase: 2.1, color: '255, 188, 104', kind: 'window', canToggle: true },
  { id: 'win_town_1', label: 'Townhouse 1', x: 0.372, y: 0.365, radius: 0.024, baseAlpha: 0.14, pulseSpeed: 0.62, pulseAmp: 0.038, phase: 3.3, color: '255, 196, 118', kind: 'window', canToggle: true },
  { id: 'win_town_2', label: 'Townhouse 2', x: 0.400, y: 0.382, radius: 0.024, baseAlpha: 0.13, pulseSpeed: 0.68, pulseAmp: 0.035, phase: 5.1, color: '255, 196, 118', kind: 'window', canToggle: true },
  { id: 'win_sky_1', label: 'Skyline Left', x: 0.496, y: 0.232, radius: 0.038, baseAlpha: 0.11, pulseSpeed: 0.42, pulseAmp: 0.03, phase: 1.5, color: '255, 208, 136', kind: 'window', canToggle: true },
  { id: 'win_sky_2', label: 'Skyline Right', x: 0.712, y: 0.235, radius: 0.038, baseAlpha: 0.11, pulseSpeed: 0.48, pulseAmp: 0.03, phase: 4.1, color: '255, 208, 136', kind: 'window', canToggle: true },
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
  { id: 'str_bridge_left', label: 'Bridge Left', start: { x: 0.438, y: 0.468 }, end: { x: 0.586, y: 0.442 }, sag: 0.02, bulbCount: 11, bulbSize: 0.9 },
  { id: 'str_bridge_right', label: 'Bridge Right', start: { x: 0.586, y: 0.442 }, end: { x: 0.734, y: 0.468 }, sag: 0.02, bulbCount: 11, bulbSize: 0.9 },
  { id: 'str_left_tree', label: 'Left Tree Bough', start: { x: 0.028, y: 0.355 }, end: { x: 0.148, y: 0.415 }, sag: 0.028, bulbCount: 10, bulbSize: 1.05 },
  { id: 'str_right_tree', label: 'Right Evergreen', start: { x: 0.822, y: 0.365 }, end: { x: 0.968, y: 0.315 }, sag: 0.03, bulbCount: 11, bulbSize: 1.05 },
  { id: 'str_brick_eave', label: 'Brick Roof Eave', start: { x: 0.222, y: 0.348 }, end: { x: 0.326, y: 0.395 }, sag: 0.015, bulbCount: 9, bulbSize: 0.82 },
];

// --- Scene 2: Alpine Gazebo (Mountains) ---

const MOUNTAIN_LIGHTS: LightGlowPoint[] = [
  // Gazebo center hanging lantern & warm interior snow glow
  { id: 'm_gazebo_lantern', label: 'Gazebo Lantern', x: 0.732, y: 0.533, radius: 0.105, baseAlpha: 0.34, pulseSpeed: 1.15, pulseAmp: 0.068, phase: 0.4, color: '255, 206, 118', kind: 'lamp' },
  { id: 'm_gazebo_core', label: 'Gazebo Flame', x: 0.732, y: 0.533, radius: 0.03, baseAlpha: 0.46, pulseSpeed: 2.25, pulseAmp: 0.075, phase: 1.2, color: '255, 238, 186', kind: 'lamp' },
  { id: 'm_gazebo_floor', label: 'Gazebo Floor Glow', x: 0.726, y: 0.652, radius: 0.095, baseAlpha: 0.17, pulseSpeed: 0.85, pulseAmp: 0.036, phase: 2.1, color: '255, 202, 120', kind: 'lamp' },
  { id: 'm_gazebo_snow', label: 'Gazebo Snow Spill', x: 0.695, y: 0.722, radius: 0.09, baseAlpha: 0.11, pulseSpeed: 0.72, pulseAmp: 0.025, phase: 3.3, color: '255, 208, 134', kind: 'lamp' },

  // Big decorated Christmas tree
  { id: 'm_tree_star', label: 'Tree Star', x: 0.595, y: 0.278, radius: 0.048, baseAlpha: 0.36, pulseSpeed: 1.55, pulseAmp: 0.085, phase: 0.7, color: '255, 234, 168', kind: 'lamp' },
  { id: 'm_tree_top', label: 'Big Tree Upper', x: 0.593, y: 0.375, radius: 0.056, baseAlpha: 0.19, pulseSpeed: 1.12, pulseAmp: 0.05, phase: 1.4, color: '255, 204, 118', kind: 'lamp' },
  { id: 'm_tree_mid_l', label: 'Big Tree Left', x: 0.562, y: 0.475, radius: 0.055, baseAlpha: 0.19, pulseSpeed: 1.32, pulseAmp: 0.055, phase: 2.6, color: '255, 198, 112', kind: 'lamp' },
  { id: 'm_tree_mid_r', label: 'Big Tree Right', x: 0.62, y: 0.475, radius: 0.054, baseAlpha: 0.19, pulseSpeed: 1.18, pulseAmp: 0.05, phase: 3.4, color: '255, 206, 122', kind: 'lamp' },
  { id: 'm_tree_low', label: 'Big Tree Base', x: 0.585, y: 0.582, radius: 0.072, baseAlpha: 0.18, pulseSpeed: 0.96, pulseAmp: 0.045, phase: 4.1, color: '255, 202, 116', kind: 'lamp' },

  // Companion smaller lit pine tree
  { id: 'm_smtree_top', label: 'Small Tree Top', x: 0.497, y: 0.475, radius: 0.046, baseAlpha: 0.19, pulseSpeed: 1.35, pulseAmp: 0.052, phase: 0.9, color: '255, 204, 118', kind: 'lamp' },
  { id: 'm_smtree_low', label: 'Small Tree Low', x: 0.495, y: 0.578, radius: 0.052, baseAlpha: 0.17, pulseSpeed: 1.15, pulseAmp: 0.045, phase: 2.9, color: '255, 198, 114', kind: 'lamp' },

  // Distant mountain hillside cabins (some softly fade on/off)
  { id: 'm_cabin_1', label: 'Upper Cabin 1', x: 0.241, y: 0.422, radius: 0.024, baseAlpha: 0.21, pulseSpeed: 0.62, pulseAmp: 0.042, phase: 0.5, color: '255, 198, 112', kind: 'window', canToggle: false },
  { id: 'm_cabin_2', label: 'Upper Cabin 2', x: 0.268, y: 0.428, radius: 0.022, baseAlpha: 0.19, pulseSpeed: 0.72, pulseAmp: 0.04, phase: 1.8, color: '255, 198, 112', kind: 'window', canToggle: true },
  { id: 'm_cabin_3', label: 'Upper Cabin 3', x: 0.292, y: 0.432, radius: 0.018, baseAlpha: 0.17, pulseSpeed: 0.58, pulseAmp: 0.036, phase: 3.1, color: '255, 198, 112', kind: 'window', canToggle: true },
  { id: 'm_cabin_4', label: 'Lower Cabin 1', x: 0.354, y: 0.49, radius: 0.022, baseAlpha: 0.2, pulseSpeed: 0.66, pulseAmp: 0.04, phase: 4.2, color: '255, 198, 112', kind: 'window', canToggle: true },
  { id: 'm_cabin_5', label: 'Lower Cabin 2', x: 0.388, y: 0.488, radius: 0.018, baseAlpha: 0.17, pulseSpeed: 0.54, pulseAmp: 0.035, phase: 5.0, color: '255, 198, 112', kind: 'window', canToggle: true },
];

const MOUNTAIN_CHIMNEYS: ChimneyPoint[] = [
  { id: 'm_chim_1', label: 'Upper Cabin Chimney', x: 0.242, y: 0.402, scale: 0.58 },
  { id: 'm_chim_2', label: 'Lower Cabin Chimney', x: 0.356, y: 0.466, scale: 0.52 },
];

const MOUNTAIN_WALKER_PATH: BridgePath = {
  left: { x: 0.28, y: 0.655 },
  peak: { x: 0.45, y: 0.635 },
  right: { x: 0.6, y: 0.66 },
};

const MOUNTAIN_STRINGS: HolidayLightString[] = [
  { id: 'm_str_gaz_l', label: 'Gazebo Eave Left', start: { x: 0.642, y: 0.506 }, end: { x: 0.732, y: 0.515 }, sag: 0.011, bulbCount: 9, bulbSize: 0.76 },
  { id: 'm_str_gaz_r', label: 'Gazebo Eave Right', start: { x: 0.732, y: 0.515 }, end: { x: 0.834, y: 0.5 }, sag: 0.011, bulbCount: 9, bulbSize: 0.76 },
  { id: 'm_str_rail_l', label: 'Gazebo Rail Left', start: { x: 0.658, y: 0.616 }, end: { x: 0.692, y: 0.625 }, sag: 0.008, bulbCount: 5, bulbSize: 0.66 },
  { id: 'm_str_rail_r', label: 'Gazebo Rail Right', start: { x: 0.768, y: 0.625 }, end: { x: 0.808, y: 0.61 }, sag: 0.008, bulbCount: 5, bulbSize: 0.66 },
  { id: 'm_str_tree_1', label: 'Big Tree Garland A', start: { x: 0.562, y: 0.398 }, end: { x: 0.622, y: 0.402 }, sag: 0.015, bulbCount: 7, bulbSize: 0.78 },
  { id: 'm_str_tree_2', label: 'Big Tree Garland B', start: { x: 0.542, y: 0.492 }, end: { x: 0.642, y: 0.495 }, sag: 0.019, bulbCount: 9, bulbSize: 0.84 },
  { id: 'm_str_tree_3', label: 'Big Tree Garland C', start: { x: 0.525, y: 0.582 }, end: { x: 0.648, y: 0.585 }, sag: 0.02, bulbCount: 10, bulbSize: 0.85 },
  { id: 'm_str_smtree', label: 'Small Tree Garland', start: { x: 0.468, y: 0.535 }, end: { x: 0.526, y: 0.538 }, sag: 0.014, bulbCount: 6, bulbSize: 0.72 },
];

// --- Scene 3: Lantern Village ---

const VILLAGE_LIGHTS: LightGlowPoint[] = [
  // Big village Christmas tree
  { id: 'v_tree_star', label: 'Tree Star', x: 0.369, y: 0.168, radius: 0.056, baseAlpha: 0.38, pulseSpeed: 1.5, pulseAmp: 0.085, phase: 0.4, color: '255, 236, 174', kind: 'lamp' },
  { id: 'v_tree_upper', label: 'Tree Upper', x: 0.367, y: 0.295, radius: 0.06, baseAlpha: 0.19, pulseSpeed: 1.15, pulseAmp: 0.05, phase: 1.5, color: '255, 206, 118', kind: 'lamp' },
  { id: 'v_tree_mid_l', label: 'Tree Mid Left', x: 0.34, y: 0.415, radius: 0.055, baseAlpha: 0.19, pulseSpeed: 1.28, pulseAmp: 0.05, phase: 2.3, color: '255, 202, 114', kind: 'lamp' },
  { id: 'v_tree_mid_r', label: 'Tree Mid Right', x: 0.394, y: 0.418, radius: 0.055, baseAlpha: 0.18, pulseSpeed: 1.08, pulseAmp: 0.048, phase: 3.1, color: '255, 202, 114', kind: 'lamp' },
  { id: 'v_tree_low', label: 'Tree Base', x: 0.358, y: 0.528, radius: 0.072, baseAlpha: 0.19, pulseSpeed: 0.92, pulseAmp: 0.045, phase: 4.0, color: '255, 198, 112', kind: 'lamp' },
  { id: 'v_smtree_top', label: 'Small Tree Top', x: 0.463, y: 0.398, radius: 0.044, baseAlpha: 0.18, pulseSpeed: 1.32, pulseAmp: 0.05, phase: 0.8, color: '255, 204, 118', kind: 'lamp' },
  { id: 'v_smtree_low', label: 'Small Tree Low', x: 0.468, y: 0.498, radius: 0.048, baseAlpha: 0.17, pulseSpeed: 1.12, pulseAmp: 0.045, phase: 2.6, color: '255, 198, 112', kind: 'lamp' },

  // Left cottage windows & porch lamp
  { id: 'v_l_attic', label: 'Left Attic', x: 0.214, y: 0.395, radius: 0.028, baseAlpha: 0.22, pulseSpeed: 0.65, pulseAmp: 0.045, phase: 1.0, color: '255, 196, 108', kind: 'window', canToggle: true },
  { id: 'v_l_win1', label: 'Left Win 1', x: 0.168, y: 0.468, radius: 0.028, baseAlpha: 0.22, pulseSpeed: 0.72, pulseAmp: 0.045, phase: 1.9, color: '255, 194, 108', kind: 'window', canToggle: false },
  { id: 'v_l_win2', label: 'Left Win 2', x: 0.194, y: 0.468, radius: 0.026, baseAlpha: 0.21, pulseSpeed: 0.6, pulseAmp: 0.04, phase: 2.7, color: '255, 194, 108', kind: 'window', canToggle: true },
  { id: 'v_l_porch', label: 'Left Porch Lamp', x: 0.235, y: 0.474, radius: 0.04, baseAlpha: 0.26, pulseSpeed: 1.4, pulseAmp: 0.062, phase: 0.3, color: '255, 206, 118', kind: 'lamp' },
  { id: 'v_l_side', label: 'Left Side Win', x: 0.276, y: 0.476, radius: 0.024, baseAlpha: 0.17, pulseSpeed: 0.58, pulseAmp: 0.035, phase: 3.8, color: '255, 194, 108', kind: 'window', canToggle: true },

  // Distant center cottage
  { id: 'v_c_win1', label: 'Center Win 1', x: 0.514, y: 0.456, radius: 0.022, baseAlpha: 0.16, pulseSpeed: 0.55, pulseAmp: 0.035, phase: 1.4, color: '255, 196, 112', kind: 'window', canToggle: true },
  { id: 'v_c_win2', label: 'Center Win 2', x: 0.536, y: 0.456, radius: 0.022, baseAlpha: 0.16, pulseSpeed: 0.64, pulseAmp: 0.035, phase: 4.5, color: '255, 196, 112', kind: 'window', canToggle: true },
  { id: 'v_c_win3', label: 'Center Win 3', x: 0.556, y: 0.458, radius: 0.02, baseAlpha: 0.15, pulseSpeed: 0.58, pulseAmp: 0.035, phase: 2.1, color: '255, 196, 112', kind: 'window', canToggle: true },

  // Mid-right cottage
  { id: 'v_mr_attic', label: 'Mid-Right Attic', x: 0.678, y: 0.422, radius: 0.024, baseAlpha: 0.2, pulseSpeed: 0.62, pulseAmp: 0.04, phase: 2.2, color: '255, 198, 112', kind: 'window', canToggle: true },
  { id: 'v_mr_win1', label: 'Mid-Right Annex', x: 0.594, y: 0.486, radius: 0.024, baseAlpha: 0.19, pulseSpeed: 0.7, pulseAmp: 0.04, phase: 3.4, color: '255, 198, 112', kind: 'window', canToggle: true },
  { id: 'v_mr_win1b', label: 'Mid-Right Win 1', x: 0.618, y: 0.486, radius: 0.024, baseAlpha: 0.19, pulseSpeed: 0.66, pulseAmp: 0.038, phase: 1.1, color: '255, 198, 112', kind: 'window', canToggle: true },
  { id: 'v_mr_win2', label: 'Mid-Right Win 2', x: 0.658, y: 0.482, radius: 0.026, baseAlpha: 0.2, pulseSpeed: 0.58, pulseAmp: 0.04, phase: 0.6, color: '255, 198, 112', kind: 'window', canToggle: false },
  { id: 'v_mr_win3', label: 'Mid-Right Win 3', x: 0.684, y: 0.484, radius: 0.024, baseAlpha: 0.18, pulseSpeed: 0.68, pulseAmp: 0.04, phase: 4.9, color: '255, 198, 112', kind: 'window', canToggle: true },

  // Far-right red cottage
  { id: 'v_r_attic', label: 'Red Attic', x: 0.785, y: 0.402, radius: 0.028, baseAlpha: 0.22, pulseSpeed: 0.65, pulseAmp: 0.045, phase: 1.6, color: '255, 198, 112', kind: 'window', canToggle: true },
  { id: 'v_r_porch', label: 'Red Porch Lamp', x: 0.748, y: 0.494, radius: 0.044, baseAlpha: 0.28, pulseSpeed: 1.5, pulseAmp: 0.064, phase: 2.9, color: '255, 206, 118', kind: 'lamp' },
  { id: 'v_r_door', label: 'Red Door', x: 0.774, y: 0.502, radius: 0.03, baseAlpha: 0.2, pulseSpeed: 0.62, pulseAmp: 0.04, phase: 0.9, color: '255, 196, 110', kind: 'window', canToggle: false },
  { id: 'v_r_win1', label: 'Red Win 1', x: 0.81, y: 0.498, radius: 0.03, baseAlpha: 0.22, pulseSpeed: 0.72, pulseAmp: 0.045, phase: 3.6, color: '255, 198, 112', kind: 'window', canToggle: true },
  { id: 'v_r_win2', label: 'Red Win 2', x: 0.858, y: 0.498, radius: 0.028, baseAlpha: 0.21, pulseSpeed: 0.58, pulseAmp: 0.04, phase: 4.3, color: '255, 198, 112', kind: 'window', canToggle: true },
  { id: 'v_r_win3', label: 'Red Side Door', x: 0.902, y: 0.508, radius: 0.024, baseAlpha: 0.16, pulseSpeed: 0.64, pulseAmp: 0.038, phase: 5.1, color: '255, 196, 110', kind: 'window', canToggle: true },
];

const VILLAGE_CHIMNEYS: ChimneyPoint[] = [
  { id: 'v_chim_left', label: 'Left Cottage Chimney', x: 0.172, y: 0.322, scale: 0.95 },
  { id: 'v_chim_center', label: 'Center Cottage Chimney', x: 0.534, y: 0.396, scale: 0.62 },
  { id: 'v_chim_mid', label: 'Mid Cottage Chimney', x: 0.658, y: 0.354, scale: 0.82 },
  { id: 'v_chim_right', label: 'Red Cottage Chimney', x: 0.848, y: 0.312, scale: 1.05 },
];

const VILLAGE_WALKER_PATH: BridgePath = {
  left: { x: 0.47, y: 0.55 },
  peak: { x: 0.59, y: 0.562 },
  right: { x: 0.72, y: 0.595 },
};

const VILLAGE_STRINGS: HolidayLightString[] = [
  { id: 'v_str_l1', label: 'Left Gable A', start: { x: 0.176, y: 0.432 }, end: { x: 0.216, y: 0.344 }, sag: 0.008, bulbCount: 7, bulbSize: 0.72 },
  { id: 'v_str_l2', label: 'Left Gable B', start: { x: 0.216, y: 0.344 }, end: { x: 0.258, y: 0.428 }, sag: 0.008, bulbCount: 7, bulbSize: 0.72 },
  { id: 'v_str_mr1', label: 'Mid Cottage A', start: { x: 0.625, y: 0.432 }, end: { x: 0.658, y: 0.362 }, sag: 0.007, bulbCount: 6, bulbSize: 0.68 },
  { id: 'v_str_mr2', label: 'Mid Cottage B', start: { x: 0.658, y: 0.362 }, end: { x: 0.712, y: 0.435 }, sag: 0.007, bulbCount: 6, bulbSize: 0.68 },
  { id: 'v_str_r1', label: 'Red Gable A', start: { x: 0.732, y: 0.44 }, end: { x: 0.79, y: 0.326 }, sag: 0.009, bulbCount: 9, bulbSize: 0.78 },
  { id: 'v_str_r2', label: 'Red Gable B', start: { x: 0.79, y: 0.326 }, end: { x: 0.856, y: 0.444 }, sag: 0.009, bulbCount: 9, bulbSize: 0.78 },
  { id: 'v_str_rshed', label: 'Red Shed Eave', start: { x: 0.856, y: 0.444 }, end: { x: 0.946, y: 0.458 }, sag: 0.01, bulbCount: 7, bulbSize: 0.72 },
  { id: 'v_str_tree_1', label: 'Village Tree A', start: { x: 0.335, y: 0.312 }, end: { x: 0.398, y: 0.316 }, sag: 0.015, bulbCount: 7, bulbSize: 0.76 },
  { id: 'v_str_tree_2', label: 'Village Tree B', start: { x: 0.312, y: 0.428 }, end: { x: 0.418, y: 0.432 }, sag: 0.019, bulbCount: 9, bulbSize: 0.84 },
  { id: 'v_str_tree_3', label: 'Village Tree C', start: { x: 0.294, y: 0.532 }, end: { x: 0.434, y: 0.526 }, sag: 0.02, bulbCount: 10, bulbSize: 0.86 },
];

function cloneConfig(cfg: BackgroundTuningConfig): BackgroundTuningConfig {
  return {
    version: 1,
    lights: cfg.lights.map((l) => ({ ...l })),
    chimneys: cfg.chimneys.map((c) => ({ ...c })),
    strings: cfg.strings.map((s) => ({
      ...s,
      start: { ...s.start },
      end: { ...s.end },
    })),
    bridge: {
      left: { ...cfg.bridge.left },
      peak: { ...cfg.bridge.peak },
      right: { ...cfg.bridge.right },
    },
  };
}

export function cloneDefaultTuning(sceneId: SceneId = 'park'): BackgroundTuningConfig {
  if (sceneId === 'mountains') {
    return cloneConfig({
      version: 1,
      lights: MOUNTAIN_LIGHTS,
      chimneys: MOUNTAIN_CHIMNEYS,
      strings: MOUNTAIN_STRINGS,
      bridge: MOUNTAIN_WALKER_PATH,
    });
  }
  if (sceneId === 'village') {
    return cloneConfig({
      version: 1,
      lights: VILLAGE_LIGHTS,
      chimneys: VILLAGE_CHIMNEYS,
      strings: VILLAGE_STRINGS,
      bridge: VILLAGE_WALKER_PATH,
    });
  }
  return cloneConfig({
    version: 1,
    lights: DEFAULT_LIGHT_POINTS,
    chimneys: DEFAULT_CHIMNEYS,
    strings: DEFAULT_HOLIDAY_STRINGS,
    bridge: DEFAULT_BRIDGE_PATH,
  });
}

function isValidConfig(parsed: unknown): parsed is BackgroundTuningConfig {
  if (!parsed || typeof parsed !== 'object') return false;
  const p = parsed as BackgroundTuningConfig;
  return (
    p.version === 1 &&
    Array.isArray(p.lights) &&
    Array.isArray(p.chimneys) &&
    Array.isArray(p.strings) &&
    !!p.bridge
  );
}

function readAllTuningMap(): Partial<PerSceneTuningMap> {
  try {
    const raw = window.localStorage.getItem(TUNING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PerSceneTuningMap>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

export function loadTuningConfig(sceneId: SceneId = 'park'): BackgroundTuningConfig {
  const map = readAllTuningMap();
  const saved = map[sceneId];
  if (isValidConfig(saved)) {
    return cloneConfig(saved);
  }

  // Gracefully migrate legacy v1 park tuning if present
  if (sceneId === 'park') {
    try {
      const legacyRaw = window.localStorage.getItem(LEGACY_TUNING_STORAGE_KEY);
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw);
        if (isValidConfig(legacyParsed)) {
          return cloneConfig(legacyParsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  return cloneDefaultTuning(sceneId);
}

export function saveTuningConfig(
  sceneId: SceneId,
  cfg: BackgroundTuningConfig
): void {
  try {
    const map = readAllTuningMap();
    map[sceneId] = cfg;
    window.localStorage.setItem(TUNING_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetTuningConfig(sceneId: SceneId): BackgroundTuningConfig {
  try {
    const map = readAllTuningMap();
    delete map[sceneId];
    window.localStorage.setItem(TUNING_STORAGE_KEY, JSON.stringify(map));
    if (sceneId === 'park') {
      window.localStorage.removeItem(LEGACY_TUNING_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
  return cloneDefaultTuning(sceneId);
}
