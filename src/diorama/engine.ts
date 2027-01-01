import {
  loadTuningConfig,
  resetTuningConfig,
  saveTuningConfig,
} from './atmosphereConfig';
import {
  drawAmbientLightHalos,
  drawBridgeWalker,
  drawChimneySmoke,
  drawHolidayLightStrings,
  drawSkyBirds,
  drawTuningOverlay,
} from './atmosphereRenderer';
import {
  BLIZZARD_DURATION,
  CHARACTER_BASE_HEIGHT_FRAC,
  CHARACTER_WALK_SPEED,
  CREATION_META,
  MAX_PARK_CREATIONS,
  PUPPY_BASE_HEIGHT_FRAC,
  PUPPY_TROT_SPEED,
  SCENES,
  SCENE_ASPECT,
  SCENE_ORDER,
  clampToWalkableArea,
  getPerspectiveScale,
  loadSavedSceneId,
  saveSceneId,
} from './sceneConfig';
import { CozySound } from './sound';
import { LoadedAssets, loadAllDioramaAssets } from './sprites';
import {
  advanceSimulationOffline,
  createInitialCharacter,
  createInitialPuppy,
  hydrateInitialState,
  isSpotClear,
  pickClearBuildSpot,
  pickNextCreationType,
  pickWanderSpot,
  saveDioramaState,
} from './storage';
import {
  ActiveBuild,
  BackgroundTuningConfig,
  BirdFlock,
  BlizzardState,
  BridgeWalker,
  CharacterState,
  Creation,
  Footprint,
  HolidayLightMode,
  HudSnapshot,
  PuppyState,
  SceneId,
  SmokePuff,
  SnowParticle,
  SparkleParticle,
  SpriteAsset,
  TuneHandle,
  TuneTool,
  Vec2,
  WindowLifeState,
} from './types';

