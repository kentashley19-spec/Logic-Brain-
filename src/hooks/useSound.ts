import { useEffect, useRef } from 'react';

const AUDIO_URLS = {
  BGM: 'https://cdn.pixabay.com/audio/2022/01/18/audio_d0a13f69d2.mp3',
  CORRECT: 'https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3',
  WRONG: 'https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3',
  CLICK: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',
  LEVEL_UP: 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3'
};

export function useSound(bgmEnabled: boolean, sfxEnabled: boolean) {
  const bgmRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!bgmRef.current) {
      bgmRef.current = new Audio(AUDIO_URLS.BGM);
      bgmRef.current.loop = true;
      bgmRef.current.volume = 0.2;
    }

    if (bgmEnabled) {
      const playPromise = bgmRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Auto-play might be blocked until user interaction
          console.log("BGM auto-play blocked");
        });
      }
    } else {
      bgmRef.current.pause();
    }

    return () => {
      bgmRef.current?.pause();
    };
  }, [bgmEnabled]);

  const playSFX = (type: keyof typeof AUDIO_URLS) => {
    if (!sfxEnabled || type === 'BGM') return;
    const audio = new Audio(AUDIO_URLS[type]);
    audio.volume = 0.4;
    audio.play().catch(() => {});
  };

  return { playSFX };
}
