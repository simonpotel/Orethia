
import { game } from '@/store/gameStore';

export class SoundManager {
    private static audioContext: AudioContext | null = null;
    private static sounds: Map<string, AudioBuffer> = new Map();

    public static async preloadSound(name: string, path: string) {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        }

        try {
            const response = await fetch(path);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            this.sounds.set(name, audioBuffer);
        } catch (error) {
            console.error(`Failed to load sound ${name}:`, error);
        }
    }

    public static async init() {
        // Preload UX sounds
        await this.preloadSound('click', '/audio/sfx/click.mp3');
        await this.preloadSound('hover', '/audio/sfx/hover.mp3');
        
        // Preload Combat & Effect sounds
        await this.preloadSound('hit', '/audio/sfx/hit.mp3');
        await this.preloadSound('arrow', '/audio/sfx/arrow.mp3');
        await this.preloadSound('spell', '/audio/sfx/spell.mp3');
    }

    public static playSound(name: string, volume: number = 1.0) {
        if (!this.audioContext) return;

        // Resume context if suspended (browser behavior)
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        const buffer = this.sounds.get(name);
        if (!buffer) return;

        const source = this.audioContext.createBufferSource();
        source.buffer = buffer;

        const gainNode = this.audioContext.createGain();
        const globalSfxVolume = game.state.options.sfxVolume / 100;

        gainNode.gain.value = volume * globalSfxVolume;

        source.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        source.start(0);
    }
}
