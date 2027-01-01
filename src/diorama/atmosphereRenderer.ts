import { HOLIDAY_BULB_PALETTE } from './atmosphereConfig';
import {
  BackgroundTuningConfig,
  BirdFlock,
  BridgePath,
  BridgeWalker,
  HolidayLightString,
  SmokePuff,
  TuneHandle,
  Vec2,
  WindowLifeState,
} from './types';

export type SceneToCanvasFn = (nx: number, ny: number) => Vec2;

/**
 * Evaluate a quadratic Bezier curve passing through p0 (t=0), pMid (t=0.5), and p2 (t=1).
 */
export function evalArcPoint(left: Vec2, peak: Vec2, right: Vec2, t: number): Vec2 {
  // Control point such that B(0.5) = peak
  const cx = 2 * peak.x - 0.5 * (left.x + right.x);
  const cy = 2 * peak.y - 0.5 * (left.y + right.y);
  const inv = 1 - t;
  return {
    x: inv * inv * left.x + 2 * inv * t * cx + t * t * right.x,
    y: inv * inv * left.y + 2 * inv * t * cy + t * t * right.y,
  };
}

/**
 * Evaluate a curved hanging string of holiday lights between start and end with downward sag.
 */
export function evalStringPoint(str: HolidayLightString, t: number): Vec2 {
  const cx = (str.start.x + str.end.x) * 0.5;
  const cy = (str.start.y + str.end.y) * 0.5 + str.sag * 2;
  const inv = 1 - t;
  return {
    x: inv * inv * str.start.x + 2 * inv * t * cx + t * t * str.end.x,
    y: inv * inv * str.start.y + 2 * inv * t * cy + t * t * str.end.y,
  };
}

/**
 * Draw organic flickering lamps, distant windows (some softly fading on/off),
 * and gentle warm + festive pond water reflections.
 */
