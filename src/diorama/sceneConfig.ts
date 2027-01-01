import { CreationMeta, CreationType, SceneDefinition, SceneId, Vec2 } from './types';

const BASE_URL = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

export const SCENE_ASPECT = 16 / 9;

export const CHARACTER_IDLE_ASSET = `${BASE_URL}assets/aistudio/chibi_character_533d1e9e.png`;
export const CHARACTER_ROLL_ASSET = `${BASE_URL}assets/aistudio/chibi_character_roll_6af99316.png`;
export const PUPPY_STANDING_ASSET = `${BASE_URL}assets/aistudio/puppy_standing_bd4d6070.png`;
export const PUPPY_SITTING_ASSET = `${BASE_URL}assets/aistudio/puppy_346a6f2d.png`;

export const MAX_PARK_CREATIONS = 24;
export const BLIZZARD_DURATION = 4.0;
export const STORAGE_KEY = 'lanternlight-park-diorama-v1';
export const SCENE_STORAGE_KEY = 'lanternlight-park-scene-v1';

export const SCENE_ORDER: SceneId[] = ['park', 'mountains', 'village'];

export const SCENES: Record<SceneId, SceneDefinition> = {
  park: {
    id: 'park',
    label: 'Lanternlight Park',
    assetPath: `${BASE_URL}assets/aistudio/background_snow_image_9da43647.jpeg`,
    hasBridge: true,
    defaultFocusSpot: { x: 0.48, y: 0.855 },
    walkablePolygon: [
      { x: 0.08, y: 0.83 },
      { x: 0.23, y: 0.815 },
      { x: 0.275, y: 0.725 },
      { x: 0.345, y: 0.708 },
      { x: 0.415, y: 0.735 },
      { x: 0.50, y: 0.768 },
      { x: 0.59, y: 0.785 },
      { x: 0.675, y: 0.78 },
      { x: 0.745, y: 0.745 },
      { x: 0.775, y: 0.785 },
      { x: 0.77, y: 0.84 },
      { x: 0.895, y: 0.85 },
      { x: 0.925, y: 0.945 },
      { x: 0.065, y: 0.945 },
    ],
    obstacles: [
      { x: 0.185, y: 0.76, rx: 0.075, ry: 0.055 }, // left bench + lamppost
      { x: 0.845, y: 0.775, rx: 0.078, ry: 0.065 }, // right bench
      { x: 0.045, y: 0.79, rx: 0.06, ry: 0.065 }, // left snow bush
    ],
  },
  mountains: {
    id: 'mountains',
    label: 'Alpine Gazebo',
    assetPath: `${BASE_URL}assets/aistudio/background_snow_mountains_9abd24c9.jpeg`,
    hasBridge: false,
    defaultFocusSpot: { x: 0.45, y: 0.85 },
    walkablePolygon: [
      { x: 0.16, y: 0.74 },
      { x: 0.34, y: 0.72 },
      { x: 0.52, y: 0.72 },
      { x: 0.65, y: 0.76 },
      { x: 0.84, y: 0.78 },
      { x: 0.91, y: 0.83 },
      { x: 0.91, y: 0.945 },
      { x: 0.08, y: 0.945 },
      { x: 0.08, y: 0.84 },
    ],
    obstacles: [
      { x: 0.735, y: 0.735, rx: 0.095, ry: 0.055 }, // gazebo steps & shrubs
      { x: 0.10, y: 0.79, rx: 0.08, ry: 0.07 }, // foreground-left snow pine
      { x: 0.89, y: 0.86, rx: 0.075, ry: 0.055 }, // foreground-right snow bush
    ],
  },
  village: {
    id: 'village',
    label: 'Lantern Village',
    assetPath: `${BASE_URL}assets/aistudio/background_snow_village_51948917.jpeg`,
    hasBridge: false,
    defaultFocusSpot: { x: 0.52, y: 0.83 },
    walkablePolygon: [
      { x: 0.10, y: 0.72 },
      { x: 0.28, y: 0.70 },
      { x: 0.46, y: 0.69 },
      { x: 0.66, y: 0.70 },
      { x: 0.88, y: 0.73 },
      { x: 0.92, y: 0.945 },
      { x: 0.065, y: 0.945 },
    ],
    obstacles: [
      { x: 0.365, y: 0.63, rx: 0.09, ry: 0.065 }, // village tree base
      { x: 0.89, y: 0.67, rx: 0.07, ry: 0.06 }, // right fence & bush
    ],
  },
};

export const CREATION_TYPES: CreationType[] = [
  'snowman',
  'igloo',
  'ducks',
  'fort',
  'snowpuppy',
  'snowcastle',
];

