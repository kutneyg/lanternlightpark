import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Copy,
  Crosshair,
  MountainSnow,
  Music,
  RotateCcw,
  Snowflake,
  Sparkles,
  Trash2,
  VolumeX,
  X,
} from 'lucide-react';
import { WinterDioramaEngine } from './diorama/engine';
import { useBackgroundMusic } from './diorama/music';
import { HudSnapshot, TuneTool } from './diorama/types';

const INITIAL_HUD: HudSnapshot = {
  statusText: 'Waking up the park...',
  creationCount: 0,
  isBuilding: false,
  buildProgress: 0,
  isBlizzard: false,
  soundEnabled: false,
  parkFull: false,
  isLoaded: false,
  holidayLightMode: 'auto',
  holidayLightsVisible: true,
  tuningMode: false,
  selectedTuneInfo: null,
  sceneId: 'park',
  sceneLabel: 'Lanternlight Park',
};

const TUNE_TOOLS: Array<{ id: TuneTool; label: string }> = [
  { id: 'move', label: 'Move' },
  { id: 'add-lamp', label: '+ Lamp' },
  { id: 'add-window', label: '+ Window' },
  { id: 'add-chimney', label: '+ Chimney' },
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<WinterDioramaEngine | null>(null);
  const musicControlRef = useRef<HTMLDivElement | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [hintVisible, setHintVisible] = useState(true);
  const [sliderPinned, setSliderPinned] = useState(false);
  const [sliderHovered, setSliderHovered] = useState(false);
  const [activeTool, setActiveTool] = useState<TuneTool>('move');
  const [copiedJson, setCopiedJson] = useState(false);

  const music = useBackgroundMusic();
  const showSlider = sliderPinned || sliderHovered;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new WinterDioramaEngine(
      canvas,
      (snapshot) => setHud(snapshot),
      () => setHintVisible(false)
    );
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!sliderPinned) return;
    const handleOutside = (e: PointerEvent) => {
      if (musicControlRef.current && !musicControlRef.current.contains(e.target as Node)) {
        setSliderPinned(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [sliderPinned]);

  const handleSnowstormReset = () => {
    engineRef.current?.triggerSnowstormReset();
  };

  const handleToggleSound = () => {
    engineRef.current?.toggleSound();
  };

  const handleCycleHolidayLights = () => {
    engineRef.current?.cycleHolidayLightMode();
  };

  const handleCycleScene = () => {
    engineRef.current?.cycleScene();
  };

  const handleToggleTuning = () => {
    const next = engineRef.current?.toggleTuningMode();
    if (!next) setActiveTool('move');
  };

  const handleSelectTool = (tool: TuneTool) => {
    setActiveTool(tool);
    engineRef.current?.setTuneTool(tool);
  };

  const handleCopyJson = async () => {
    const json = engineRef.current?.getTuningJson();
    if (!json) return;
    try {
      await navigator.clipboard.writeText(json);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleMusicButtonClick = () => {
    music.toggleMute();
    setSliderPinned(true);
  };

  const volumePercent = Math.round(music.isMuted ? 0 : music.volume * 100);
  const countLabel =
    hud.creationCount === 1 ? '1 creation' : `${hud.creationCount} creations`;

  const holidayTitle =
    hud.holidayLightMode === 'auto'
      ? 'Holiday lights: Auto'
      : hud.holidayLightMode === 'on'
      ? 'Holiday lights: On'
      : 'Holiday lights: Off';

  return (
    <main className="fixed inset-0 h-dvh w-full overflow-hidden bg-[#141c2c]">
      {/* Full-bleed interactive winter diorama canvas */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-none"
        aria-label="Interactive snowy park winter diorama"
      />

      {/* Quiet loading wash until sprites & background are ready */}
      {!hud.isLoaded && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#141c2c] transition-opacity duration-500"
          role="status"
          aria-live="polite"
        >
          <p className="font-display text-lg tracking-wide text-[#f8f4ec]/80">
            Setting up Lanternlight Park...
          </p>
        </div>
      )}

      {/* Top-left cozy corner HUD pill */}
      {hud.isLoaded && (
        <div className="hud-enter pointer-events-none absolute left-[max(1rem,env(safe-area-inset-left))] top-[max(1rem,env(safe-area-inset-top))] z-10 max-w-[calc(100vw-15rem)] sm:left-[max(1.25rem,env(safe-area-inset-left))] sm:top-[max(1.25rem,env(safe-area-inset-top))]">
          <div className="inline-flex flex-col gap-1.5 rounded-2xl border border-[#fff0d2]/15 bg-[#101828]/65 px-4 py-2.5 shadow-[0_8px_28px_rgba(4,8,18,0.36)] backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] leading-tight text-[#f8f4ec]">
              <span className="font-medium tracking-[0.01em] whitespace-nowrap">
                {hud.statusText}
              </span>
              <span aria-hidden="true" className="text-[#f8f4ec]/35">
                ·
              </span>
              <span className="tabular-nums text-[#f5d89e] whitespace-nowrap">
                {countLabel}
              </span>
            </div>

            {hud.isBuilding && !hud.isBlizzard && (
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#f8f4ec]/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#f3c574] to-[#fff0c8] transition-[width] duration-150 ease-linear"
                  style={{ width: `${Math.max(4, Math.round(hud.buildProgress * 100))}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top-right minimal corner controls */}
      {hud.isLoaded && (
        <div className="hud-enter absolute right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-center gap-2 sm:right-[max(1.25rem,env(safe-area-inset-right))] sm:top-[max(1.25rem,env(safe-area-inset-top))]">
          <button
            type="button"
            onClick={handleCycleScene}
            aria-label={`Switch scene (current: ${hud.sceneLabel})`}
            title={`Scene: ${hud.sceneLabel} (click to switch)`}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#fff0d2]/15 bg-[#101828]/65 text-[#f8f4ec]/90 shadow-[0_8px_28px_rgba(4,8,18,0.34)] backdrop-blur-md transition duration-150 hover:border-[#f5d89e]/35 hover:bg-[#1a243a]/80 hover:text-[#fff5dc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d89e]/70 active:scale-95"
          >
            <MountainSnow className="h-4 w-4 text-[#cfe4ff]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleCycleHolidayLights}
            aria-label={holidayTitle}
            title={`${holidayTitle} (click to cycle Auto / On / Off)`}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_8px_28px_rgba(4,8,18,0.34)] backdrop-blur-md transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d89e]/70 active:scale-95 ${
              hud.holidayLightMode === 'off'
                ? 'border-[#fff0d2]/12 bg-[#101828]/65 text-[#f8f4ec]/50 hover:border-[#f5d89e]/30 hover:text-[#f8f4ec]/85'
                : hud.holidayLightMode === 'on'
                ? 'border-[#f5d89e]/45 bg-[#202a3f]/80 text-[#ffe29e] hover:border-[#f5d89e]/65'
                : 'border-[#fff0d2]/18 bg-[#101828]/65 text-[#f5d89e] hover:border-[#f5d89e]/40 hover:bg-[#1a243a]/80'
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleToggleTuning}
            aria-label="Toggle Light Coordinates"
            title="Toggle Light Coordinates"
            className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_8px_28px_rgba(4,8,18,0.34)] backdrop-blur-md transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d89e]/70 active:scale-95 ${
              hud.tuningMode
                ? 'border-[#7ec8ff]/60 bg-[#182942]/85 text-[#9fd8ff]'
                : 'border-[#fff0d2]/15 bg-[#101828]/65 text-[#f8f4ec]/80 hover:border-[#f5d89e]/35 hover:bg-[#1a243a]/80 hover:text-[#fff5dc]'
            }`}
          >
            <Crosshair className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={hud.soundEnabled ? 'Mute chimes' : 'Enable chimes'}
            title={hud.soundEnabled ? 'Mute chimes' : 'Enable gentle chimes'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#fff0d2]/15 bg-[#101828]/65 text-[#f8f4ec]/90 shadow-[0_8px_28px_rgba(4,8,18,0.34)] backdrop-blur-md transition duration-150 hover:border-[#f5d89e]/35 hover:bg-[#1a243a]/80 hover:text-[#fff5dc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d89e]/70 active:scale-95"
          >
            {hud.soundEnabled ? (
              <Bell className="h-4 w-4 text-[#f5d89e]" aria-hidden="true" />
            ) : (
              <BellOff className="h-4 w-4 text-[#f8f4ec]/65" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleSnowstormReset}
            disabled={hud.isBlizzard}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#fff0d2]/18 bg-[#101828]/65 px-4 text-[13px] font-medium tracking-[0.01em] text-[#f8f4ec] shadow-[0_8px_28px_rgba(4,8,18,0.34)] backdrop-blur-md transition duration-150 whitespace-nowrap shrink-0 hover:border-[#f5d89e]/40 hover:bg-[#1a243a]/80 hover:text-[#fff5dc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d89e]/70 active:scale-95 disabled:cursor-wait disabled:opacity-65"
          >
            <Snowflake
              className={`h-3.5 w-3.5 text-[#cfe4ff] ${hud.isBlizzard ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Snowstorm Reset</span>
            <span className="sm:hidden">Reset</span>
          </button>
        </div>
      )}

      {/* Placement Tuning Helper Panel (only visible when Toggle Light Coordinates is active) */}
      {hud.isLoaded && hud.tuningMode && (
        <div className="hud-enter absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-20 max-w-[min(430px,calc(100vw-10.5rem))] rounded-2xl border border-[#fff0d2]/18 bg-[#0f1726]/82 p-3.5 text-[#f8f4ec] shadow-[0_12px_36px_rgba(4,8,18,0.5)] backdrop-blur-md sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:left-[max(1.25rem,env(safe-area-inset-left))]">
          <div className="mb-2.5 flex items-center justify-between gap-4">
            <span className="truncate text-xs font-semibold tracking-[0.01em] text-[#f8f4ec]">
              Light Coordinates · <span className="font-normal text-[#f5d89e]/90">{hud.sceneLabel}</span>
            </span>
            <button
              type="button"
              onClick={handleToggleTuning}
              aria-label="Close light coordinate tuner"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#f8f4ec]/65 transition hover:bg-[#f8f4ec]/10 hover:text-[#f8f4ec]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Tool selector */}
          <div className="mb-2.5 flex flex-wrap items-center gap-1 rounded-lg bg-[#f8f4ec]/6 p-1">
            {TUNE_TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTool(t.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap ${
                  activeTool === t.id
                    ? 'bg-[#f5d89e] text-[#141c2c]'
                    : 'text-[#f8f4ec]/75 hover:bg-[#f8f4ec]/10 hover:text-[#f8f4ec]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Live selected marker readout */}
          <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] text-[#f8f4ec]/75">
            <span className="truncate tabular-nums">
              {hud.selectedTuneInfo || 'Drag any dot to align, or pick a tool to add'}
            </span>
            <button
              type="button"
              onClick={() => engineRef.current?.deleteSelectedHandle()}
              title="Remove selected lamp/window/chimney"
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-[#f8a09b]/85 transition hover:bg-[#f8a09b]/15 hover:text-[#ffc2be]"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Remove</span>
            </button>
          </div>

          {/* Preview distant events + export/reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f8f4ec]/10 pt-2.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => engineRef.current?.previewBridgeWalker()}
                className="rounded-md border border-[#f8f4ec]/14 px-2 py-1 text-[11px] text-[#f8f4ec]/85 transition hover:border-[#f5d89e]/40 hover:text-[#fff5dc] whitespace-nowrap"
              >
                Preview Walker
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.previewBirds()}
                className="rounded-md border border-[#f8f4ec]/14 px-2 py-1 text-[11px] text-[#f8f4ec]/85 transition hover:border-[#f5d89e]/40 hover:text-[#fff5dc] whitespace-nowrap"
              >
                Preview Birds
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1 rounded-md border border-[#f8f4ec]/14 px-2 py-1 text-[11px] text-[#f8f4ec]/85 transition hover:border-[#f5d89e]/40 hover:text-[#fff5dc] whitespace-nowrap"
              >
                {copiedJson ? (
                  <Check className="h-3 w-3 text-[#9be0b5]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.resetTuning()}
                title="Reset all coordinates to defaults"
                className="inline-flex items-center gap-1 rounded-md border border-[#f8f4ec]/14 px-2 py-1 text-[11px] text-[#f8f4ec]/75 transition hover:border-[#f5d89e]/40 hover:text-[#fff5dc] whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-right Music On / Off toggle + expandable volume slider */}
      <div
        ref={musicControlRef}
        data-music-control="true"
        onMouseEnter={() => setSliderHovered(true)}
        onMouseLeave={() => setSliderHovered(false)}
        className="hud-enter absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-20 flex items-center sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:right-[max(1.25rem,env(safe-area-inset-right))]"
      >
        <div className="flex h-10 items-center rounded-full border border-[#fff0d2]/18 bg-[#101828]/72 shadow-[0_8px_28px_rgba(4,8,18,0.4)] backdrop-blur-md transition-colors duration-150 hover:border-[#f5d89e]/40">
          <div
            className={`flex items-center gap-2.5 overflow-hidden transition-[max-width,opacity,padding] duration-200 ease-out ${
              showSlider
                ? 'max-w-[152px] pl-3.5 pr-1 opacity-100'
                : 'max-w-0 pl-0 pr-0 opacity-0 pointer-events-none'
            }`}
            aria-hidden={!showSlider}
          >
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={music.isMuted ? 0 : music.volume}
              onChange={(e) => music.setVolume(Number(e.target.value))}
              aria-label="Background music volume"
              tabIndex={showSlider ? 0 : -1}
              className="music-slider w-[86px]"
              style={{
                background: `linear-gradient(to right, #f5d89e ${volumePercent}%, rgba(248, 244, 236, 0.22) ${volumePercent}%)`,
              }}
            />
            <span className="w-7 text-right text-[11px] tabular-nums text-[#f8f4ec]/80">
              {volumePercent}%
            </span>
          </div>

          <button
            type="button"
            onClick={handleMusicButtonClick}
            aria-pressed={!music.isMuted}
            aria-label={music.isMuted ? 'Turn music on' : 'Turn music off'}
            title={music.isMuted ? 'Turn music on' : 'Turn music off'}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium tracking-[0.01em] text-[#f8f4ec]/95 transition duration-150 whitespace-nowrap hover:text-[#fff5dc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d89e]/70 active:scale-95"
          >
            {music.isMuted ? (
              <>
                <VolumeX className="h-4 w-4 text-[#f8f4ec]/65" aria-hidden="true" />
                <span>Music Off</span>
              </>
            ) : (
              <>
                <Music className="h-4 w-4 text-[#f5d89e]" aria-hidden="true" />
                <span>Music On</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Whisper-quiet bottom interaction hint (fades away after first click or while tuning) */}
      {hud.isLoaded && !hud.tuningMode && (
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between bg-gradient-to-t from-[#0d1424]/45 via-[#0d1424]/10 to-transparent px-[max(1.25rem,env(safe-area-inset-left))] pb-[max(1rem,env(safe-area-inset-bottom))] pt-10 transition-opacity duration-700 ${
            hintVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <p className="max-w-[calc(100vw-11rem)] text-xs tracking-[0.015em] text-[#f8f4ec]/80">
            Click the snow to guide · Click a sculpture for a sparkle
          </p>
        </div>
      )}
    </main>
  );
}
