export type CreationType =
  | 'snowman'
  | 'fort'
  | 'igloo'
  | 'ducks'
  | 'snowpuppy'
  | 'snowcastle';

export type SceneId = 'park' | 'mountains' | 'village';

export type CharacterPhase =
  | 'idle'
  | 'walking'
  | 'building'
  | 'admiring'
  | 'investigating';

export type PuppyPhase = 'trotting' | 'sitting' | 'watching';

export interface SceneDefinition {
  id: SceneId;
  label: string;
  assetPath: string;
  walkablePolygon: Vec2[];
  obstacles: Array<{ x: number; y: number; rx: number; ry: number }>;
  hasBridge: boolean;
  defaultFocusSpot: Vec2;
}

export interface PuppyState {
  phase: PuppyPhase;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1; // 1 = facing right (native sprite), -1 = facing left
  trotCycle: number;
  phaseTimer: number;
  phaseDuration: number;
  hopTimer: number;
  glowTimer: number;
  lastStepDist: number;
  stepSide: 1 | -1;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Creation {
  id: string;
  type: CreationType;
  x: number; // normalized [0..1] in 16:9 scene space (base center)
  y: number; // normalized [0..1] in 16:9 scene space (base center)
  scale: number; // variation multiplier around perspective scale
  flipX: boolean;
  createdAt: number;
  bounceTimer?: number;
  glowTimer?: number;
}

export interface ActiveBuild {
  type: CreationType;
  x: number;
  y: number;
  scale: number;
  flipX: boolean;
  progress: number; // 0..1
  duration: number; // seconds
}

export interface CharacterState {
  phase: CharacterPhase;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1; // 1 = facing right (native sprite orientation), -1 = facing left
  walkCycle: number;
  phaseTimer: number;
  phaseDuration: number;
  activeBuild: ActiveBuild | null;
  pendingUserSpot: Vec2 | null;
  admiringCreationId: string | null;
  lastStepDist: number;
  stepSide: 1 | -1;
}

export interface Footprint {
  x: number;
  y: number;
  angle: number;
  side: 1 | -1;
  alpha: number;
  age: number;
  maxAge: number;
  kind?: 'boot' | 'paw';
}

export interface SnowParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  driftPhase: number;
  driftAmp: number;
  alpha: number;
  depth: number;
}

export interface SparkleParticle {
  x: number; // normalized scene coord
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  age: number;
  maxAge: number;
  color: string;
  kind: 'star' | 'puff' | 'dust';
  rotation: number;
  rotSpeed: number;
}

export interface BlizzardState {
  active: boolean;
  elapsed: number;
  duration: number;
  wiped: boolean;
}

export interface LightGlowPoint {
  id: string;
  label?: string;
  x: number;
  y: number;
  radius: number; // relative to scene width
  baseAlpha: number;
  pulseSpeed: number;
  pulseAmp: number;
  phase: number;
  color: string;
  kind: 'lamp' | 'window' | 'shimmer';
  canToggle?: boolean; // distant windows softly fade on/off occasionally
}

export interface ChimneyPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  scale: number; // 0.6..1.3 puff size
}

export interface HolidayLightString {
  id: string;
  label: string;
  start: Vec2;
  end: Vec2;
  sag: number; // positive = hangs downward in normalized scene coords
  bulbCount: number;
  bulbSize: number; // multiplier around base size
}

export interface BridgePath {
  left: Vec2;
  peak: Vec2;
  right: Vec2;
}

export interface BackgroundTuningConfig {
  version: 1;
  lights: LightGlowPoint[];
  chimneys: ChimneyPoint[];
  strings: HolidayLightString[];
  bridge: BridgePath;
}

export type PerSceneTuningMap = Record<SceneId, BackgroundTuningConfig>;

export type HolidayLightMode = 'auto' | 'on' | 'off';

export type TuneTool =
  | 'move'
  | 'add-lamp'
  | 'add-window'
  | 'add-chimney'
  | 'bridge'
  | 'strings';

export interface SmokePuff {
  chimneyId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number; // normalized scene width
  maxRadius: number;
  alpha: number;
  age: number;
  maxAge: number;
  wobblePhase: number;
  wobbleAmp: number;
}

export interface WindowLifeState {
  current: number; // 0..1 visibility multiplier
  target: number; // 0 (off) or 1 (on)
  timer: number; // countdown until next change
  fadeSpeed: number; // units per second
}

export interface BridgeWalker {
  active: boolean;
  progress: number; // 0..1 across bridge
  direction: 1 | -1;
  speed: number; // progress units per second
  stepPhase: number;
}

export interface BirdMember {
  offsetX: number;
  offsetY: number;
  flapPhase: number;
  flapSpeed: number;
  scale: number;
}

export interface BirdFlock {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  members: BirdMember[];
  wavePhase: number;
}

export interface TuneHandle {
  kind: 'light' | 'chimney' | 'bridge' | 'string-start' | 'string-end';
  id: string;
  label: string;
  x: number;
  y: number;
  subKind?: 'lamp' | 'window' | 'shimmer' | 'left' | 'peak' | 'right';
}

export interface CreationMeta {
  type: CreationType;
  label: string;
  actionLabel: string;
  admireLabel: string;
  assetPath: string;
  baseHeightFrac: number;
  buildDuration: number;
  collisionRadius: number;
  shadowWidthFrac: number;
  hasLanternGlow?: boolean;
  lanternOffset?: { x: number; y: number };
}

export interface SpriteAsset {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  aspect: number;
}

export interface SavedDioramaState {
  version: 1;
  creations: Array<Omit<Creation, 'bounceTimer' | 'glowTimer'>>;
  character: {
    phase: CharacterPhase;
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    facing: 1 | -1;
    phaseTimer: number;
    phaseDuration: number;
    activeBuild: ActiveBuild | null;
    pendingUserSpot: Vec2 | null;
  };
  lastUpdatedAt: number;
}

export interface HudSnapshot {
  statusText: string;
  creationCount: number;
  isBuilding: boolean;
  buildProgress: number;
  isBlizzard: boolean;
  soundEnabled: boolean;
  parkFull: boolean;
  isLoaded: boolean;
  holidayLightMode: HolidayLightMode;
  holidayLightsVisible: boolean;
  tuningMode: boolean;
  selectedTuneInfo: string | null;
  sceneId: SceneId;
  sceneLabel: string;
}
