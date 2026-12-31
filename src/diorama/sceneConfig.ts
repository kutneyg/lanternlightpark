import { CreationMeta, CreationType, Vec2 } from './types';

const BASE_URL = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

export const SCENE_ASPECT = 16 / 9;
export const BACKGROUND_ASSET = `${BASE_URL}assets/aistudio/background_snow_image_9da43647.jpeg`;
export const CHARACTER_IDLE_ASSET = `${BASE_URL}assets/aistudio/chibi_character_533d1e9e.png`;
export const CHARACTER_ROLL_ASSET = `${BASE_URL}assets/aistudio/chibi_character_roll_6af99316.png`;

export const MAX_PARK_CREATIONS = 24;
export const BLIZZARD_DURATION = 4.0;
export const STORAGE_KEY = 'lanternlight-park-diorama-v1';

export const CREATION_TYPES: CreationType[] = ['snowman', 'igloo', 'ducks', 'fort'];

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
};

export const CHARACTER_BASE_HEIGHT_FRAC = 0.138;
export const CHARACTER_WALK_SPEED = 0.068;

/**
 * Walkable / buildable snowy park polygon in normalized 16:9 scene coordinates.
 * Traces the open foreground meadow while avoiding the pond, park benches, and trees.
 */
export const WALKABLE_POLYGON: Vec2[] = [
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
];

export const OBSTACLES: Array<{ x: number; y: number; rx: number; ry: number }> = [
  { x: 0.185, y: 0.76, rx: 0.075, ry: 0.055 }, // left bench + lamppost
  { x: 0.845, y: 0.775, rx: 0.078, ry: 0.065 }, // right bench
  { x: 0.045, y: 0.79, rx: 0.06, ry: 0.065 }, // left snow bush
];

export function getPerspectiveScale(y: number): number {
  const t = Math.max(0, Math.min(1, (y - 0.70) / 0.25));
  return 0.76 + t * 0.38;
}

export function isPointInWalkableArea(x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = WALKABLE_POLYGON.length - 1; i < WALKABLE_POLYGON.length; j = i++) {
    const xi = WALKABLE_POLYGON[i].x;
    const yi = WALKABLE_POLYGON[i].y;
    const xj = WALKABLE_POLYGON[j].x;
    const yj = WALKABLE_POLYGON[j].y;

    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  if (!inside) return false;

  for (const obs of OBSTACLES) {
    const dx = (x - obs.x) / obs.rx;
    const dy = (y - obs.y) / obs.ry;
    if (dx * dx + dy * dy < 1) return false;
  }
  return true;
}

export function clampToWalkableArea(x: number, y: number): Vec2 {
  const cx = Math.max(0.08, Math.min(0.91, x));
  const cy = Math.max(0.71, Math.min(0.935, y));
  if (isPointInWalkableArea(cx, cy)) {
    return { x: cx, y: cy };
  }

  let best: Vec2 = { x: 0.5, y: 0.855 };
  let bestDist = Infinity;
  const centroid = { x: 0.49, y: 0.855 };

  for (let i = 0; i < WALKABLE_POLYGON.length; i++) {
    const a = WALKABLE_POLYGON[i];
    const b = WALKABLE_POLYGON[(i + 1) % WALKABLE_POLYGON.length];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby || 1;
    const t = Math.max(0, Math.min(1, ((cx - a.x) * abx + (cy - a.y) * aby) / lenSq));
    const px = a.x + abx * t;
    const py = a.y + aby * t;
    const nx = px + (centroid.x - px) * 0.08;
    const ny = py + (centroid.y - py) * 0.08;
    const d = (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy);
    if (d < bestDist && isPointInWalkableArea(nx, ny)) {
      bestDist = d;
      best = { x: nx, y: ny };
    }
  }
  return best;
}
