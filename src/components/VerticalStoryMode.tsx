import { useEffect, useRef, useState } from 'react';
import { Play, Pause, X, RotateCcw } from 'lucide-react';
import { createCharacterScene } from '../scene/characterScene';
import type { CharacterController } from '../scene/types';

interface VerticalStoryModeProps {
  onClose: () => void;
}

export function VerticalStoryMode({ onClose }: VerticalStoryModeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<CharacterController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(125);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const controller = createCharacterScene({
      container: el,
      initialTheme: 'light',
      initialCharacter: 'all',
    });
    controllerRef.current = controller;

    controller.setActiveCharacter('all');
    controller.setTimeOfDay('sore');

    const audio = new Audio('/assets/aistudio/ElevenLabs_2026-12-26T17_42_13__s50_sim75_v4_ea76822b.mp3');
    audioRef.current = audio;

    audio.onloadedmetadata = () => {
      if (audio.duration) setDuration(audio.duration);
    };

    audio.ontimeupdate = () => {
      setCurrentTime(audio.currentTime);
      const t = audio.currentTime;
      if (t < 16) {
        controller.setTimeOfDay('sore');
        controller.focusArea('lapangan');
        controller.setPose('idle');
      } else if (t < 36) {
        controller.setTimeOfDay('sore');
        controller.focusArea('desa');
        controller.setExpression('surprised');
        controller.setTalking(true);
      } else if (t < 69) {
        controller.setTimeOfDay('sore');
        controller.focusArea('sawah');
        controller.setExpression('normal');
        controller.setTalking(true);
      } else if (t < 105) {
        controller.setTimeOfDay('malam');
        controller.focusArea('kolam');
        controller.setExpression('happy');
        controller.setTalking(false);
      } else {
        controller.setTimeOfDay('malam');
        controller.focusArea('desa');
        controller.setExpression('happy');
        controller.setPose('wave');
      }
    };

    audio.onended = () => {
      setIsPlaying(false);
    };

    return () => {
      audio.pause();
      audio.src = '';
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const restartStory = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().catch(() => {});
    setIsPlaying(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md">
      {/* 9:16 Vertical Story Frame for Reels & Shorts */}
      <div className="relative flex h-full w-full max-w-[420px] flex-col overflow-hidden bg-black shadow-2xl sm:aspect-[9/16] sm:h-[94vh] sm:rounded-3xl sm:border sm:border-white/20">
        <div ref={mountRef} className="absolute inset-0 h-full w-full" />

        <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent p-4 text-white">
          <div>
            <h2 className="text-sm font-bold tracking-tight">Kisah Ayah &amp; Anak</h2>
            <p className="text-[11px] text-white/80">Bayu &amp; Zezen · Reels / Shorts Mode</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 backdrop-blur-md transition-colors hover:bg-white/30"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5 text-white">
          <div className="flex items-center justify-between text-xs font-medium text-white/90">
            <span>{Math.floor(currentTime / 60)}:{Math.floor(currentTime % 60).toString().padStart(2, '0')}</span>
            <span>{Math.floor(duration / 60)}:{Math.floor(duration % 60).toString().padStart(2, '0')}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full bg-[#d96b43] transition-all duration-200"
              style={{ width: `${(currentTime / duration) * 100}%` }}
            />
          </div>

          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              type="button"
              onClick={restartStory}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 backdrop-blur-md transition-colors hover:bg-white/30"
              title="Ulang dari awal"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-[#d96b43] text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
              title={isPlaying ? 'Jeda' : 'Putar Cerita'}
            >
              {isPlaying ? (
                <Pause className="h-6 w-6" strokeWidth={2.2} />
              ) : (
                <Play className="ml-0.5 h-6 w-6" strokeWidth={2.2} />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
