import {
  CHARACTER_WALK_SPEED,
  CREATION_META,
  CREATION_TYPES,
  MAX_PARK_CREATIONS,
  STORAGE_KEY,
  clampToWalkableArea,
  isPointInWalkableArea,
} from './sceneConfig';
import {
  ActiveBuild,
  CharacterState,
  Creation,
  CreationType,
  PuppyState,
  SavedDioramaState,
  SceneId,
  Vec2,
} from './types';

function makeId(): string {
  return `cr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function pickNextCreationType(existing: Creation[]): CreationType {
  // Gently favor less-represented creation types so all 6 snow sculptures appear nicely
  const counts: Record<CreationType, number> = {
    snowman: 0,
    igloo: 0,
    ducks: 0,
    fort: 0,
    snowpuppy: 0,
    snowcastle: 0,
  };
  for (const c of existing) {
    counts[c.type] = (counts[c.type] || 0) + 1;
  }
  const minCount = Math.min(...CREATION_TYPES.map((t) => counts[t]));
  const preferred = CREATION_TYPES.filter((t) => counts[t] <= minCount + 1);
  return preferred[Math.floor(Math.random() * preferred.length)];
}

/**
 * Check whether a candidate spot is reasonably clear of existing creations.
 */
export function isSpotClear(
  x: number,
  y: number,
  type: CreationType,
  existing: Creation[],
  relaxFactor = 1.0,
  sceneId: SceneId = 'park'
): boolean {
  if (!isPointInWalkableArea(x, y, sceneId)) return false;
  const rNew = CREATION_META[type].collisionRadius * relaxFactor;
  for (const c of existing) {
    const rOther = CREATION_META[c.type].collisionRadius * relaxFactor;
    const dx = x - c.x;
    const dy = (y - c.y) * 1.95; // foreground ground is foreshortened vertically
    const minDist = rNew + rOther;
    if (dx * dx + dy * dy < minDist * minDist) {
      return false;
    }
  }
  return true;
}

/**
 * Finds a cozy open spot in the snowy foreground for the next snow sculpture.
 */
export function pickClearBuildSpot(
  existing: Creation[],
  type: CreationType,
  sceneId: SceneId = 'park'
): Vec2 | null {
  if (existing.length >= MAX_PARK_CREATIONS) return null;

  const relaxSteps = [1.05, 0.88, 0.74, 0.62];
  for (const relax of relaxSteps) {
    for (let attempt = 0; attempt < 90; attempt++) {
      const x = 0.1 + Math.random() * 0.8;
      const y = 0.71 + Math.random() * 0.22;
      if (isSpotClear(x, y, type, existing, relax, sceneId)) {
        return { x, y };
      }
    }
  }

  return null;
}

export function pickWanderSpot(sceneId: SceneId = 'park'): Vec2 {
  for (let i = 0; i < 40; i++) {
    const x = 0.12 + Math.random() * 0.76;
    const y = 0.72 + Math.random() * 0.21;
    if (isPointInWalkableArea(x, y, sceneId)) {
      return { x, y };
    }
  }
  return clampToWalkableArea(0.48, 0.86, sceneId);
}

export function createInitialCharacter(sceneId: SceneId = 'park'): CharacterState {
  const firstType: CreationType = 'snowman';
  const start = clampToWalkableArea(0.44, 0.87, sceneId);
  const stand = clampToWalkableArea(start.x - 0.045, start.y + 0.008, sceneId);
  return {
    phase: 'building',
    x: stand.x,
    y: stand.y,
    targetX: stand.x,
    targetY: stand.y,
    facing: 1,
    walkCycle: 0,
    phaseTimer: 0,
    phaseDuration: CREATION_META[firstType].buildDuration,
    activeBuild: {
      type: firstType,
      x: start.x,
      y: start.y,
      scale: 1.0,
      flipX: false,
      progress: 0.22,
      duration: CREATION_META[firstType].buildDuration,
    },
    pendingUserSpot: null,
    admiringCreationId: null,
    lastStepDist: 0,
    stepSide: 1,
  };
}

export function createInitialPuppy(sceneId: SceneId = 'park'): PuppyState {
  const spot = clampToWalkableArea(0.57, 0.885, sceneId);
  return {
    phase: 'sitting',
    x: spot.x,
    y: spot.y,
    targetX: spot.x,
    targetY: spot.y,
    facing: -1,
    trotCycle: 0,
    phaseTimer: 0,
    phaseDuration: 4.5,
    hopTimer: 0,
    glowTimer: 0,
    lastStepDist: 0,
    stepSide: 1,
  };
}

export function loadSavedState(): SavedDioramaState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedDioramaState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.creations)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveDioramaState(creations: Creation[], character: CharacterState): void {
  try {
    const payload: SavedDioramaState = {
      version: 1,
      creations: creations.map(({ id, type, x, y, scale, flipX, createdAt }) => ({
        id,
        type,
        x,
        y,
        scale,
        flipX,
        createdAt,
      })),
      character: {
        phase: character.phase,
        x: character.x,
        y: character.y,
        targetX: character.targetX,
        targetY: character.targetY,
        facing: character.facing,
        phaseTimer: character.phaseTimer,
        phaseDuration: character.phaseDuration,
        activeBuild: character.activeBuild ? { ...character.activeBuild } : null,
        pendingUserSpot: character.pendingUserSpot ? { ...character.pendingUserSpot } : null,
      },
      lastUpdatedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

/**
 * Deterministic timestamp-based catch-up simulation.
 */
export function advanceSimulationOffline(
  creations: Creation[],
  character: CharacterState,
  elapsedSeconds: number,
  sceneId: SceneId = 'park'
): { creations: Creation[]; character: CharacterState; builtCount: number } {
  let remaining = Math.min(Math.max(0, elapsedSeconds), 7200);
  let builtCount = 0;

  while (remaining > 0.05) {
    if (character.phase === 'building' && character.activeBuild) {
      const ab = character.activeBuild;
      const timeLeft = (1 - ab.progress) * ab.duration;
      if (remaining >= timeLeft) {
        remaining -= timeLeft;
        const created: Creation = {
          id: makeId(),
          type: ab.type,
          x: ab.x,
          y: ab.y,
          scale: ab.scale,
          flipX: ab.flipX,
          createdAt: Date.now() - Math.round(remaining * 1000),
        };
        creations.push(created);
        builtCount++;
        character.activeBuild = null;
        character.phase = 'admiring';
        character.phaseTimer = 0;
        character.phaseDuration = 3.6;
        character.admiringCreationId = created.id;
      } else {
        ab.progress = Math.min(1, ab.progress + remaining / ab.duration);
        character.phaseTimer = ab.progress * ab.duration;
        remaining = 0;
      }
      continue;
    }

    if (character.phase === 'admiring' || character.phase === 'idle') {
      const timeLeft = Math.max(0, character.phaseDuration - character.phaseTimer);
      if (remaining >= timeLeft) {
        remaining -= timeLeft;
        character.phaseTimer = 0;
        character.admiringCreationId = null;

        if (creations.length < MAX_PARK_CREATIONS) {
          const nextType = pickNextCreationType(creations);
          const spot = pickClearBuildSpot(creations, nextType, sceneId);
          if (spot) {
            const standOffset = Math.random() > 0.5 ? -0.044 : 0.044;
            const stand = clampToWalkableArea(spot.x + standOffset, spot.y + 0.008, sceneId);
            const activeBuild: ActiveBuild = {
              type: nextType,
              x: spot.x,
              y: spot.y,
              scale: 0.94 + Math.random() * 0.14,
              flipX: Math.random() > 0.5,
              progress: 0,
              duration: CREATION_META[nextType].buildDuration,
            };
            character.activeBuild = activeBuild;
            character.targetX = stand.x;
            character.targetY = stand.y;
            character.facing = spot.x >= stand.x ? 1 : -1;
            character.phase = 'walking';
            character.phaseDuration = 0;
            continue;
          }
        }

        const wander = pickWanderSpot(sceneId);
        character.targetX = wander.x;
        character.targetY = wander.y;
        character.facing = wander.x >= character.x ? 1 : -1;
        character.phase = 'walking';
        character.activeBuild = null;
      } else {
        character.phaseTimer += remaining;
        remaining = 0;
      }
      continue;
    }

    if (character.phase === 'walking' || character.phase === 'investigating') {
      const dx = character.targetX - character.x;
      const dy = character.targetY - character.y;
      const dist = Math.hypot(dx, dy);
      const travelTime = dist / CHARACTER_WALK_SPEED;

      if (remaining >= travelTime) {
        remaining -= travelTime;
        character.x = character.targetX;
        character.y = character.targetY;

        if (character.activeBuild) {
          character.facing = character.activeBuild.x >= character.x ? 1 : -1;
          character.phase = 'building';
          character.phaseTimer = 0;
          character.phaseDuration = character.activeBuild.duration;
        } else {
          character.phase = 'idle';
          character.phaseTimer = 0;
          character.phaseDuration = 3.0;
        }
      } else {
        const frac = travelTime > 0 ? remaining / travelTime : 1;
        character.x += dx * frac;
        character.y += dy * frac;
        character.facing = dx >= 0 ? 1 : -1;
        remaining = 0;
      }
      continue;
    }

    break;
  }

  return { creations, character, builtCount };
}

export function hydrateInitialState(sceneId: SceneId = 'park'): {
  creations: Creation[];
  character: CharacterState;
  caughtUpCount: number;
} {
  const saved = loadSavedState();
  if (!saved) {
    const creations: Creation[] = [];
    const character = createInitialCharacter(sceneId);
    return { creations, character, caughtUpCount: 0 };
  }

  const creations: Creation[] = saved.creations
    .filter((c) => c.type in CREATION_META)
    .slice(0, MAX_PARK_CREATIONS)
    .map((c) => ({
      ...c,
      bounceTimer: 0,
      glowTimer: 0,
    }));

  const character: CharacterState = {
    phase: saved.character.phase || 'idle',
    x: saved.character.x ?? 0.44,
    y: saved.character.y ?? 0.87,
    targetX: saved.character.targetX ?? 0.44,
    targetY: saved.character.targetY ?? 0.87,
    facing: saved.character.facing === -1 ? -1 : 1,
    walkCycle: 0,
    phaseTimer: saved.character.phaseTimer ?? 0,
    phaseDuration: saved.character.phaseDuration ?? 2.5,
    activeBuild: saved.character.activeBuild ? { ...saved.character.activeBuild } : null,
    pendingUserSpot: saved.character.pendingUserSpot ? { ...saved.character.pendingUserSpot } : null,
    admiringCreationId: null,
    lastStepDist: 0,
    stepSide: 1,
  };

  const elapsedSec = Math.max(0, (Date.now() - (saved.lastUpdatedAt || Date.now())) / 1000);
  const { builtCount } = advanceSimulationOffline(creations, character, elapsedSec, sceneId);

  return { creations, character, caughtUpCount: builtCount };
}