interface SceneTransform {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface RenderableItem {
  y: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

function makeId(): string {
  return `cr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export class WinterDioramaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private assets: LoadedAssets | null = null;
  private sound = new CozySound();

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private transform: SceneTransform = { x: 0, y: 0, w: 1280, h: 720 };

  private creations: Creation[] = [];
  private character: CharacterState;
  private puppy: PuppyState;
  private footprints: Footprint[] = [];
  private snow: SnowParticle[] = [];
  private blizzardSnow: SnowParticle[] = [];
  private sparkles: SparkleParticle[] = [];
  private beckonRipples: Array<{ x: number; y: number; age: number; maxAge: number }> = [];

  private blizzard: BlizzardState = {
    active: false,
    elapsed: 0,
    duration: BLIZZARD_DURATION,
    wiped: false,
  };

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private totalTime = 0;
  private saveTimer = 0;
  private hiddenAt: number | null = null;
  private reducedMotion = false;
  private isDestroyed = false;

  private lastHudKey = '';
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onFirstInteract?: () => void;
  private hasInteracted = false;

  private hoverCreationId: string | null = null;
  private hoverPuppy = false;
  private mediaQuery: MediaQueryList | null = null;

  // Selectable backdrop state & gentle crossfade
  private sceneId: SceneId = loadSavedSceneId();
  private prevSceneId: SceneId | null = null;
  private sceneFade = 1.0;
  private prevTuning: BackgroundTuningConfig | null = null;
  private prevWindowStates = new Map<string, WindowLifeState>();
  private prevSmokePuffs: SmokePuff[] = [];
  private prevBridgeWalker: BridgeWalker | null = null;

  // Ambient atmosphere, holiday lights, chimney smoke, rare background events
  private tuning: BackgroundTuningConfig;
  private windowStates = new Map<string, WindowLifeState>();
  private holidayLightMode: HolidayLightMode = 'auto';
  private holidayAlpha = 0.0;
  private holidayAutoTarget = 1.0;
  private holidayAutoTimer = 46; // dwell nicely lit first, then alternate gently
  private smokePuffs: SmokePuff[] = [];
  private smokeEmitAccum = 0;

  private rareEventTimer = 26; // gentle first sighting ~26s in, then every 60-180s
  private bridgeWalker: BridgeWalker = {
    active: false,
    progress: 0,
    direction: 1,
    speed: 0.036,
    stepPhase: 0,
  };
  private birdFlock: BirdFlock = {
    active: false,
    x: -0.08,
    y: 0.14,
    vx: 0.032,
    vy: -0.002,
    members: [],
    wavePhase: 0,
  };

  // Interactive placement tuning helper
  private tuningMode = false;
  private tuneTool: TuneTool = 'move';
  private selectedHandleKey: string | null = null;
  private draggingHandle: TuneHandle | null = null;
  private selectedTuneInfo: string | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onFirstInteract?: () => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;
    this.onFirstInteract = onFirstInteract;

    const hydrated = hydrateInitialState(this.sceneId);
    this.creations = hydrated.creations;
    this.character = hydrated.character;
    this.puppy = createInitialPuppy(this.sceneId);

    this.tuning = loadTuningConfig(this.sceneId);
    this.initWindowStates();
    this.seedInitialSmoke();

    this.initReducedMotion();
    this.initSnowParticles();
    this.handleResize();
    this.attachEvents();
    this.emitHud(true);
    this.boot();
  }

  private initWindowStates(): void {
    this.windowStates.clear();
    for (const pt of this.tuning.lights) {
      if (pt.kind === 'window' && pt.canToggle) {
        const startLit = Math.random() > 0.2;
        this.windowStates.set(pt.id, {
          current: startLit ? 1 : 0.08,
          target: startLit ? 1 : 0.08,
          timer: 14 + Math.random() * 38,
          fadeSpeed: 0.28 + Math.random() * 0.22,
        });
      }
    }
  }

  private seedInitialSmoke(): void {
    this.smokePuffs = [];
    for (const ch of this.tuning.chimneys) {
      for (let i = 0; i < 6; i++) {
        const ageFrac = i / 6;
        const maxAge = 11 + Math.random() * 4;
        const age = ageFrac * maxAge;
        const p: SmokePuff = {
          chimneyId: ch.id,
          x: ch.x + age * 0.0042,
          y: ch.y - age * 0.011,
          vx: 0.0038 + Math.random() * 0.0018,
          vy: -0.01 - Math.random() * 0.003,
          radius: (0.0055 + ageFrac * 0.022) * ch.scale,
          maxRadius: (0.028 + Math.random() * 0.008) * ch.scale,
          alpha: (1 - ageFrac) * 0.16,
          age,
          maxAge,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleAmp: 0.0015 + Math.random() * 0.0015,
        };
        this.smokePuffs.push(p);
      }
    }
  }

  private initReducedMotion(): void {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    this.mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = this.mediaQuery.matches;
    this.mediaQuery.addEventListener('change', this.handleMotionPrefChange);
  }

  private handleMotionPrefChange = (e: MediaQueryListEvent): void => {
    this.reducedMotion = e.matches;
  };

  private async boot(): Promise<void> {
    try {
      this.assets = await loadAllDioramaAssets();
      if (this.isDestroyed) return;
      this.emitHud(true);
      this.lastFrameTime = performance.now();
      this.loop(this.lastFrameTime);
    } catch (err) {
      console.error('Diorama asset loading error:', err);
    }
  }

  private initSnowParticles(): void {
    this.snow = [];
    const count = 135;
    for (let i = 0; i < count; i++) {
      this.snow.push(this.createSnowflake(Math.random()));
    }

    this.blizzardSnow = [];
    for (let i = 0; i < 240; i++) {
      this.blizzardSnow.push(this.createBlizzardFlake(Math.random()));
    }
  }

  private createSnowflake(initialY: number): SnowParticle {
    const depth = 0.25 + Math.random() * 0.75;
    return {
      x: Math.random(),
      y: initialY,
      radius: 0.9 + depth * 2.4,
      speedY: 0.022 + depth * 0.055,
      speedX: -0.008 + Math.random() * 0.022,
      driftPhase: Math.random() * Math.PI * 2,
      driftAmp: 0.004 + depth * 0.011,
      alpha: 0.32 + depth * 0.56,
      depth,
    };
  }

  private createBlizzardFlake(initialY: number): SnowParticle {
    const depth = 0.2 + Math.random() * 0.8;
    return {
      x: Math.random(),
      y: initialY,
      radius: 1.4 + depth * 4.2,
      speedY: 0.14 + depth * 0.26,
      speedX: 0.42 + depth * 0.55,
      driftPhase: Math.random() * Math.PI * 2,
      driftAmp: 0.02 + depth * 0.035,
      alpha: 0.35 + depth * 0.58,
      depth,
    };
  }

  private resizeObserver: ResizeObserver | null = null;

  private attachEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  public destroy(): void {
    this.isDestroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    if (this.mediaQuery) {
      this.mediaQuery.removeEventListener('change', this.handleMotionPrefChange);
    }
    saveDioramaState(this.creations, this.character);
  }

  private handleOrientationChange = (): void => {
    this.handleResize();
    // Tablet browsers often settle visualViewport dimensions a tick after rotation
    window.setTimeout(() => this.handleResize(), 120);
    window.setTimeout(() => this.handleResize(), 320);
  };

  private handleBeforeUnload = (): void => {
    saveDioramaState(this.creations, this.character);
  };

  private handleVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      this.hiddenAt = Date.now();
      saveDioramaState(this.creations, this.character);
    } else if (document.visibilityState === 'visible') {
      if (this.hiddenAt !== null) {
        const elapsedSec = (Date.now() - this.hiddenAt) / 1000;
        this.hiddenAt = null;
        if (elapsedSec > 2.5 && !this.blizzard.active) {
          const prevCount = this.creations.length;
          advanceSimulationOffline(this.creations, this.character, elapsedSec, this.sceneId);
          if (this.creations.length > prevCount) {
            const newest = this.creations[this.creations.length - 1];
            newest.glowTimer = 1.6;
            newest.bounceTimer = 0.7;
            this.spawnSparkleBurst(newest.x, newest.y - 0.05, 14, true);
          }
          saveDioramaState(this.creations, this.character);
          this.emitHud(true);
        }
      }
      this.lastFrameTime = performance.now();
    }
  };

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const vv = window.visualViewport;
    const w = parent ? parent.clientWidth : vv ? vv.width : window.innerWidth;
    const h = parent ? parent.clientHeight : vv ? vv.height : window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.round(w));
    this.height = Math.max(1, Math.round(h));

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Full-bleed cover framing for 16:9 background
    const viewAspect = this.width / this.height;
    let drawW: number;
    let drawH: number;
    let drawX: number;
    let drawY: number;

    if (viewAspect > SCENE_ASPECT) {
      drawW = this.width;
      drawH = drawW / SCENE_ASPECT;
      drawX = 0;
      // Anchor strongly to the bottom so the foreground snow meadow & creations stay visible on wide/landscape tablets
      drawY = (this.height - drawH) * 0.96;
    } else {
      drawH = this.height;
      drawW = drawH * SCENE_ASPECT;
      drawX = (this.width - drawW) * 0.5;
      drawY = 0;
    }

    this.transform = { x: drawX, y: drawY, w: drawW, h: drawH };
  };

  private sceneToCanvas(nx: number, ny: number): Vec2 {
    return {
      x: this.transform.x + nx * this.transform.w,
      y: this.transform.y + ny * this.transform.h,
    };
  }

  private canvasToScene(px: number, py: number): Vec2 {
    return {
      x: (px - this.transform.x) / (this.transform.w || 1),
      y: (py - this.transform.y) / (this.transform.h || 1),
    };
  }

  private getCreationDrawRect(c: Creation | ActiveBuild): {
    cx: number;
    bottomY: number;
    drawW: number;
    drawH: number;
    sprite: SpriteAsset;
  } | null {
    if (!this.assets) return null;
    const sprite = this.assets.creations[c.type];
    const meta = CREATION_META[c.type];
    const pScale = getPerspectiveScale(c.y) * c.scale;
    const drawH = this.transform.h * meta.baseHeightFrac * pScale;
    const drawW = drawH * sprite.aspect;
    const pos = this.sceneToCanvas(c.x, c.y);
    return { cx: pos.x, bottomY: pos.y, drawW, drawH, sprite };
  }

  private hitTestCreation(px: number, py: number): Creation | null {
    // Check from frontmost (highest y) to backmost
    const sorted = [...this.creations].sort((a, b) => b.y - a.y);
    for (const c of sorted) {
      const rect = this.getCreationDrawRect(c);
      if (!rect) continue;
      const padX = rect.drawW * 0.06;
      const padY = rect.drawH * 0.04;
      const left = rect.cx - rect.drawW / 2 - padX;
      const right = rect.cx + rect.drawW / 2 + padX;
      const top = rect.bottomY - rect.drawH - padY;
      const bottom = rect.bottomY + padY * 0.5;
      if (px >= left && px <= right && py >= top && py <= bottom) {
        return c;
      }
    }
    return null;
  }

  private getPuppyDrawRect(): {
    cx: number;
    bottomY: number;
    drawW: number;
    drawH: number;
    sprite: SpriteAsset;
  } | null {
    if (!this.assets) return null;
    const isTrotting = this.puppy.phase === 'trotting';
    const sprite = isTrotting ? this.assets.puppyStanding : this.assets.puppySitting;
    const pScale = getPerspectiveScale(this.puppy.y);
    const drawH = this.transform.h * PUPPY_BASE_HEIGHT_FRAC * pScale * (isTrotting ? 0.96 : 1.0);
    const drawW = drawH * sprite.aspect;
    const pos = this.sceneToCanvas(this.puppy.x, this.puppy.y);
    return { cx: pos.x, bottomY: pos.y, drawW, drawH, sprite };
  }

  private hitTestPuppy(px: number, py: number): boolean {
    const rect = this.getPuppyDrawRect();
    if (!rect) return false;
    const padX = rect.drawW * 0.14;
    const padY = rect.drawH * 0.1;
    const left = rect.cx - rect.drawW / 2 - padX;
    const right = rect.cx + rect.drawW / 2 + padX;
    const top = rect.bottomY - rect.drawH - padY;
    const bottom = rect.bottomY + padY * 0.5;
    return px >= left && px <= right && py >= top && py <= bottom;
  }

  private getTuneHandles(): TuneHandle[] {
    const handles: TuneHandle[] = [];
    for (const l of this.tuning.lights) {
      handles.push({
        kind: 'light',
        id: l.id,
        label: l.label || l.id,
        x: l.x,
        y: l.y,
        subKind: l.kind,
      });
    }
    for (const c of this.tuning.chimneys) {
      handles.push({
        kind: 'chimney',
        id: c.id,
        label: c.label,
        x: c.x,
        y: c.y,
      });
    }
    const isPark = SCENES[this.sceneId].hasBridge;
    handles.push(
      { kind: 'bridge', id: 'bridge_left', subKind: 'left', label: isPark ? 'Bridge Left' : 'Path Left', x: this.tuning.bridge.left.x, y: this.tuning.bridge.left.y },
      { kind: 'bridge', id: 'bridge_peak', subKind: 'peak', label: isPark ? 'Bridge Peak' : 'Path Mid', x: this.tuning.bridge.peak.x, y: this.tuning.bridge.peak.y },
      { kind: 'bridge', id: 'bridge_right', subKind: 'right', label: isPark ? 'Bridge Right' : 'Path Right', x: this.tuning.bridge.right.x, y: this.tuning.bridge.right.y }
    );
    for (const s of this.tuning.strings) {
      handles.push({
        kind: 'string-start',
        id: s.id,
        label: `${s.label} A`,
        x: s.start.x,
        y: s.start.y,
      });
      handles.push({
        kind: 'string-end',
        id: s.id,
        label: `${s.label} B`,
        x: s.end.x,
        y: s.end.y,
      });
    }
    return handles;
  }

  private getHandleKey(h: TuneHandle): string {
    return `${h.kind}:${h.id}:${h.subKind || ''}`;
  }

  private findNearestHandle(px: number, py: number, threshold = 16): TuneHandle | null {
    const handles = this.getTuneHandles();
    let best: TuneHandle | null = null;
    let bestDist = threshold;
    for (const h of handles) {
      const pos = this.sceneToCanvas(h.x, h.y);
      const d = Math.hypot(pos.x - px, pos.y - py);
      if (d < bestDist) {
        bestDist = d;
        best = h;
      }
    }
    return best;
  }

  private applyHandleMove(h: TuneHandle, nx: number, ny: number): void {
    const cx = Math.max(0.01, Math.min(0.99, nx));
    const cy = Math.max(0.01, Math.min(0.99, ny));

    if (h.kind === 'light') {
      const pt = this.tuning.lights.find((l) => l.id === h.id);
      if (pt) {
        pt.x = Number(cx.toFixed(3));
        pt.y = Number(cy.toFixed(3));
        h.x = pt.x;
        h.y = pt.y;
      }
    } else if (h.kind === 'chimney') {
      const ch = this.tuning.chimneys.find((c) => c.id === h.id);
      if (ch) {
        ch.x = Number(cx.toFixed(3));
        ch.y = Number(cy.toFixed(3));
        h.x = ch.x;
        h.y = ch.y;
      }
    } else if (h.kind === 'bridge' && h.subKind) {
      if (h.subKind === 'left' || h.subKind === 'peak' || h.subKind === 'right') {
        this.tuning.bridge[h.subKind].x = Number(cx.toFixed(3));
        this.tuning.bridge[h.subKind].y = Number(cy.toFixed(3));
        h.x = this.tuning.bridge[h.subKind].x;
        h.y = this.tuning.bridge[h.subKind].y;
      }
    } else if (h.kind === 'string-start') {
      const s = this.tuning.strings.find((st) => st.id === h.id);
      if (s) {
        s.start.x = Number(cx.toFixed(3));
        s.start.y = Number(cy.toFixed(3));
        h.x = s.start.x;
        h.y = s.start.y;
      }
    } else if (h.kind === 'string-end') {
      const s = this.tuning.strings.find((st) => st.id === h.id);
      if (s) {
        s.end.x = Number(cx.toFixed(3));
        s.end.y = Number(cy.toFixed(3));
        h.x = s.end.x;
        h.y = s.end.y;
      }
    }

    this.selectedTuneInfo = `${h.label} · (${h.x.toFixed(3)}, ${h.y.toFixed(3)})`;
    this.emitHud(true);
  }

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (this.tuningMode) {
      if (this.draggingHandle) {
        const scenePos = this.canvasToScene(px, py);
        this.applyHandleMove(this.draggingHandle, scenePos.x, scenePos.y);
        this.canvas.style.cursor = 'grabbing';
      } else {
        const near = this.findNearestHandle(px, py);
        this.canvas.style.cursor = near
          ? 'grab'
          : this.tuneTool.startsWith('add-')
          ? 'crosshair'
          : 'default';
      }
      return;
    }

    const hitPuppy = this.hitTestPuppy(px, py);
    const hit = this.hitTestCreation(px, py);
    const nextId = hit ? hit.id : null;
    if (nextId !== this.hoverCreationId || hitPuppy !== this.hoverPuppy) {
      this.hoverCreationId = nextId;
      this.hoverPuppy = hitPuppy;
      this.canvas.style.cursor = hitPuppy || nextId ? 'pointer' : 'default';
    }
  };

  private handlePointerUp = (): void => {
    if (this.draggingHandle) {
      saveTuningConfig(this.sceneId, this.tuning);
      this.draggingHandle = null;
      this.canvas.style.cursor = this.tuningMode ? 'grab' : 'default';
    }
  };

  private handlePointerLeave = (): void => {
    this.hoverCreationId = null;
    this.hoverPuppy = false;
    this.canvas.style.cursor = 'default';
  };

  private handlePointerDown = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Interactive Placement Tuning mode intercepts clicks to move/add light, chimney, bridge, or string markers
    if (this.tuningMode) {
      const scenePos = this.canvasToScene(px, py);
      const nx = Number(Math.max(0.01, Math.min(0.99, scenePos.x)).toFixed(3));
      const ny = Number(Math.max(0.01, Math.min(0.99, scenePos.y)).toFixed(3));

      if (this.tuneTool === 'add-lamp') {
        const id = `lamp_${Date.now().toString(36)}`;
        this.tuning.lights.push({
          id,
          label: 'Custom Lamp',
          x: nx,
          y: ny,
          radius: 0.048,
          baseAlpha: 0.28,
          pulseSpeed: 1.25,
          pulseAmp: 0.06,
          phase: Math.random() * Math.PI * 2,
          color: '255, 200, 110',
          kind: 'lamp',
        });
        saveTuningConfig(this.sceneId, this.tuning);
        this.selectedHandleKey = `light:${id}:lamp`;
        this.selectedTuneInfo = `Custom Lamp · (${nx.toFixed(3)}, ${ny.toFixed(3)})`;
        this.emitHud(true);
        return;
      }

      if (this.tuneTool === 'add-window') {
        const id = `win_${Date.now().toString(36)}`;
        this.tuning.lights.push({
          id,
          label: 'Custom Window',
          x: nx,
          y: ny,
          radius: 0.025,
          baseAlpha: 0.16,
          pulseSpeed: 0.65,
          pulseAmp: 0.04,
          phase: Math.random() * Math.PI * 2,
          color: '255, 194, 112',
          kind: 'window',
          canToggle: true,
        });
        this.windowStates.set(id, {
          current: 1,
          target: 1,
          timer: 20 + Math.random() * 25,
          fadeSpeed: 0.3,
        });
        saveTuningConfig(this.sceneId, this.tuning);
        this.selectedHandleKey = `light:${id}:window`;
        this.selectedTuneInfo = `Custom Window · (${nx.toFixed(3)}, ${ny.toFixed(3)})`;
        this.emitHud(true);
        return;
      }

      if (this.tuneTool === 'add-chimney') {
        const id = `chim_${Date.now().toString(36)}`;
        this.tuning.chimneys.push({
          id,
          label: 'Chimney',
          x: nx,
          y: ny,
          scale: 0.9,
        });
        saveTuningConfig(this.sceneId, this.tuning);
        this.selectedHandleKey = `chimney:${id}:`;
        this.selectedTuneInfo = `Chimney · (${nx.toFixed(3)}, ${ny.toFixed(3)})`;
        this.emitHud(true);
        return;
      }

      const handle = this.findNearestHandle(px, py, 18);
      if (handle) {
        this.selectedHandleKey = this.getHandleKey(handle);
        this.draggingHandle = handle;
        this.selectedTuneInfo = `${handle.label} · (${handle.x.toFixed(3)}, ${handle.y.toFixed(3)})`;
        this.canvas.style.cursor = 'grabbing';
        this.emitHud(true);
      } else {
        this.selectedHandleKey = null;
        this.selectedTuneInfo = `Cursor · (${nx.toFixed(3)}, ${ny.toFixed(3)})`;
        this.emitHud(true);
      }
      return;
    }

    if (this.blizzard.active) return;

    if (!this.hasInteracted) {
      this.hasInteracted = true;
      this.onFirstInteract?.();
    }

    // 1. Check if the user clicked the puppy or a finished creation (depth-sorted)
    const hitPuppy = this.hitTestPuppy(px, py);
    const hit = this.hitTestCreation(px, py);
    if (hitPuppy && (!hit || this.puppy.y >= hit.y)) {
      this.triggerPuppyJoy();
      return;
    }
    if (hit) {
      hit.bounceTimer = 0.72;
      hit.glowTimer = 1.15;
      this.spawnSparkleBurst(hit.x, hit.y - 0.055, 16, true);
      this.sound.playSparkle();
      return;
    }

    // 2. Otherwise drop a gentle snow sparkle flurry & beckon character
    const scenePos = this.canvasToScene(px, py);
    const clamped = clampToWalkableArea(scenePos.x, scenePos.y, this.sceneId);

    const fxX = Math.max(0.03, Math.min(0.97, scenePos.x));
    const fxY = Math.max(0.08, Math.min(0.96, scenePos.y));
    this.spawnSnowFlurry(fxX, fxY);
    this.beckonRipples.push({
      x: clamped.x,
      y: clamped.y,
      age: 0,
      maxAge: 1.15,
    });
    this.sound.playBeckon();

    this.beckonCharacterTo(clamped);
  };

  private beckonCharacterTo(spot: Vec2): void {
    // Finish/save nothing abruptly; if they were already building and user clicks very far,
    // gracefully walk to the clicked spot and start a fresh build there once they arrive.
    const nextType = this.character.activeBuild
      ? this.character.activeBuild.type
      : pickNextCreationType(this.creations);

    if (this.creations.length < MAX_PARK_CREATIONS && isSpotClear(spot.x, spot.y, nextType, this.creations, 0.72, this.sceneId)) {
      const standOffset = this.character.x <= spot.x ? -0.044 : 0.044;
      const stand = clampToWalkableArea(spot.x + standOffset, spot.y + 0.008, this.sceneId);
      this.character.activeBuild = {
        type: nextType,
        x: spot.x,
        y: spot.y,
        scale: 0.94 + Math.random() * 0.14,
        flipX: Math.random() > 0.5,
        progress: 0,
        duration: CREATION_META[nextType].buildDuration,
      };
      this.character.targetX = stand.x;
      this.character.targetY = stand.y;
      this.character.facing = stand.x >= this.character.x ? 1 : -1;
      this.character.phase = 'investigating';
      this.character.admiringCreationId = null;
      this.character.phaseTimer = 0;
    } else {
      // Just stroll happily over to investigate the sparkle spot
      this.character.activeBuild = null;
      this.character.targetX = spot.x;
      this.character.targetY = spot.y;
      this.character.facing = spot.x >= this.character.x ? 1 : -1;
      this.character.phase = 'investigating';
      this.character.admiringCreationId = null;
      this.character.phaseTimer = 0;
    }

    saveDioramaState(this.creations, this.character);
    this.emitHud(true);
  }

  public triggerSnowstormReset(): void {
    if (this.blizzard.active) return;
    if (!this.hasInteracted) {
      this.hasInteracted = true;
      this.onFirstInteract?.();
    }
    this.blizzard = {
      active: true,
      elapsed: 0,
      duration: BLIZZARD_DURATION,
      wiped: false,
    };
    this.sound.playBlizzardWind();
    this.emitHud(true);
  }

  public toggleSound(): boolean {
    const next = !this.sound.isEnabled();
    this.sound.setEnabled(next);
    this.emitHud(true);
    return next;
  }

  public cycleScene(): SceneId {
    const idx = SCENE_ORDER.indexOf(this.sceneId);
    const next = SCENE_ORDER[(idx + 1) % SCENE_ORDER.length];
    return this.setScene(next);
  }

  public setScene(next: SceneId): SceneId {
    if (next === this.sceneId) return next;

    this.prevSceneId = this.sceneId;
    this.prevTuning = this.tuning;
    this.prevWindowStates = new Map();
    for (const [k, v] of this.windowStates.entries()) {
      this.prevWindowStates.set(k, { ...v });
    }
    this.prevSmokePuffs = this.smokePuffs.map((p) => ({ ...p }));
    this.prevBridgeWalker = this.bridgeWalker.active ? { ...this.bridgeWalker } : null;
    this.sceneFade = 0;

    this.sceneId = next;
    saveSceneId(next);

    this.tuning = loadTuningConfig(next);
    this.initWindowStates();
    this.seedInitialSmoke();

    this.selectedHandleKey = null;
    this.draggingHandle = null;
    this.selectedTuneInfo = null;

    this.bridgeWalker.active = false;

    // Gently keep character, walk targets, and puppy inside the new scene's snow meadow
    const chClamped = clampToWalkableArea(this.character.x, this.character.y, next);
    this.character.x = chClamped.x;
    this.character.y = chClamped.y;
    const chTarget = clampToWalkableArea(this.character.targetX, this.character.targetY, next);
    this.character.targetX = chTarget.x;
    this.character.targetY = chTarget.y;

    const pupClamped = clampToWalkableArea(this.puppy.x, this.puppy.y, next);
    this.puppy.x = pupClamped.x;
    this.puppy.y = pupClamped.y;
    const pupTarget = clampToWalkableArea(this.puppy.targetX, this.puppy.targetY, next);
    this.puppy.targetX = pupTarget.x;
    this.puppy.targetY = pupTarget.y;

    this.emitHud(true);
    return next;
  }

  private triggerPuppyJoy(): void {
    const p = this.puppy;
    p.hopTimer = 0.65;
    p.glowTimer = 1.0;
    this.spawnSparkleBurst(p.x, p.y - 0.04, 14, true);
    this.sound.playSparkle();

    // Send the puppy trotting playfully to a fresh spot away from where it currently is
    let spot = pickWanderSpot(this.sceneId);
    for (let i = 0; i < 8; i++) {
      const candidate = pickWanderSpot(this.sceneId);
      if (Math.hypot(candidate.x - p.x, candidate.y - p.y) > 0.14) {
        spot = candidate;
        break;
      }
    }
    p.targetX = spot.x;
    p.targetY = spot.y;
    p.facing = spot.x >= p.x ? 1 : -1;
    p.phase = 'trotting';
    p.phaseTimer = 0;
  }

  public cycleHolidayLightMode(): HolidayLightMode {
    const order: HolidayLightMode[] = ['auto', 'on', 'off'];
    const next = order[(order.indexOf(this.holidayLightMode) + 1) % order.length];
    this.holidayLightMode = next;
    if (next === 'auto') {
      this.holidayAutoTarget = 1.0;
      this.holidayAutoTimer = 42;
    }
    this.emitHud(true);
    return next;
  }

  public setTuningMode(active: boolean): void {
    this.tuningMode = active;
    if (!active) {
      this.draggingHandle = null;
      this.selectedHandleKey = null;
      this.selectedTuneInfo = null;
      this.tuneTool = 'move';
      this.canvas.style.cursor = 'default';
    }
    this.emitHud(true);
  }

  public toggleTuningMode(): boolean {
    this.setTuningMode(!this.tuningMode);
    return this.tuningMode;
  }

  public setTuneTool(tool: TuneTool): void {
    this.tuneTool = tool;
    this.emitHud(true);
  }

  public deleteSelectedHandle(): boolean {
    if (!this.selectedHandleKey) return false;
    const [kind, id] = this.selectedHandleKey.split(':');
    if (kind === 'light') {
      const idx = this.tuning.lights.findIndex((l) => l.id === id);
      if (idx !== -1) {
        this.tuning.lights.splice(idx, 1);
        this.windowStates.delete(id);
        this.selectedHandleKey = null;
        this.selectedTuneInfo = 'Removed marker';
        saveTuningConfig(this.sceneId, this.tuning);
        this.emitHud(true);
        return true;
      }
    } else if (kind === 'chimney') {
      const idx = this.tuning.chimneys.findIndex((c) => c.id === id);
      if (idx !== -1) {
        this.tuning.chimneys.splice(idx, 1);
        this.smokePuffs = this.smokePuffs.filter((p) => p.chimneyId !== id);
        this.selectedHandleKey = null;
        this.selectedTuneInfo = 'Removed chimney';
        saveTuningConfig(this.sceneId, this.tuning);
        this.emitHud(true);
        return true;
      }
    }
    return false;
  }

  public resetTuning(): void {
    this.tuning = resetTuningConfig(this.sceneId);
    this.initWindowStates();
    this.seedInitialSmoke();
    this.selectedHandleKey = null;
    this.selectedTuneInfo = 'Reset to defaults';
    this.emitHud(true);
  }

  public getTuningJson(): string {
    return JSON.stringify(this.tuning, null, 2);
  }

  private getWalkerScale(sceneId: SceneId): number {
    if (sceneId === 'mountains') return 0.032;
    if (sceneId === 'village') return 0.034;
    return 0.044;
  }

  public previewBridgeWalker(): void {
    this.bridgeWalker = {
      active: true,
      progress: 0,
      direction: Math.random() > 0.5 ? 1 : -1,
      speed: 0.036 + Math.random() * 0.012,
      stepPhase: 0,
    };
  }

  public previewBirds(): void {
    const dir = Math.random() > 0.5 ? 1 : -1;
    const count = Math.random() > 0.45 ? 3 : 2;
    this.birdFlock = {
      active: true,
      x: dir === 1 ? -0.06 : 1.06,
      y: 0.08 + Math.random() * 0.14,
      vx: dir * (0.034 + Math.random() * 0.012),
      vy: -0.002 + Math.random() * 0.004,
      wavePhase: Math.random() * Math.PI * 2,
      members: Array.from({ length: count }, (_, idx) => ({
        offsetX: (idx === 0 ? 0 : idx === 1 ? -0.022 : -0.044) * dir,
        offsetY: idx === 0 ? 0 : idx === 1 ? -0.014 : 0.01,
        flapPhase: idx * 1.4 + Math.random() * 1.2,
        flapSpeed: 4.1 + Math.random() * 1.1,
        scale: idx === 0 ? 1.08 : 0.86 + Math.random() * 0.16,
      })),
    };
  }

  private spawnSnowFlurry(x: number, y: number): void {
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.012 + Math.random() * 0.032;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.7 - 0.015,
        size: 2.2 + Math.random() * 3.8,
        alpha: 0.9,
        age: 0,
        maxAge: 0.65 + Math.random() * 0.55,
        color: i % 3 === 0 ? '#ffe8b5' : '#f4f8ff',
        kind: i % 2 === 0 ? 'star' : 'puff',
        rotation: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 3.2,
      });
    }
  }

  private spawnSparkleBurst(x: number, y: number, count: number, warm: boolean): void {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spread = (Math.random() - 0.5) * 0.048;
      const speed = 0.025 + Math.random() * 0.055;
      this.sparkles.push({
        x: x + (Math.random() - 0.5) * 0.045,
        y: y + (Math.random() - 0.5) * 0.03,
        vx: spread + Math.cos(angle) * speed * 0.35,
        vy: -Math.abs(Math.sin(angle) * speed) - 0.012,
        size: 2.6 + Math.random() * 4.4,
        alpha: 1,
        age: 0,
        maxAge: 0.85 + Math.random() * 0.7,
        color: warm
          ? i % 3 === 0
            ? '#fff4d2'
            : '#ffcf7a'
          : '#eaf4ff',
        kind: 'star',
        rotation: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 2.5,
      });
    }
  }

  private spawnSnowDust(x: number, y: number): void {
    this.sparkles.push({
      x: x + (Math.random() - 0.5) * 0.035,
      y: y + (Math.random() - 0.5) * 0.015,
      vx: (Math.random() - 0.5) * 0.018,
      vy: -0.012 - Math.random() * 0.02,
      size: 2 + Math.random() * 2.5,
      alpha: 0.72,
      age: 0,
      maxAge: 0.5 + Math.random() * 0.4,
      color: '#f2f6ff',
      kind: 'dust',
      rotation: 0,
      rotSpeed: 0,
    });
  }

  private loop = (now: number): void => {
    if (this.isDestroyed) return;
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private getBlizzardIntensity(): number {
    if (!this.blizzard.active) return 0;
    const p = this.blizzard.elapsed / this.blizzard.duration;
    if (p < 0.45) {
      return smoothstep(0.0, 0.45, p);
    }
    if (p < 0.62) {
      return 1.0;
    }
    return 1.0 - smoothstep(0.62, 1.0, p);
  }

  private update(dt: number): void {
    this.totalTime += dt;

    // 0. Smooth background crossfade transition
    if (this.sceneFade < 1.0) {
      this.sceneFade = Math.min(1.0, this.sceneFade + dt / 0.85);
      if (this.sceneFade >= 1.0) {
        this.prevSceneId = null;
        this.prevTuning = null;
        this.prevWindowStates.clear();
        this.prevSmokePuffs = [];
        this.prevBridgeWalker = null;
      }
    }

    // 1. Update Blizzard Reset sequence
    if (this.blizzard.active) {
      this.blizzard.elapsed += dt;
      const p = this.blizzard.elapsed / this.blizzard.duration;
      if (!this.blizzard.wiped && p >= 0.54) {
        this.blizzard.wiped = true;
        this.creations = [];
        this.footprints = [];
        this.sparkles = [];
        this.beckonRipples = [];
        this.character = createInitialCharacter(this.sceneId);
        // Note: Puppy stays visible and cozy across all snowstorm resets!
        if (this.character.activeBuild) {
          this.character.activeBuild.progress = 0.0;
          this.character.phase = 'idle';
          this.character.phaseTimer = 0;
          this.character.phaseDuration = 1.6;
        }
        saveDioramaState(this.creations, this.character);
      }
      if (p >= 1.0) {
        this.blizzard.active = false;
        this.blizzard.elapsed = 0;
        this.blizzard.wiped = false;
        this.emitHud(true);
      }
    }

    const storm = this.getBlizzardIntensity();
    const motionScale = this.reducedMotion ? 0.35 : 1.0;

    // 2. Update gentle ambient falling snow
    const windBase = Math.sin(this.totalTime * 0.28) * 0.012 * motionScale;
    for (const f of this.snow) {
      const sway = Math.sin(this.totalTime * 1.15 + f.driftPhase) * f.driftAmp * motionScale;
      f.x += (f.speedX + windBase + sway + storm * 0.38 * f.depth) * dt;
      f.y += (f.speedY + storm * 0.12 * f.depth) * dt;
      if (f.y > 1.04) {
        f.y = -0.04;
        f.x = Math.random();
      }
      if (f.x > 1.06) f.x = -0.06;
      if (f.x < -0.06) f.x = 1.06;
    }

    // 3. Update heavy swirling blizzard snow (active during storm)
    if (storm > 0.01) {
      for (const f of this.blizzardSnow) {
        const gust = Math.sin(this.totalTime * 4.5 + f.driftPhase) * f.driftAmp;
        f.x += (f.speedX * (0.35 + storm * 1.15) + gust) * dt;
        f.y += f.speedY * (0.4 + storm * 1.1) * dt;
        if (f.y > 1.08) {
          f.y = -0.08;
          f.x = Math.random() - 0.15;
        }
        if (f.x > 1.12) {
          f.x = -0.12;
          f.y = Math.random();
        }
      }
    }

    // 4. Update character & autonomous puppy state machines (pause lightly during peak blizzard)
    if (!this.blizzard.active || storm < 0.45) {
      this.updateCharacter(dt);
      this.updatePuppy(dt, false);
    } else {
      this.updatePuppy(dt, true);
    }

    // 5. Update fading footprints
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const fp = this.footprints[i];
      fp.age += dt;
      const fadeStart = fp.maxAge * 0.3;
      if (fp.age > fadeStart) {
        fp.alpha = Math.max(0, 1 - (fp.age - fadeStart) / (fp.maxAge - fadeStart));
      }
      if (fp.age >= fp.maxAge) {
        this.footprints.splice(i, 1);
      }
    }

    // 6. Update creation click bounce & warm glow timers
    for (const c of this.creations) {
      if (c.bounceTimer && c.bounceTimer > 0) {
        c.bounceTimer = Math.max(0, c.bounceTimer - dt);
      }
      if (c.glowTimer && c.glowTimer > 0) {
        c.glowTimer = Math.max(0, c.glowTimer - dt);
      }
    }

    // 7. Update sparkles & snow dust
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.kind === 'puff') {
        s.vy += 0.048 * dt;
        s.vx *= 0.96;
      } else {
        s.vy += 0.008 * dt;
      }
      s.rotation += s.rotSpeed * dt;
      const life = s.age / s.maxAge;
      s.alpha = life < 0.2 ? life / 0.2 : Math.max(0, 1 - (life - 0.2) / 0.8);
      if (s.age >= s.maxAge) {
        this.sparkles.splice(i, 1);
      }
    }

    // 8. Update beckon ripples
    for (let i = this.beckonRipples.length - 1; i >= 0; i--) {
      const r = this.beckonRipples[i];
      r.age += dt;
      if (r.age >= r.maxAge) {
        this.beckonRipples.splice(i, 1);
      }
    }

    // 9. Update distant window soft on/off cycling
    for (const ws of this.windowStates.values()) {
      ws.timer -= dt;
      if (ws.timer <= 0) {
        if (ws.target > 0.5) {
          ws.target = 0.06;
          ws.timer = 14 + Math.random() * 24;
        } else {
          ws.target = 1.0;
          ws.timer = 26 + Math.random() * 42;
        }
      }
      if (Math.abs(ws.current - ws.target) > 0.005) {
        const dir = ws.target > ws.current ? 1 : -1;
        ws.current += dir * ws.fadeSpeed * dt;
        if (
          (dir === 1 && ws.current > ws.target) ||
          (dir === -1 && ws.current < ws.target)
        ) {
          ws.current = ws.target;
        }
      }
    }

    // 10. Update Christmas lights gentle fade cycle (auto / on / off)
    let desiredHoliday = 0;
    if (this.holidayLightMode === 'on') {
      desiredHoliday = 1.0;
    } else if (this.holidayLightMode === 'off') {
      desiredHoliday = 0.0;
    } else {
      desiredHoliday = this.holidayAutoTarget;
      this.holidayAutoTimer -= dt;
      if (this.holidayAutoTimer <= 0) {
        if (this.holidayAutoTarget > 0.5) {
          this.holidayAutoTarget = 0.0;
          this.holidayAutoTimer = 32; // serene golden twilight pause
        } else {
          this.holidayAutoTarget = 1.0;
          this.holidayAutoTimer = 50; // festive holiday sparkle spell
        }
      }
    }
    const holidayFadeRate = this.holidayLightMode === 'auto' ? 0.32 : 0.9;
    if (Math.abs(this.holidayAlpha - desiredHoliday) > 0.004) {
      const dir = desiredHoliday > this.holidayAlpha ? 1 : -1;
      this.holidayAlpha += dir * holidayFadeRate * dt;
      this.holidayAlpha = Math.max(0, Math.min(1, this.holidayAlpha));
    }

    // 11. Update drifting chimney smoke
    this.smokeEmitAccum += dt;
    if (this.smokeEmitAccum >= 1.55) {
      this.smokeEmitAccum = 0;
      for (const ch of this.tuning.chimneys) {
        this.smokePuffs.push({
          chimneyId: ch.id,
          x: ch.x + (Math.random() - 0.5) * 0.004,
          y: ch.y,
          vx: 0.0036 + Math.random() * 0.0022,
          vy: -0.0095 - Math.random() * 0.0035,
          radius: 0.005 * ch.scale,
          maxRadius: (0.026 + Math.random() * 0.01) * ch.scale,
          alpha: 0.01,
          age: 0,
          maxAge: 10.5 + Math.random() * 4.5,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleAmp: 0.0014 + Math.random() * 0.0016,
        });
      }
      if (this.smokePuffs.length > 54) {
        this.smokePuffs.splice(0, this.smokePuffs.length - 54);
      }
    }

    const smokeWindBoost = storm * 0.045;
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const p = this.smokePuffs[i];
      p.age += dt;
      const life = p.age / p.maxAge;
      const wobble = Math.sin(this.totalTime * 0.8 + p.wobblePhase) * p.wobbleAmp * motionScale;
      p.x += (p.vx + wobble + smokeWindBoost) * dt;
      p.y += p.vy * dt;
      p.radius += (p.maxRadius - p.radius) * Math.min(1, dt * 0.42);
      const fadeIn = Math.min(1, life / 0.16);
      const fadeOut = Math.max(0, 1 - Math.max(0, life - 0.25) / 0.75);
      p.alpha = fadeIn * fadeOut * 0.17 * (1 - storm * 0.45);
      if (p.age >= p.maxAge) {
        this.smokePuffs.splice(i, 1);
      }
    }

    if (this.prevSmokePuffs.length > 0) {
      for (let i = this.prevSmokePuffs.length - 1; i >= 0; i--) {
        const p = this.prevSmokePuffs[i];
        p.age += dt;
        const life = p.age / p.maxAge;
        const wobble = Math.sin(this.totalTime * 0.8 + p.wobblePhase) * p.wobbleAmp * motionScale;
        p.x += (p.vx + wobble + smokeWindBoost) * dt;
        p.y += p.vy * dt;
        p.radius += (p.maxRadius - p.radius) * Math.min(1, dt * 0.42);
        const fadeIn = Math.min(1, life / 0.16);
        const fadeOut = Math.max(0, 1 - Math.max(0, life - 0.25) / 0.75);
        p.alpha = fadeIn * fadeOut * 0.17 * (1 - storm * 0.45);
        if (p.age >= p.maxAge) {
          this.prevSmokePuffs.splice(i, 1);
        }
      }
    }
    if (this.prevBridgeWalker && this.prevBridgeWalker.active) {
      this.prevBridgeWalker.progress += this.prevBridgeWalker.speed * dt;
      this.prevBridgeWalker.stepPhase += dt * 7.8;
      if (this.prevBridgeWalker.progress >= 1) {
        this.prevBridgeWalker.active = false;
      }
    }

    // 12. Rare background events (every 1-3 minutes) — birds or distant strolling silhouette in all 3 scenes
    if (!this.bridgeWalker.active && !this.birdFlock.active && !this.blizzard.active) {
      this.rareEventTimer -= dt;
      if (this.rareEventTimer <= 0) {
        this.rareEventTimer = 65 + Math.random() * 115; // 1–3 minutes
        if (Math.random() > 0.46) {
          this.previewBridgeWalker();
        } else {
          this.previewBirds();
        }
      }
    }

    if (this.bridgeWalker.active) {
      this.bridgeWalker.progress += this.bridgeWalker.speed * dt;
      this.bridgeWalker.stepPhase += dt * 7.8;
      if (this.bridgeWalker.progress >= 1) {
        this.bridgeWalker.active = false;
      }
    }

    if (this.birdFlock.active) {
      this.birdFlock.x += this.birdFlock.vx * dt;
      this.birdFlock.y += this.birdFlock.vy * dt;
      if (this.birdFlock.x < -0.16 || this.birdFlock.x > 1.16) {
        this.birdFlock.active = false;
      }
    }

    // 13. Periodic autosave to localStorage
    this.saveTimer += dt;
    if (this.saveTimer >= 3.0) {
      this.saveTimer = 0;
      saveDioramaState(this.creations, this.character);
    }

    this.emitHud(false);
  }

  private updateCharacter(dt: number): void {
    const ch = this.character;

    if (ch.phase === 'walking' || ch.phase === 'investigating') {
      const dx = ch.targetX - ch.x;
      const dy = ch.targetY - ch.y;
      const dist = Math.hypot(dx, dy);
      const step = CHARACTER_WALK_SPEED * dt;

      if (dist <= step || dist < 0.002) {
        ch.x = ch.targetX;
        ch.y = ch.targetY;
        ch.walkCycle = 0;

        if (ch.activeBuild && this.creations.length < MAX_PARK_CREATIONS) {
          ch.facing = ch.activeBuild.x >= ch.x ? 1 : -1;
          ch.phase = 'building';
          ch.phaseTimer = 0;
          ch.phaseDuration = ch.activeBuild.duration;
          this.emitHud(true);
        } else {
          ch.phase = 'idle';
          ch.phaseTimer = 0;
          ch.phaseDuration = 2.6 + Math.random() * 1.4;
          this.emitHud(true);
        }
      } else {
        const vx = (dx / dist) * step;
        const vy = (dy / dist) * step * 0.72; // gentle ground foreshortening
        ch.x += vx;
        ch.y += vy;
        ch.facing = dx >= -0.001 ? 1 : -1;
        ch.walkCycle += dt * 11.5;

        // Drop subtle footprints in the snow
        ch.lastStepDist += Math.hypot(vx, vy);
        if (ch.lastStepDist >= 0.019) {
          ch.lastStepDist = 0;
          ch.stepSide = ch.stepSide === 1 ? -1 : 1;
          const angle = Math.atan2(vy, vx);
          const perpX = -Math.sin(angle) * 0.0045 * ch.stepSide;
          const perpY = Math.cos(angle) * 0.0028 * ch.stepSide;
          this.footprints.push({
            x: ch.x + perpX,
            y: ch.y + perpY,
            angle,
            side: ch.stepSide,
            alpha: 0.7,
            age: 0,
            maxAge: 14.5,
          });
          if (this.footprints.length > 72) {
            this.footprints.shift();
          }
        }
      }
      return;
    }

    if (ch.phase === 'building' && ch.activeBuild) {
      const ab = ch.activeBuild;
      ab.progress = Math.min(1, ab.progress + dt / ab.duration);
      ch.phaseTimer = ab.progress * ab.duration;
      ch.facing = ab.x >= ch.x ? 1 : -1;

      // Subtle snow dust puffs while rolling/shaping snow
      if (Math.random() < dt * 4.5) {
        const dir = ch.facing;
        this.spawnSnowDust(ch.x + dir * 0.028, ch.y - 0.012);
      }
      if (ab.progress > 0.35 && Math.random() < dt * 3.0) {
        this.spawnSnowDust(ab.x, ab.y - 0.02 - ab.progress * 0.04);
      }

      if (ab.progress >= 1) {
        const finished: Creation = {
          id: makeId(),
          type: ab.type,
          x: ab.x,
          y: ab.y,
          scale: ab.scale,
          flipX: ab.flipX,
          createdAt: Date.now(),
          bounceTimer: 0.75,
          glowTimer: 1.5,
        };
        this.creations.push(finished);
        this.spawnSparkleBurst(finished.x, finished.y - 0.055, 22, true);
        this.sound.playCompleteChime();

        ch.activeBuild = null;
        ch.admiringCreationId = finished.id;
        ch.phase = 'admiring';
        ch.phaseTimer = 0;
        ch.phaseDuration = 3.8;
        saveDioramaState(this.creations, this.character);
        this.emitHud(true);
      }
      return;
    }

    // Idle or Admiring
    ch.phaseTimer += dt;
    if (ch.phaseTimer >= ch.phaseDuration) {
      ch.phaseTimer = 0;
      ch.admiringCreationId = null;

      if (this.creations.length < MAX_PARK_CREATIONS) {
        // If we already queued a fresh build (e.g. after blizzard reset), head right there
        if (ch.activeBuild) {
          const standOffset = Math.random() > 0.5 ? -0.044 : 0.044;
          const stand = clampToWalkableArea(ch.activeBuild.x + standOffset, ch.activeBuild.y + 0.008, this.sceneId);
          ch.targetX = stand.x;
          ch.targetY = stand.y;
          ch.facing = stand.x >= ch.x ? 1 : -1;
          ch.phase = 'walking';
          this.emitHud(true);
          return;
        }

        const nextType = pickNextCreationType(this.creations);
        const spot = pickClearBuildSpot(this.creations, nextType, this.sceneId);
        if (spot) {
          const standOffset = Math.random() > 0.5 ? -0.044 : 0.044;
          const stand = clampToWalkableArea(spot.x + standOffset, spot.y + 0.008, this.sceneId);
          ch.activeBuild = {
            type: nextType,
            x: spot.x,
            y: spot.y,
            scale: 0.94 + Math.random() * 0.14,
            flipX: Math.random() > 0.5,
            progress: 0,
            duration: CREATION_META[nextType].buildDuration,
          };
          ch.targetX = stand.x;
          ch.targetY = stand.y;
          ch.facing = stand.x >= ch.x ? 1 : -1;
          ch.phase = 'walking';
          this.emitHud(true);
          return;
        }
      }

      // Park is cozy and full — wander between creations peacefully
      const wander = pickWanderSpot(this.sceneId);
      ch.activeBuild = null;
      ch.targetX = wander.x;
      ch.targetY = wander.y;
      ch.facing = wander.x >= ch.x ? 1 : -1;
      ch.phase = 'walking';
      this.emitHud(true);
    }
  }

  private updatePuppy(dt: number, shelterInStorm: boolean): void {
    const p = this.puppy;
    if (p.hopTimer > 0) p.hopTimer = Math.max(0, p.hopTimer - dt);
    if (p.glowTimer > 0) p.glowTimer = Math.max(0, p.glowTimer - dt);

    if (shelterInStorm) {
      p.phase = 'sitting';
      p.trotCycle = 0;
      return;
    }

    if (p.phase === 'trotting') {
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      const step = PUPPY_TROT_SPEED * dt;

      if (dist <= step || dist < 0.002) {
        p.x = p.targetX;
        p.y = p.targetY;
        p.trotCycle = 0;
        p.phaseTimer = 0;

        if (this.character.phase === 'building' && this.character.activeBuild) {
          p.facing = this.character.activeBuild.x >= p.x ? 1 : -1;
          p.phase = 'watching';
          p.phaseDuration = 5.5 + Math.random() * 4.5;
        } else {
          p.facing = Math.random() > 0.35 ? (this.character.x >= p.x ? 1 : -1) : p.facing;
          p.phase = 'sitting';
          p.phaseDuration = 4.2 + Math.random() * 4.5;
        }
      } else {
        const vx = (dx / dist) * step;
        const vy = (dy / dist) * step * 0.72;
        p.x += vx;
        p.y += vy;
        p.facing = dx >= -0.001 ? 1 : -1;
        p.trotCycle += dt * 15;

        // Drop faint tiny paw prints in the snow
        p.lastStepDist += Math.hypot(vx, vy);
        if (p.lastStepDist >= 0.015) {
          p.lastStepDist = 0;
          p.stepSide = p.stepSide === 1 ? -1 : 1;
          const angle = Math.atan2(vy, vx);
          const perpX = -Math.sin(angle) * 0.003 * p.stepSide;
          const perpY = Math.cos(angle) * 0.002 * p.stepSide;
          this.footprints.push({
            x: p.x + perpX,
            y: p.y + perpY,
            angle,
            side: p.stepSide,
            alpha: 0.58,
            age: 0,
            maxAge: 11.5,
            kind: 'paw',
          });
          if (this.footprints.length > 96) {
            this.footprints.shift();
          }
        }
      }
      return;
    }

    // Sitting or watching the little girl build
    if (p.phase === 'watching') {
      p.facing = this.character.x >= p.x ? 1 : -1;
    }

    p.phaseTimer += dt;
    if (p.phaseTimer >= p.phaseDuration) {
      p.phaseTimer = 0;

      // If the girl is busy building and the puppy isn't already nearby, trot over to watch her
      const ab = this.character.activeBuild;
      if (this.character.phase === 'building' && ab) {
        const distToBuild = Math.hypot(p.x - ab.x, p.y - ab.y);
        if (distToBuild > 0.16) {
          const side = p.x >= ab.x ? 1 : -1;
          const watchSpot = clampToWalkableArea(
            ab.x + side * (0.095 + Math.random() * 0.035),
            ab.y + 0.014 + Math.random() * 0.016,
            this.sceneId
          );
          p.targetX = watchSpot.x;
          p.targetY = watchSpot.y;
          p.facing = watchSpot.x >= p.x ? 1 : -1;
          p.phase = 'trotting';
          return;
        }
      }

      // Otherwise trot playfully around the open snow meadow
      const spot = pickWanderSpot(this.sceneId);
      p.targetX = spot.x;
      p.targetY = spot.y;
      p.facing = spot.x >= p.x ? 1 : -1;
      p.phase = 'trotting';
    }
  }

  private getStatusText(): string {
    if (this.blizzard.active) {
      return this.blizzard.wiped ? 'Fresh snow settling...' : 'Snowstorm sweeping through...';
    }
    const ch = this.character;
    if (ch.phase === 'building' && ch.activeBuild) {
      return CREATION_META[ch.activeBuild.type].actionLabel;
    }
    if (ch.phase === 'admiring') {
      const admired = this.creations.find((c) => c.id === ch.admiringCreationId);
      if (admired) return CREATION_META[admired.type].admireLabel;
      return 'Admiring the park';
    }
    if (ch.phase === 'investigating') {
      return 'Checking out that spot...';
    }
    if (ch.phase === 'walking') {
      if (ch.activeBuild) {
        return 'Finding a snowy spot...';
      }
      return 'Strolling in the snow';
    }
    if (this.creations.length >= MAX_PARK_CREATIONS) {
      return 'Enjoying the winter park';
    }
    return 'Looking around the park';
  }

  private emitHud(force: boolean): void {
    const isBuilding = this.character.phase === 'building' && !!this.character.activeBuild;
    const rawProgress = isBuilding ? this.character.activeBuild!.progress : 0;
    const roundedProgress = Math.round(rawProgress * 50) / 50;
    const statusText = this.getStatusText();
    const lightsVisible = this.holidayAlpha > 0.08;
    const key = `${statusText}|${this.creations.length}|${isBuilding}|${roundedProgress}|${this.blizzard.active}|${this.sound.isEnabled()}|${!!this.assets}|${this.holidayLightMode}|${lightsVisible}|${this.tuningMode}|${this.selectedTuneInfo || ''}|${this.sceneId}`;
    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.onHudUpdate({
      statusText,
      creationCount: this.creations.length,
      isBuilding,
      buildProgress: rawProgress,
      isBlizzard: this.blizzard.active,
      soundEnabled: this.sound.isEnabled(),
      parkFull: this.creations.length >= MAX_PARK_CREATIONS,
      isLoaded: !!this.assets,
      holidayLightMode: this.holidayLightMode,
      holidayLightsVisible: lightsVisible,
      tuningMode: this.tuningMode,
      selectedTuneInfo: this.selectedTuneInfo,
      sceneId: this.sceneId,
      sceneLabel: SCENES[this.sceneId].label,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Fallback twilight base
    ctx.fillStyle = '#141c2c';
    ctx.fillRect(0, 0, this.width, this.height);

    if (!this.assets) {
      ctx.restore();
      return;
    }

    const storm = this.getBlizzardIntensity();
    const toCanvas = (nx: number, ny: number) => this.sceneToCanvas(nx, ny);
    const fadeEased = smoothstep(0, 1, this.sceneFade);
    const crossfading = this.prevSceneId !== null && fadeEased < 0.999;

    // 1. Background scene (with gentle crossfade when switching backdrops)
    if (crossfading && this.prevSceneId) {
      const prevAlpha = 1 - fadeEased;
      ctx.drawImage(
        this.assets.backgrounds[this.prevSceneId],
        this.transform.x,
        this.transform.y,
        this.transform.w,
        this.transform.h
      );
      if (this.prevTuning) {
        drawChimneySmoke(ctx, this.prevSmokePuffs, toCanvas, this.transform.w, prevAlpha);
        drawAmbientLightHalos(
          ctx,
          this.prevTuning,
          this.prevWindowStates,
          toCanvas,
          this.transform.w,
          this.totalTime,
          storm,
          this.holidayAlpha,
          this.reducedMotion,
          SCENES[this.prevSceneId].hasBridge,
          prevAlpha
        );
        if (this.prevBridgeWalker) {
          drawBridgeWalker(
            ctx,
            this.prevBridgeWalker,
            this.prevTuning.bridge,
            toCanvas,
            this.transform.h,
            storm,
            this.getWalkerScale(this.prevSceneId),
            prevAlpha
          );
        }
        drawHolidayLightStrings(
          ctx,
          this.prevTuning.strings,
          toCanvas,
          this.transform.w,
          this.totalTime,
          this.holidayAlpha,
          storm,
          this.reducedMotion,
          prevAlpha
        );
      }

      ctx.save();
      ctx.globalAlpha = fadeEased;
      ctx.drawImage(
        this.assets.backgrounds[this.sceneId],
        this.transform.x,
        this.transform.y,
        this.transform.w,
        this.transform.h
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        this.assets.backgrounds[this.sceneId],
        this.transform.x,
        this.transform.y,
        this.transform.w,
        this.transform.h
      );
    }

    // 2. Distant twilight sky birds & wispy chimney smoke
    drawSkyBirds(ctx, this.birdFlock, toCanvas, this.transform.w, this.totalTime, storm);
    drawChimneySmoke(ctx, this.smokePuffs, toCanvas, this.transform.w, fadeEased);

    // 3. Soft pulsing ambient halos on lamps, windows (with gentle fade on/off), & pond shimmers
    drawAmbientLightHalos(
      ctx,
      this.tuning,
      this.windowStates,
      toCanvas,
      this.transform.w,
      this.totalTime,
      storm,
      this.holidayAlpha,
      this.reducedMotion,
      SCENES[this.sceneId].hasBridge,
      fadeEased
    );

    // 4. Tiny silhouetted figure occasionally strolling across the bridge or distant snowy path
    drawBridgeWalker(
      ctx,
      this.bridgeWalker,
      this.tuning.bridge,
      toCanvas,
      this.transform.h,
      storm,
      this.getWalkerScale(this.sceneId),
      fadeEased
    );

    // 5. Traditional curved Christmas light strings along bridge, eaves, railings & tree boughs
    drawHolidayLightStrings(
      ctx,
      this.tuning.strings,
      toCanvas,
      this.transform.w,
      this.totalTime,
      this.holidayAlpha,
      storm,
      this.reducedMotion,
      fadeEased
    );

    // 6. Fading footprints & paw prints in the snow
    this.renderFootprints(ctx);

    // 7. Gentle click beckon rings in the snow
    this.renderBeckonRipples(ctx);

    // 8. Y-sorted creations, active build progress sculpture, character, and puppy
    this.renderEntities(ctx);

    // 9. Sparkles & snow dust puffs
    this.renderSparkles(ctx);

    // 10. Continuous gentle falling snow
    this.renderSnow(ctx);

    // 11. Placement Tuning coordinate markers when enabled
    if (this.tuningMode) {
      drawTuningOverlay(
        ctx,
        this.getTuneHandles(),
        this.tuning,
        this.selectedHandleKey,
        toCanvas,
        true
      );
    }

    // 12. Dramatic 4-second blizzard overlay when active
    if (this.blizzard.active) {
      this.renderBlizzardOverlay(ctx);
    }

    ctx.restore();
  }

  private renderFootprints(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const fp of this.footprints) {
      const pos = this.sceneToCanvas(fp.x, fp.y);
      const pScale = getPerspectiveScale(fp.y);
      const scaleRef = pScale * (this.transform.w / 1344);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(fp.angle);

      if (fp.kind === 'paw') {
        const r = Math.max(1.2, 2.3 * scaleRef);
        ctx.fillStyle = `rgba(116, 138, 174, ${(fp.alpha * 0.34).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(-r * 0.3, 0, r * 0.9, r * 0.65, 0, 0, Math.PI * 2);
        ctx.ellipse(r * 0.85, -r * 0.55, r * 0.42, r * 0.36, 0, 0, Math.PI * 2);
        ctx.ellipse(r * 1.0, 0, r * 0.42, r * 0.36, 0, 0, Math.PI * 2);
        ctx.ellipse(r * 0.85, r * 0.55, r * 0.42, r * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const rx = 5.5 * scaleRef;
        const ry = 2.6 * scaleRef;
        ctx.fillStyle = `rgba(116, 138, 174, ${(fp.alpha * 0.36).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(1.8, rx), Math.max(0.9, ry), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
    ctx.restore();
  }

  private renderBeckonRipples(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const r of this.beckonRipples) {
      const t = r.age / r.maxAge;
      const pos = this.sceneToCanvas(r.x, r.y);
      const radius = (8 + t * 34) * (this.transform.w / 1344);
      const alpha = (1 - t) * 0.55;
      ctx.strokeStyle = `rgba(255, 232, 180, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, radius, radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderEntities(ctx: CanvasRenderingContext2D): void {
    if (!this.assets) return;

    const items: RenderableItem[] = [];

    // Placed creations
    for (const c of this.creations) {
      items.push({
        y: c.y,
        draw: (cctx) => this.drawPlacedCreation(cctx, c),
      });
    }

    // Active creation being rolled/revealed
    if (this.character.phase === 'building' && this.character.activeBuild && this.character.activeBuild.progress > 0.02) {
      const ab = this.character.activeBuild;
      items.push({
        y: ab.y,
        draw: (cctx) => this.drawActiveBuildCreation(cctx, ab),
      });
    }

    // Character
    items.push({
      y: this.character.y,
      draw: (cctx) => this.drawCharacter(cctx),
    });

    // Autonomous Puppy companion
    items.push({
      y: this.puppy.y,
      draw: (cctx) => this.drawPuppy(cctx),
    });

    items.sort((a, b) => a.y - b.y);
    for (const item of items) {
      item.draw(ctx);
    }
  }

  private drawContactShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, width: number, alpha = 0.28): void {
    const rx = width * 0.5;
    const ry = Math.max(4, rx * 0.24);
    const grad = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    grad.addColorStop(0, `rgba(42, 58, 88, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.65, `rgba(68, 86, 120, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(68, 86, 120, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / (rx || 1));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPlacedCreation(ctx: CanvasRenderingContext2D, c: Creation): void {
    const rect = this.getCreationDrawRect(c);
    if (!rect) return;
    const { cx, bottomY, drawW, drawH, sprite } = rect;
    const meta = CREATION_META[c.type];

    // Soft contact shadow grounded in the snow
    this.drawContactShadow(ctx, cx, bottomY - drawH * 0.03, drawW * meta.shadowWidthFrac, 0.26);

    // Warm click / completion aura glow behind sculpture
    if (c.glowTimer && c.glowTimer > 0) {
      const gAlpha = Math.min(1, c.glowTimer) * 0.42;
      const gr = Math.max(drawW, drawH) * 0.72;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const grad = ctx.createRadialGradient(cx, bottomY - drawH * 0.48, 0, cx, bottomY - drawH * 0.48, gr);
      grad.addColorStop(0, `rgba(255, 224, 150, ${gAlpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 200, 110, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, bottomY - drawH * 0.48, gr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Springy bounce transform on click / completion
    let scaleX = 1;
    let scaleY = 1;
    let offsetY = 0;
    if (c.bounceTimer && c.bounceTimer > 0) {
      const p = 1 - c.bounceTimer / 0.72;
      const hop = Math.sin(p * Math.PI) * Math.exp(-p * 2.2);
      const squash = Math.sin(p * Math.PI * 3.0) * Math.exp(-p * 3.4) * 0.14;
      scaleX = 1 + squash;
      scaleY = 1 - squash * 0.9;
      offsetY = -hop * drawH * 0.12;
    }

    // Subtle hover warmth cue
    const isHovered = this.hoverCreationId === c.id;
    ctx.save();
    ctx.translate(cx, bottomY + offsetY);
    if (c.flipX) ctx.scale(-1, 1);
    ctx.scale(scaleX, scaleY);
    if (isHovered) {
      ctx.filter = 'brightness(1.06)';
    }
    ctx.drawImage(sprite.canvas, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();

    // Mini Igloo pulsing doorway lantern glow
    if (meta.hasLanternGlow && meta.lanternOffset) {
      const lx = cx + (c.flipX ? -meta.lanternOffset.x : meta.lanternOffset.x) * drawW;
      const ly = bottomY + offsetY + meta.lanternOffset.y * drawH;
      const pulse = 0.24 + Math.sin(this.totalTime * 2.4 + c.createdAt * 0.001) * 0.07;
      const r = drawW * 0.36;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      grad.addColorStop(0, `rgba(255, 198, 96, ${pulse.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(255, 168, 72, ${(pulse * 0.36).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 168, 72, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawActiveBuildCreation(ctx: CanvasRenderingContext2D, ab: ActiveBuild): void {
    const rect = this.getCreationDrawRect(ab);
    if (!rect) return;
    const { cx, bottomY, drawW, drawH, sprite } = rect;
    const meta = CREATION_META[ab.type];
    const p = Math.max(0.01, Math.min(1, ab.progress));

    // Smooth scale growth + ground-anchored reveal from 0% to 100%
    const revealFrac = Math.min(1, 0.2 + p * 0.8);
    const scaleGrowth = 0.42 + Math.min(1, easeOutBack(Math.min(1, p * 1.05))) * 0.58;
    const curW = drawW * scaleGrowth;
    const curH = drawH * scaleGrowth;

    this.drawContactShadow(ctx, cx, bottomY - curH * 0.02, curW * meta.shadowWidthFrac, 0.22 * (0.4 + p * 0.6));

    // Subtle soft snow mound beneath it as it starts
    if (p < 0.7) {
      const moundAlpha = (1 - p / 0.7) * 0.55;
      ctx.save();
      ctx.fillStyle = `rgba(225, 236, 250, ${moundAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(cx, bottomY, curW * 0.44, curH * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    // Clip vertically from bottom up so snow sculptures feel built up from the snow
    const visibleH = curH * revealFrac;
    ctx.beginPath();
    ctx.rect(cx - curW * 0.6, bottomY - visibleH, curW * 1.2, visibleH + 12);
    ctx.clip();

    ctx.globalAlpha = Math.min(1, 0.35 + p * 0.65);
    ctx.translate(cx, bottomY);
    if (ab.flipX) ctx.scale(-1, 1);
    ctx.drawImage(sprite.canvas, -curW / 2, -curH, curW, curH);
    ctx.restore();

    // Soft warm glow ring right around the active build footprint
    const ringAlpha = 0.18 + Math.sin(this.totalTime * 3.0) * 0.06;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 230, 172, ${ringAlpha.toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.ellipse(cx, bottomY, drawW * 0.42, drawH * 0.09, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawCharacter(ctx: CanvasRenderingContext2D): void {
    if (!this.assets) return;
    const ch = this.character;
    const isRolling = ch.phase === 'building';
    const sprite = isRolling ? this.assets.charRoll : this.assets.charIdle;
    const pScale = getPerspectiveScale(ch.y);
    const drawH = this.transform.h * CHARACTER_BASE_HEIGHT_FRAC * pScale * (isRolling ? 0.96 : 1.0);
    const drawW = drawH * sprite.aspect;
    const pos = this.sceneToCanvas(ch.x, ch.y);

    // Contact shadow
    this.drawContactShadow(ctx, pos.x, pos.y - drawH * 0.02, drawW * (isRolling ? 0.72 : 0.64), 0.3);

    // Lively cozy motion transforms
    let hopY = 0;
    let tilt = 0;
    let shiftX = 0;
    const motionScale = this.reducedMotion ? 0.3 : 1.0;

    if (ch.phase === 'walking' || ch.phase === 'investigating') {
      hopY = -Math.abs(Math.sin(ch.walkCycle)) * drawH * 0.055 * motionScale;
      tilt = Math.sin(ch.walkCycle) * 0.055 * motionScale;
    } else if (ch.phase === 'building') {
      // Gentle pushing/rolling rhythm
      const push = Math.sin(this.totalTime * 4.2);
      shiftX = push * drawW * 0.045 * ch.facing * motionScale;
      hopY = -Math.abs(push) * drawH * 0.025 * motionScale;
      tilt = push * 0.045 * ch.facing * motionScale;
    } else if (ch.phase === 'admiring') {
      // Joyful little admiring bounce & lean
      const cheer = Math.sin(this.totalTime * 5.8);
      hopY = -Math.max(0, cheer) * drawH * 0.045 * motionScale;
      tilt = Math.sin(this.totalTime * 2.9) * 0.06 * motionScale;
    } else {
      // Gentle cozy breathing idle
      hopY = Math.sin(this.totalTime * 2.0) * drawH * 0.012 * motionScale;
    }

    ctx.save();
    ctx.translate(pos.x + shiftX, pos.y + hopY);
    ctx.rotate(tilt);
    if (ch.facing === -1) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sprite.canvas, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }

  private drawPuppy(ctx: CanvasRenderingContext2D): void {
    const rect = this.getPuppyDrawRect();
    if (!rect) return;
    const { cx, bottomY, drawW, drawH, sprite } = rect;
    const p = this.puppy;
    const isTrotting = p.phase === 'trotting';

    // Soft grounded contact shadow
    this.drawContactShadow(ctx, cx, bottomY - drawH * 0.03, drawW * (isTrotting ? 0.78 : 0.72), 0.28);

    // Warm playful glow aura when clicked
    if (p.glowTimer > 0) {
      const gAlpha = Math.min(1, p.glowTimer) * 0.44;
      const gr = Math.max(drawW, drawH) * 0.85;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const grad = ctx.createRadialGradient(cx, bottomY - drawH * 0.45, 0, cx, bottomY - drawH * 0.45, gr);
      grad.addColorStop(0, `rgba(255, 224, 150, ${gAlpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 200, 110, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, bottomY - drawH * 0.45, gr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    let hopY = 0;
    let tilt = 0;
    const motionScale = this.reducedMotion ? 0.3 : 1.0;

    if (isTrotting) {
      hopY = -Math.abs(Math.sin(p.trotCycle)) * drawH * 0.1 * motionScale;
      tilt = Math.sin(p.trotCycle) * 0.065 * motionScale;
    } else {
      // Gentle cozy sitting breathing & occasional happy wiggle
      hopY = Math.sin(this.totalTime * 2.5 + 1.2) * drawH * 0.015 * motionScale;
      tilt = Math.sin(this.totalTime * 1.9 + 0.6) * 0.022 * motionScale;
    }

    // Extra joyful hop on click
    if (p.hopTimer > 0) {
      const t = 1 - p.hopTimer / 0.65;
      hopY -= Math.sin(t * Math.PI) * Math.exp(-t * 1.6) * drawH * 0.28;
      tilt += Math.sin(t * Math.PI * 2) * 0.08;
    }

    ctx.save();
    ctx.translate(cx, bottomY + hopY);
    ctx.rotate(tilt);
    if (p.facing === -1) {
      ctx.scale(-1, 1);
    }
    if (this.hoverPuppy) {
      ctx.filter = 'brightness(1.07)';
    }
    ctx.drawImage(sprite.canvas, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }

  private renderSparkles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const s of this.sparkles) {
      const pos = this.sceneToCanvas(s.x, s.y);
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.globalAlpha = s.alpha;

      if (s.kind === 'star') {
        ctx.rotate(s.rotation);
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 8;
        const r = s.size;
        const inner = r * 0.34;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? r : inner;
          if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(0, 0, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private renderSnow(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const f of this.snow) {
      const x = f.x * this.width;
      const y = f.y * this.height;
      ctx.fillStyle = `rgba(244, 248, 255, ${f.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderBlizzardOverlay(ctx: CanvasRenderingContext2D): void {
    const storm = this.getBlizzardIntensity();
    const p = this.blizzard.elapsed / this.blizzard.duration;

    // Thick frosted winter mist washing across the park and peaking near wipe (0.45..0.62)
    const mistAlpha = Math.pow(storm, 0.9) * 0.88;
    const grad = ctx.createLinearGradient(0, 0, this.width * 0.35, this.height);
    grad.addColorStop(0, `rgba(218, 232, 248, ${mistAlpha.toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(235, 243, 252, ${(mistAlpha * 1.05).toFixed(3)})`);
    grad.addColorStop(1, `rgba(208, 224, 242, ${(mistAlpha * 0.95).toFixed(3)})`);

    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Sweeping diagonal wind ribbons
    if (storm > 0.15) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${(storm * 0.28).toFixed(3)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const seed = i * 97.3;
        const speed = 1.6 + (i % 4) * 0.35;
        const yBase = ((i * 79 + this.totalTime * 110) % (this.height + 160)) - 80;
        const xStart = ((this.totalTime * 950 * speed + seed * 12) % (this.width + 600)) - 300;
        const len = 180 + (i % 5) * 65;
        ctx.beginPath();
        ctx.moveTo(xStart, yBase);
        ctx.lineTo(xStart + len, yBase + len * 0.24);
        ctx.stroke();
      }
    }

    // Heavy multi-layer swirling blizzard snow flakes
    for (const f of this.blizzardSnow) {
      const x = f.x * this.width;
      const y = f.y * this.height;
      const alpha = f.alpha * Math.min(1, storm * 1.35);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      // Slight motion streak during peak gusts
      const streak = storm * f.depth * 14;
      ctx.ellipse(x, y, f.radius + streak * 0.5, Math.max(1.2, f.radius * 0.72), 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle soft whiteout peak right at the instant the park wipes clean
    if (p > 0.42 && p < 0.66) {
      const flash = Math.sin(((p - 0.42) / 0.24) * Math.PI) * 0.48;
      ctx.fillStyle = `rgba(248, 252, 255, ${flash.toFixed(3)})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    ctx.restore();
  }
}