export const CREATION_META: Record<CreationType, CreationMeta> = {
  snowman: {
    type: 'snowman',
    label: 'Classic Snowman',
    actionLabel: 'Rolling a snowman...',
    admireLabel: 'Admiring the snowman',
    assetPath: `${BASE_URL}assets/aistudio/snowman_a74bbdca.png`,
    baseHeightFrac: 0.145,
    buildDuration: 15,
    collisionRadius: 0.056,
    shadowWidthFrac: 0.72,
  },
  igloo: {
    type: 'igloo',
    label: 'Mini Igloo',
    actionLabel: 'Shaping a mini igloo...',
    admireLabel: 'Warming by the igloo',
    assetPath: `${BASE_URL}assets/aistudio/igloo_8590da02.png`,
    baseHeightFrac: 0.118,
    buildDuration: 18,
    collisionRadius: 0.072,
    shadowWidthFrac: 0.88,
    hasLanternGlow: true,
    lanternOffset: { x: -0.14, y: -0.22 },
  },
  fort: {
    type: 'fort',
    label: 'Snow Fort',
    actionLabel: 'Stacking a snow fort...',
    admireLabel: 'Inspecting the snow fort',
    assetPath: `${BASE_URL}assets/aistudio/fort_fc906ddd.png`,
    baseHeightFrac: 0.115,
    buildDuration: 19,
    collisionRadius: 0.078,
    shadowWidthFrac: 0.9,
  },
  ducks: {
    type: 'ducks',
    label: 'Snow Ducks',
    actionLabel: 'Sculpting snow ducks...',
    admireLabel: 'Smiling at the snow ducks',
    assetPath: `${BASE_URL}assets/aistudio/snowducks_7873ba35.png`,
    baseHeightFrac: 0.078,
    buildDuration: 12,
    collisionRadius: 0.052,
    shadowWidthFrac: 0.86,
  },
  snowpuppy: {
    type: 'snowpuppy',
    label: 'Snow Puppy',
    actionLabel: 'Sculpting a snow puppy...',
    admireLabel: 'Admiring the snow puppy',
    assetPath: `${BASE_URL}assets/aistudio/snowpuppy_8e177595.png`,
    baseHeightFrac: 0.095,
    buildDuration: 13,
    collisionRadius: 0.052,
    shadowWidthFrac: 0.82,
  },
  snowcastle: {
    type: 'snowcastle',
    label: 'Snow Castle',
    actionLabel: 'Building a snow castle...',
    admireLabel: 'Admiring the snow castle',
    assetPath: `${BASE_URL}assets/aistudio/snowcastle_b29771c2.png`,
    baseHeightFrac: 0.172,
    buildDuration: 22,
    collisionRadius: 0.092,
    shadowWidthFrac: 0.92,
  },
};

export const CHARACTER_BASE_HEIGHT_FRAC = 0.138;
export const CHARACTER_WALK_SPEED = 0.068;

export const PUPPY_BASE_HEIGHT_FRAC = 0.078;
export const PUPPY_TROT_SPEED = 0.092;

// Default park polygon/obstacles aliases kept for backward compatibility
export const WALKABLE_POLYGON: Vec2[] = SCENES.park.walkablePolygon;
export const OBSTACLES = SCENES.park.obstacles;

export function getPerspectiveScale(y: number): number {
  const t = Math.max(0, Math.min(1, (y - 0.70) / 0.25));
  return 0.76 + t * 0.38;
}

export function isPointInWalkableArea(
  x: number,
  y: number,
  sceneId: SceneId = 'park'
): boolean {
  const scene = SCENES[sceneId] || SCENES.park;
  const poly = scene.walkablePolygon;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;

    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  if (!inside) return false;

  for (const obs of scene.obstacles) {
    const dx = (x - obs.x) / obs.rx;
    const dy = (y - obs.y) / obs.ry;
    if (dx * dx + dy * dy < 1) return false;
  }
  return true;
}

export function clampToWalkableArea(
  x: number,
  y: number,
  sceneId: SceneId = 'park'
): Vec2 {
  const scene = SCENES[sceneId] || SCENES.park;
  const cx = Math.max(0.08, Math.min(0.91, x));
  const cy = Math.max(0.70, Math.min(0.935, y));
  if (isPointInWalkableArea(cx, cy, sceneId)) {
    return { x: cx, y: cy };
  }

  let best: Vec2 = { ...scene.defaultFocusSpot };
  let bestDist = Infinity;
  const centroid = scene.defaultFocusSpot;
  const poly = scene.walkablePolygon;

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby || 1;
    const t = Math.max(0, Math.min(1, ((cx - a.x) * abx + (cy - a.y) * aby) / lenSq));
    const px = a.x + abx * t;
    const py = a.y + aby * t;
    const nx = px + (centroid.x - px) * 0.08;
    const ny = py + (centroid.y - py) * 0.08;
    const d = (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy);
    if (d < bestDist && isPointInWalkableArea(nx, ny, sceneId)) {
      bestDist = d;
      best = { x: nx, y: ny };
    }
  }
  return best;
}

export function loadSavedSceneId(): SceneId {
  try {
    const raw = window.localStorage.getItem(SCENE_STORAGE_KEY);
    if (raw === 'park' || raw === 'mountains' || raw === 'village') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'park';
}

export function saveSceneId(sceneId: SceneId): void {
  try {
    window.localStorage.setItem(SCENE_STORAGE_KEY, sceneId);
  } catch {
    // Ignore storage errors
  }
}