export function drawAmbientLightHalos(
  ctx: CanvasRenderingContext2D,
  tuning: BackgroundTuningConfig,
  windowStates: Map<string, WindowLifeState>,
  sceneToCanvas: SceneToCanvasFn,
  sceneW: number,
  totalTime: number,
  stormIntensity: number,
  holidayAlpha: number,
  reducedMotion: boolean,
  hasBridge = true,
  sceneAlpha = 1
): void {
  const visibility = (1 - stormIntensity * 0.55) * sceneAlpha;
  if (visibility <= 0.005) return;
  const motionScale = reducedMotion ? 0.3 : 1.0;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  for (const pt of tuning.lights) {
    const pos = sceneToCanvas(pt.x, pt.y);

    // Organic multi-harmonic gaslight/window flicker
    const flickerA = Math.sin(totalTime * pt.pulseSpeed + pt.phase);
    const flickerB = Math.sin(totalTime * pt.pulseSpeed * 2.37 + pt.phase * 1.9) * 0.35;
    const flickerC = Math.sin(totalTime * pt.pulseSpeed * 0.43 + pt.phase * 0.7) * 0.25;
    const organic = (flickerA + flickerB + flickerC) * 0.65 * pt.pulseAmp * motionScale;

    let lifeMul = 1.0;
    if (pt.kind === 'window' && pt.canToggle) {
      const ws = windowStates.get(pt.id);
      if (ws) lifeMul = ws.current;
    }

    const alpha = Math.max(0.0, (pt.baseAlpha + organic) * visibility * lifeMul);
    if (alpha <= 0.005) continue;

    if (pt.kind === 'shimmer') {
      const sway = Math.sin(totalTime * pt.pulseSpeed * 1.25 + pt.phase) * 0.08 * motionScale;
      const rx = pt.radius * sceneW * (0.94 + sway);
      const ry = rx * 0.24;
      const driftX = Math.sin(totalTime * 0.6 + pt.phase) * sceneW * 0.004 * motionScale;

      ctx.save();
      ctx.translate(pos.x + driftX, pos.y);
      ctx.scale(1, ry / (rx || 1));
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      grad.addColorStop(0, `rgba(${pt.color}, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${pt.color}, ${(alpha * 0.34).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${pt.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const r =
        pt.radius *
        sceneW *
        (1 + Math.sin(totalTime * pt.pulseSpeed * 0.72 + pt.phase) * 0.045 * motionScale);
      const grad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r);
      grad.addColorStop(0, `rgba(${pt.color}, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.38, `rgba(${pt.color}, ${(alpha * 0.42).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${pt.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Faint colorful water reflection ripples beneath bridge when Christmas lights are glowing
  if (hasBridge && holidayAlpha > 0.04) {
    const bridgeCenter = evalArcPoint(
      tuning.bridge.left,
      tuning.bridge.peak,
      tuning.bridge.right,
      0.5
    );
    for (let i = 0; i < 6; i++) {
      const frac = 0.22 + (i / 5) * 0.56;
      const pTop = evalArcPoint(tuning.bridge.left, tuning.bridge.peak, tuning.bridge.right, frac);
      const ryNorm = bridgeCenter.y + 0.165 + (i % 3) * 0.022;
      const pos = sceneToCanvas(pTop.x, ryNorm);
      const pal = HOLIDAY_BULB_PALETTE[i % HOLIDAY_BULB_PALETTE.length];
      const shimmer = 0.68 + Math.sin(totalTime * (1.2 + i * 0.18) + i * 1.4) * 0.32 * motionScale;
      const a = 0.068 * holidayAlpha * visibility * shimmer;
      const rx = sceneW * (0.022 + (i % 2) * 0.008);
      const ry = rx * 0.22;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.scale(1, ry / (rx || 1));
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      grad.addColorStop(0, `rgba(${pal.glow}, ${a.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${pal.glow}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Draw delicate curved strings of classic vintage Christmas lights with soft halos & slow twinkle.
 */
export function drawHolidayLightStrings(
  ctx: CanvasRenderingContext2D,
  strings: HolidayLightString[],
  sceneToCanvas: SceneToCanvasFn,
  sceneW: number,
  totalTime: number,
  masterAlpha: number,
  stormIntensity: number,
  reducedMotion: boolean,
  sceneAlpha = 1
): void {
  if (masterAlpha <= 0.01 || sceneAlpha <= 0.005) return;
  const visibility = masterAlpha * (1 - stormIntensity * 0.45) * sceneAlpha;
  const scaleRef = sceneW / 1344;
  const motionScale = reducedMotion ? 0.25 : 1.0;

  ctx.save();

  for (let sIdx = 0; sIdx < strings.length; sIdx++) {
    const str = strings[sIdx];
    const p0 = sceneToCanvas(str.start.x, str.start.y);
    const p2 = sceneToCanvas(str.end.x, str.end.y);
    const ctrl = sceneToCanvas(
      (str.start.x + str.end.x) * 0.5,
      (str.start.y + str.end.y) * 0.5 + str.sag * 2
    );

    // Subtle dark evergreen wire cord
    ctx.strokeStyle = `rgba(26, 36, 44, ${(0.55 * visibility).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.8, 1.3 * scaleRef);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
    ctx.stroke();

    // Vintage muted holiday bulbs along the curve
    const count = Math.max(3, str.bulbCount);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const bp = evalStringPoint(str, t);
      const pos = sceneToCanvas(bp.x, bp.y);
      const pal = HOLIDAY_BULB_PALETTE[(i + sIdx * 2) % HOLIDAY_BULB_PALETTE.length];

      // Slow cozy twinkle per bulb
      const phase = sIdx * 2.1 + i * 1.37;
      const twinkle =
        0.74 +
        0.26 *
          (0.65 * Math.sin(totalTime * (0.95 + (i % 4) * 0.22) + phase) +
            0.35 * Math.sin(totalTime * 1.9 + phase * 1.6)) *
          motionScale;

      const bulbR = Math.max(1.5, 2.35 * str.bulbSize * scaleRef);
      const haloR = bulbR * 5.8;
      const dropY = bulbR * 0.85;

      // Additive soft halo
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const grad = ctx.createRadialGradient(
        pos.x,
        pos.y + dropY,
        0,
        pos.x,
        pos.y + dropY,
        haloR
      );
      grad.addColorStop(0, `rgba(${pal.glow}, ${(0.42 * twinkle * visibility).toFixed(3)})`);
      grad.addColorStop(0.42, `rgba(${pal.glow}, ${(0.16 * twinkle * visibility).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${pal.glow}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y + dropY, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tiny muted bulb socket/cap
      ctx.fillStyle = `rgba(38, 46, 48, ${(0.7 * visibility).toFixed(3)})`;
      ctx.fillRect(pos.x - bulbR * 0.38, pos.y - bulbR * 0.2, bulbR * 0.76, bulbR * 0.65);

      // Soft colored glass bulb
      ctx.globalAlpha = Math.min(1, 0.92 * twinkle * visibility);
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + dropY, bulbR * 0.86, bulbR * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm pinpoint filament core
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y + dropY * 0.82, bulbR * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}

/**
 * Draw slow, wispy semi-transparent chimney smoke puffs drifting upward with wind.
 */
export function drawChimneySmoke(
  ctx: CanvasRenderingContext2D,
  puffs: SmokePuff[],
  sceneToCanvas: SceneToCanvasFn,
  sceneW: number,
  sceneAlpha = 1
): void {
  if (puffs.length === 0 || sceneAlpha <= 0.005) return;

  ctx.save();
  for (const puff of puffs) {
    const pos = sceneToCanvas(puff.x, puff.y);
    const r = Math.max(2, puff.radius * sceneW);
    const a = puff.alpha * sceneAlpha;
    const grad = ctx.createRadialGradient(pos.x, pos.y, r * 0.08, pos.x, pos.y, r);
    grad.addColorStop(0, `rgba(218, 224, 238, ${(a * 0.9).toFixed(3)})`);
    grad.addColorStop(0.45, `rgba(192, 202, 224, ${(a * 0.48).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(176, 188, 214, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw a tiny silhouetted figure strolling peacefully across the stone arch bridge.
 */
export function drawBridgeWalker(
  ctx: CanvasRenderingContext2D,
  walker: BridgeWalker,
  bridge: BridgePath,
  sceneToCanvas: SceneToCanvasFn,
  sceneH: number,
  stormIntensity: number,
  walkerScale = 0.044,
  sceneAlpha = 1
): void {
  if (!walker.active || sceneAlpha <= 0.005) return;
  const t = walker.direction === 1 ? walker.progress : 1 - walker.progress;
  const p = evalArcPoint(bridge.left, bridge.peak, bridge.right, t);
  const pos = sceneToCanvas(p.x, p.y);

  // Subtle fade near both path ends so the walker emerges gently from the trees/cottages
  const edgeFade = Math.min(1, walker.progress / 0.12, (1 - walker.progress) / 0.12);
  const alpha = edgeFade * 0.88 * (1 - stormIntensity * 0.65) * sceneAlpha;
  if (alpha <= 0.02) return;

  const h = sceneH * walkerScale;
  const bob = Math.abs(Math.sin(walker.stepPhase)) * h * 0.05;
  const stride = Math.sin(walker.stepPhase) * h * 0.13;
  const lean = walker.direction * 0.06;

  ctx.save();
  ctx.translate(pos.x, pos.y - bob);
  ctx.rotate(lean);
  ctx.globalAlpha = alpha;

  // Soft warm rim highlight when near either end pair of bridge lamps
  const nearLamp =
    Math.exp(-Math.pow((t - 0.06) / 0.12, 2)) +
    Math.exp(-Math.pow((t - 0.94) / 0.12, 2));

  // Tiny soft shadow right under feet
  ctx.fillStyle = 'rgba(20, 26, 40, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, bob, h * 0.18, h * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = '#202636';
  ctx.lineWidth = Math.max(1.2, h * 0.085);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-stride * 0.5, -h * 0.28);
  ctx.lineTo(-stride, 0);
  ctx.moveTo(stride * 0.5, -h * 0.28);
  ctx.lineTo(stride, 0);
  ctx.stroke();

  // Long winter coat silhouette
  ctx.fillStyle = '#232a3c';
  ctx.beginPath();
  ctx.moveTo(-h * 0.16, -h * 0.72);
  ctx.lineTo(h * 0.16, -h * 0.72);
  ctx.lineTo(h * 0.23, -h * 0.22);
  ctx.lineTo(-h * 0.23, -h * 0.22);
  ctx.closePath();
  ctx.fill();

  // Cozy head & beanie silhouette
  ctx.beginPath();
  ctx.arc(0, -h * 0.84, h * 0.135, 0, Math.PI * 2);
  ctx.fill();

  // Tiny fluttering scarf hint
  ctx.strokeStyle = nearLamp > 0.3 ? '#8c5d4c' : '#3a4256';
  ctx.lineWidth = Math.max(1, h * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.72);
  ctx.quadraticCurveTo(
    -walker.direction * h * 0.22,
    -h * 0.68,
    -walker.direction * h * 0.3,
    -h * 0.6 + Math.sin(walker.stepPhase * 0.6) * h * 0.04
  );
  ctx.stroke();

  // Faint golden lamp rim kiss
  if (nearLamp > 0.1) {
    ctx.strokeStyle = `rgba(255, 214, 146, ${(nearLamp * 0.38).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.8, h * 0.04);
    ctx.beginPath();
    ctx.arc(0, -h * 0.84, h * 0.145, -Math.PI * 0.9, Math.PI * 0.2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw 2–3 small distant silhouetted birds gliding peacefully across the upper twilight sky.
 */
export function drawSkyBirds(
  ctx: CanvasRenderingContext2D,
  flock: BirdFlock,
  sceneToCanvas: SceneToCanvasFn,
  sceneW: number,
  totalTime: number,
  stormIntensity: number
): void {
  if (!flock.active) return;
  const scaleRef = sceneW / 1344;
  const alpha = 0.72 * (1 - stormIntensity * 0.85);
  if (alpha <= 0.02) return;

  ctx.save();
  ctx.strokeStyle = `rgba(22, 30, 48, ${alpha.toFixed(3)})`;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const bird of flock.members) {
    const bob = Math.sin(totalTime * 1.4 + bird.flapPhase) * 0.004;
    const pos = sceneToCanvas(flock.x + bird.offsetX, flock.y + bird.offsetY + bob);
    const wingSpan = Math.max(4, 7.2 * bird.scale * scaleRef);
    const flap = Math.sin(totalTime * bird.flapSpeed + bird.flapPhase);
    const wingY = -flap * wingSpan * 0.56;

    ctx.lineWidth = Math.max(1.1, 1.6 * bird.scale * scaleRef);
    ctx.beginPath();
    ctx.moveTo(pos.x - wingSpan, pos.y + wingY);
    ctx.quadraticCurveTo(pos.x - wingSpan * 0.42, pos.y - wingSpan * 0.24, pos.x, pos.y + 0.5);
    ctx.quadraticCurveTo(pos.x + wingSpan * 0.42, pos.y - wingSpan * 0.24, pos.x + wingSpan, pos.y + wingY);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw interactive Placement Tuning overlay (labeled draggable markers for lamps,
 * windows, chimneys, bridge arch curve, and Christmas light string endpoints).
 */
export function drawTuningOverlay(
  ctx: CanvasRenderingContext2D,
  handles: TuneHandle[],
  tuning: BackgroundTuningConfig,
  selectedHandleKey: string | null,
  sceneToCanvas: SceneToCanvasFn,
  showBridge = true
): void {
  ctx.save();

  // Dashed bridge path arc preview (only on scenes with a bridge)
  if (showBridge) {
    ctx.strokeStyle = 'rgba(134, 212, 255, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const pt = evalArcPoint(tuning.bridge.left, tuning.bridge.peak, tuning.bridge.right, i / 24);
      const pos = sceneToCanvas(pt.x, pt.y);
      if (i === 0) ctx.moveTo(pos.x, pos.y);
      else ctx.lineTo(pos.x, pos.y);
    }
    ctx.stroke();
  }

  // Dashed holiday string endpoint guides
  ctx.strokeStyle = 'rgba(255, 166, 152, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 4]);
  for (const s of tuning.strings) {
    const p0 = sceneToCanvas(s.start.x, s.start.y);
    const p2 = sceneToCanvas(s.end.x, s.end.y);
    const ctrl = sceneToCanvas(
      (s.start.x + s.end.x) * 0.5,
      (s.start.y + s.end.y) * 0.5 + s.sag * 2
    );
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Draw draggable handles
  for (const h of handles) {
    const key = `${h.kind}:${h.id}:${h.subKind || ''}`;
    const isSelected = key === selectedHandleKey;
    const pos = sceneToCanvas(h.x, h.y);

    let fill = '#ffd178'; // lamp
    if (h.kind === 'light' && h.subKind === 'window') fill = '#ff9c6e';
    if (h.kind === 'light' && h.subKind === 'shimmer') fill = '#7ec8ff';
    if (h.kind === 'chimney') fill = '#cfd8e8';
    if (h.kind === 'bridge') fill = '#78d4ff';
    if (h.kind === 'string-start' || h.kind === 'string-end') fill = '#f49ca8';

    const r = isSelected ? 7.5 : 5.5;

    // Halo ring
    ctx.fillStyle = isSelected ? 'rgba(255, 255, 255, 0.35)' : 'rgba(10, 16, 28, 0.55)';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r + 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Dot
    ctx.fillStyle = fill;
    ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(12, 18, 30, 0.9)';
    ctx.lineWidth = isSelected ? 2 : 1.2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Compact label only when selected or for non-window primary features
    if (isSelected || h.kind === 'chimney' || h.kind === 'bridge') {
      const text = isSelected
        ? `${h.label} (${h.x.toFixed(3)}, ${h.y.toFixed(3)})`
        : h.label;
      ctx.font = '500 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
      const tw = ctx.measureText(text).width;
      const lx = pos.x + 10;
      const ly = pos.y - 8;
      ctx.fillStyle = 'rgba(10, 16, 28, 0.82)';
      ctx.beginPath();
      ctx.roundRect(lx - 4, ly - 10, tw + 8, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#f8f4ec';
      ctx.fillText(text, lx, ly + 2);
    }
  }

  ctx.restore();
}
