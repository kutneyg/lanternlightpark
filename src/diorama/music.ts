import { useCallback, useEffect, useRef, useState } from 'react';

const BASE_URL = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
const MUSIC_SRC = `${BASE_URL}assets/aistudio/Winter_s_Quiet_Hour_5060c8a8.mp3`;
const VOLUME_STORAGE_KEY = 'lanternlight-park-music-volume';
const DEFAULT_VOLUME = 0.35;
const FADE_IN_MS = 2200;
const MANUAL_FADE_IN_MS = 900;
const MANUAL_FADE_OUT_MS = 320;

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
        // Smooth ease-out curve for gentle, cozy fades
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

      if (volumeRef.current <= 0.001) {
        // Respect a saved volume of 0 by treating it as muted
        return false;
      }

      try {
        if (audio.paused) {
          audio.volume = 0;
          await audio.play();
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
    volumeRef.current = initialVolume;
    setVolumeState(initialVolume);

    const audio = new Audio(MUSIC_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    audioRef.current = audio;

    // Gentle attempt on mount (browsers may allow or block depending on policy)
    if (!autoAttemptedRef.current && initialVolume > 0) {
      autoAttemptedRef.current = true;
      void startPlaybackWithFade(FADE_IN_MS);
    }

    // Unlock and fade in gracefully on the user's very first interaction anywhere in the park
    const handleFirstInteraction = (e: Event) => {
      if (userDismissedRef.current || isPlayingRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-music-control="true"]')) {
        // Music control button manages its own toggle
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
      cancelFade();
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [cancelFade, startPlaybackWithFade]);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlayingRef.current && !isMutedRef.current) {
      userDismissedRef.current = true;
      isMutedRef.current = true;
      setIsMuted(true);
      fadeTo(0, MANUAL_FADE_OUT_MS, () => {
        audio.pause();
        isPlayingRef.current = false;
        setIsPlaying(false);
      });
    } else {
      userDismissedRef.current = false;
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
        audio.volume = 0;
        isMutedRef.current = true;
        setIsMuted(true);
        return;
      }

      if (audio.paused) {
        userDismissedRef.current = false;
        void startPlaybackWithFade(300);
      } else {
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
