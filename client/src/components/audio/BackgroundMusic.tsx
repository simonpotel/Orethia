import { useEffect, useRef } from 'react';
import { useGameState } from '@/hooks/useGameState';
import { AppStatus } from '@/store/stateTypes';

export function BackgroundMusic() {
    const { options, status, gameStarted } = useGameState();
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        const audio = new Audio('/audio/symphony-of-legends.mp3');
        audio.loop = true;
        audio.volume = options.musicVolume / 100;
        audioRef.current = audio;

        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = options.musicVolume / 100;
        }
    }, [options.musicVolume]);

    useEffect(() => {
        if (!audioRef.current) return;

        const shouldPlay =
            status === AppStatus.DISCONNECTED ||
            status === AppStatus.CONNECTED ||
            status === AppStatus.WAITING_JOINT;

        if (shouldPlay) {
            if (audioRef.current.paused) {
                audioRef.current.play().catch(e => {
                    console.warn("Audio autoplay blocked or failed:", e);
                });
            }
        } else {
            if (!audioRef.current.paused) {
                audioRef.current.pause();
            }
        }
    }, [status, gameStarted]);

    useEffect(() => {
        const handleInteraction = () => {
            if (audioRef.current && audioRef.current.paused) {
                const shouldPlay =
                    status === AppStatus.DISCONNECTED ||
                    status === AppStatus.CONNECTED ||
                    status === AppStatus.WAITING_JOINT;

                if (shouldPlay) {
                    audioRef.current.play().catch(() => { });
                }
            }
        };

        window.addEventListener('click', handleInteraction);
        window.addEventListener('keydown', handleInteraction);

        return () => {
            window.removeEventListener('click', handleInteraction);
            window.removeEventListener('keydown', handleInteraction);
        };
    }, [status]);

    return null;
}
