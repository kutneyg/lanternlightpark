import { useCallback, useEffect, useRef, useState } from 'react';

const BASE_URL = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
const MUSIC_SRC = `${BASE_URL}assets/aistudio/Winter_s_Quiet_Hour_5060c8a8.mp3`;
const VOLUME_STORAGE_KEY = 'lanternlight-park-music-volume';
const MUTED_STORAGE_KEY = 'lanternlight-park-music-muted';
const DEFAULT_VOLUME = 0.35;
const FADE_IN_MS = 2200;
const MANUAL_FADE_IN_MS = 900;
const MANUAL_FADE_OUT_MS = 300;

function readSavedVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw === null) return DEFAULT_VOLUME;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_VOLUME;
}

function saveVolume(vol: number): void {
  try {
    window.localStorage.setItem(VOLUME_STORAGE_KEY, String(vol));
  } catch {
    // Ignore storage errors
  }
}

function readSavedMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTED_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export interface BackgroundMusicControls {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  toggleMute: () => void;
  setVolume: (next: number) => void;
}

export function useBackgroundMusic(): BackgroundMusicControls {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const volumeRef = useRef<number>(DEFAULT_VOLUME);
  const userDismissedRef = useRef<boolean>(false);
  const autoAttemptedRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);
  const isMutedRef = useRef<boolean>(false);
  const playTokenRef = useRef<number>(0);

  const [volume, setVolumeState] = useState<number>(DEFAULT_VOLUME);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const cancelFade = useCallback(() => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  }, []);

  const fadeTo = useCallback(
    (targetVol: number, durationMs: number, onComplete?: () => void) => {
      const audio = audioRef.current;
      if (!audio) return;
      cancelFade();

      const startVol = audio.volume;
      const clampedTarget = Math.max(0, Math.min(1, targetVol));
      if (durationMs <= 0 || Math.abs(clampedTarget - startVol) < 0.002) {
        audio.volume = clampedTarget;
        onComplete?.();
        return;
      }

      const startTime = performance.now();
      const step = (now: number) => {
        const elapsed = Math.max(0, now - startTime);
        const t = Math.max(0, Math.min(1, elapsed / durationMs));
        const eased = 1 - Math.pow(1 - t, 2.2);
        const nextVol = startVol + (clampedTarget - startVol) * eased;
        audio.volume = Math.max(0, Math.min(1, nextVol));
        if (t < 1) {
          fadeRafRef.current = requestAnimationFrame(step);
        } else {
          audio.volume = clampedTarget;
          fadeRafRef.current = null;
          onComplete?.();
        }
      };

      fadeRafRef.current = requestAnimationFrame(step);
    },
    [cancelFade]
  );

  const startPlaybackWithFade = useCallback(
    async (durationMs: number): Promise<boolean> => {
      const audio = audioRef.current;
      if (!audio) return false;
      if (volumeRef.current <= 0.001 || userDismissedRef.current) {
        return false;
      }

      const token = ++playTokenRef.current;

      try {
        audio.muted = false;
        if (audio.paused) {
          audio.volume = 0;
          await audio.play();
        }
        // Bail out immediately if the user turned music off while play() was resolving
        if (token !== playTokenRef.current || userDismissedRef.current) {
          audio.pause();
          audio.muted = true;
          audio.volume = 0;
          return false;
        }
        isPlayingRef.current = true;
        isMutedRef.current = false;
        setIsPlaying(true);
        setIsMuted(false);
        fadeTo(volumeRef.current, durationMs);
        return true;
      } catch {
        // Autoplay blocked by browser policy; wait for user interaction
        return false;
      }
    },
    [fadeTo]
  );

  useEffect(() => {
    const initialVolume = readSavedVolume();
    const initialMuted = readSavedMuted();
    volumeRef.current = initialVolume;
    userDismissedRef.current = initialMuted;
    isMutedRef.current = initialMuted;
    setVolumeState(initialVolume);
    setIsMuted(initialMuted);

    const audio = new Audio(MUSIC_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    audio.muted = initialMuted;
    audioRef.current = audio;

    // Gentle autoplay attempt on mount unless the user previously turned music off
    if (!autoAttemptedRef.current && !initialMuted && initialVolume > 0) {
      autoAttemptedRef.current = true;
      void startPlaybackWithFade(FADE_IN_MS);
    }

    // Unlock and fade in gracefully on the user's very first interaction anywhere in the park
    const handleFirstInteraction = (e: Event) => {
      if (userDismissedRef.current || isPlayingRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-music-control="true"]')) {
        return;
      }
      if (volumeRef.current <= 0.001) return;
      void startPlaybackWithFade(FADE_IN_MS).then((started) => {
        if (started) {
          window.removeEventListener('pointerdown', handleFirstInteraction, true);
          window.removeEventListener('keydown', handleFirstInteraction, true);
        }
      });
    };

    window.addEventListener('pointerdown', handleFirstInteraction, true);
    window.addEventListener('keydown', handleFirstInteraction, true);

    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
      playTokenRef.current++;
      cancelFade();
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [cancelFade, startPlaybackWithFade]);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const currentlyAudible =
      isPlayingRef.current && !isMutedRef.current && !audio.paused && volumeRef.current > 0.001;

    if (currentlyAudible) {
      playTokenRef.current++;
      userDismissedRef.current = true;
      isMutedRef.current = true;
      saveMuted(true);
      setIsMuted(true);
      fadeTo(0, MANUAL_FADE_OUT_MS, () => {
        audio.pause();
        audio.muted = true;
        audio.volume = 0;
        isPlayingRef.current = false;
        setIsPlaying(false);
      });
    } else {
      userDismissedRef.current = false;
      isMutedRef.current = false;
      saveMuted(false);
      if (volumeRef.current <= 0.001) {
        volumeRef.current = DEFAULT_VOLUME;
        setVolumeState(DEFAULT_VOLUME);
        saveVolume(DEFAULT_VOLUME);
      }
      void startPlaybackWithFade(MANUAL_FADE_IN_MS);
    }
  }, [fadeTo, startPlaybackWithFade]);

  const setVolume = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(1, next));
      volumeRef.current = clamped;
      setVolumeState(clamped);
      saveVolume(clamped);

      const audio = audioRef.current;
      if (!audio) return;

      cancelFade();

      if (clamped <= 0.001) {
        playTokenRef.current++;
        userDismissedRef.current = true;
        isMutedRef.current = true;
        isPlayingRef.current = false;
        saveMuted(true);
        audio.volume = 0;
        audio.muted = true;
        audio.pause();
        setIsMuted(true);
        setIsPlaying(false);
        return;
      }

      userDismissedRef.current = false;
      saveMuted(false);
      if (audio.paused) {
        void startPlaybackWithFade(300);
      } else {
        audio.muted = false;
        audio.volume = clamped;
        if (isMutedRef.current) {
          isMutedRef.current = false;
          setIsMuted(false);
        }
      }
    },
    [cancelFade, startPlaybackWithFade]
  );

  return {
    isPlaying,
    isMuted: isMuted || volume <= 0.001 || !isPlaying,
    volume,
    toggleMute,
    setVolume,
  };
}
