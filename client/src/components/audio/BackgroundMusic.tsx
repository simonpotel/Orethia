import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useGameState } from '@/hooks/useGameState';

const TRACKS = {
    MENU: '/audio/Firelight_in_the_Canyon.mp3',
    GAME: '/audio/The_Iron_Threshold.mp3'
};

const LOW_VOLUME_FACTOR = 0.15;
const FADE_DURATION = 1500;

export function BackgroundMusic() {
    const location = useLocation();
    const musicVolume = useGameState(s => s.options.musicVolume);
    const menuAudioRef = useRef<HTMLAudioElement | null>(null);
    const gameAudioRef = useRef<HTMLAudioElement | null>(null);
    const fadeIntervalRef = useRef<number | null>(null);

    useEffect(() => {
        menuAudioRef.current = new Audio(TRACKS.MENU);
        menuAudioRef.current.loop = true;
        gameAudioRef.current = new Audio(TRACKS.GAME);
        gameAudioRef.current.loop = true;

        return () => {
            if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
            menuAudioRef.current?.pause();
            gameAudioRef.current?.pause();
            menuAudioRef.current = null;
            gameAudioRef.current = null;
        };
    }, []);

    const getBaseVolume = () => (musicVolume / 100) * LOW_VOLUME_FACTOR;

    useEffect(() => {
        const baseVolume = getBaseVolume();
        if (!fadeIntervalRef.current) {
            if (menuAudioRef.current) menuAudioRef.current.volume = baseVolume;
            if (gameAudioRef.current) gameAudioRef.current.volume = baseVolume;
        }
    }, [musicVolume]);

    useEffect(() => {
        const menu = menuAudioRef.current;
        const game = gameAudioRef.current;
        if (!menu || !game) return;

        const isActualGame = location.pathname.startsWith('/game');
        
        const toPlay = isActualGame ? game : menu;
        const toFadeOut = isActualGame ? menu : game;

        if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);

        const baseVolume = getBaseVolume();
        const startVolume = toFadeOut.volume;
        
        toPlay.volume = baseVolume;
        if (toPlay.paused) {
            toPlay.play().catch(() => {});
        }

        let step = 0;
        const steps = 30;
        fadeIntervalRef.current = window.setInterval(() => {
            step++;
            const progress = step / steps;
            toFadeOut.volume = Math.max(0, startVolume * (1 - progress));
            
            if (step >= steps) {
                if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
                fadeIntervalRef.current = null;
                toFadeOut.pause();
                toFadeOut.volume = baseVolume;
            }
        }, FADE_DURATION / steps);
    }, [location.pathname]);

    useEffect(() => {
        const handleInteraction = () => {
            const isActualGame = location.pathname.startsWith('/game');
            const activeAudio = isActualGame ? gameAudioRef.current : menuAudioRef.current;
            
            if (activeAudio && activeAudio.paused) {
                activeAudio.play().catch(() => { });
            }
        };

        window.addEventListener('click', handleInteraction);
        window.addEventListener('keydown', handleInteraction);

        return () => {
            window.removeEventListener('click', handleInteraction);
            window.removeEventListener('keydown', handleInteraction);
        };
    }, [location.pathname]);

    return null;
}

