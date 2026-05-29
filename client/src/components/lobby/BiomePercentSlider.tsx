import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { BiomeInfo } from '@/constants/biomes';

interface BiomePercentSliderProps {
    biomes: BiomeInfo[];
    percentages: number[];
    onChange: (percentages: number[]) => void;
}

const TOTAL_PERCENT = 100;
const TRACK_HEIGHT_PX = 10;

function percentagesToStops(percentages: number[]): number[] {
    let cursor = 0;
    return percentages.slice(0, -1).map((percentage) => {
        cursor += percentage;
        return cursor;
    });
}

function stopsToPercentages(stops: number[], count: number): number[] {
    if (count <= 0) return [];
    if (count === 1) return [TOTAL_PERCENT];

    const sortedStops = [...stops].sort((a, b) => a - b);
    const percentages: number[] = [];
    let previous = 0;

    for (const stop of sortedStops) {
        percentages.push(stop - previous);
        previous = stop;
    }

    percentages.push(TOTAL_PERCENT - previous);
    return percentages;
}

function buildTrackGradient(biomes: BiomeInfo[], percentages: number[]): string {
    let cursor = 0;
    const stops: string[] = [];

    biomes.forEach((biome, index) => {
        const start = cursor;
        cursor += percentages[index] ?? 0;
        stops.push(`${biome.color} ${start}%`, `${biome.color} ${cursor}%`);
    });

    return `linear-gradient(to right, ${stops.join(', ')})`;
}

export function BiomePercentSlider({ biomes, percentages, onChange }: BiomePercentSliderProps) {
    const { t } = useTranslation();
    const stops = useMemo(() => percentagesToStops(percentages), [percentages]);
    const gradient = useMemo(() => buildTrackGradient(biomes, percentages), [biomes, percentages]);

    if (biomes.length <= 1) {
        return (
            <div className="space-y-3">
                <div
                    className="w-full rounded-full border border-[#3a352a]"
                    style={{ height: TRACK_HEIGHT_PX, background: biomes[0]?.color ?? '#cba85d' }}
                />
            </div>
        );
    }

    const handleStopChange = (handleIndex: number, rawValue: number) => {
        const nextStops = [...stops];
        const previousStop = handleIndex === 0 ? 0 : nextStops[handleIndex - 1];
        const nextStop = handleIndex === nextStops.length - 1 ? TOTAL_PERCENT : nextStops[handleIndex + 1];
        nextStops[handleIndex] = Math.max(previousStop, Math.min(nextStop, rawValue));
        onChange(stopsToPercentages(nextStops, biomes.length));
    };

    return (
        <div className="space-y-3">
            <div className="relative h-8">
                <div
                    className="absolute left-0 right-0 top-1/2 -translate-y-1/2 rounded-full border border-[#3a352a] shadow-[inset_0_1px_4px_rgba(0,0,0,0.45)]"
                    style={{ height: TRACK_HEIGHT_PX, background: gradient }}
                />
                {stops.map((stop, index) => (
                    <input
                        key={index}
                        type="range"
                        min={0}
                        max={TOTAL_PERCENT}
                        value={stop}
                        onChange={(event) => handleStopChange(index, Number(event.target.value))}
                        className="pointer-events-none absolute left-0 top-0 h-8 w-full appearance-none bg-transparent accent-[#cba85d] [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-[18px] [&::-moz-range-thumb]:w-[18px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#0a0908] [&::-moz-range-thumb]:bg-[#e0dcd0] [&::-moz-range-thumb]:shadow-[0_0_0_1px_rgba(203,168,93,0.8)] [&::-moz-range-track]:bg-transparent [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-[18px] [&::-webkit-slider-thumb]:w-[18px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#0a0908] [&::-webkit-slider-thumb]:bg-[#e0dcd0] [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgba(203,168,93,0.8)]"
                        style={{ zIndex: index + 1 }}
                    />
                ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {biomes.map((biome, index) => (
                    <div key={biome.id} className="flex items-center justify-between gap-3 border border-[#3a352a]/60 bg-[#0a0908]/60 px-3 py-2 rounded-sm">
                        <div className="flex min-w-0 items-center gap-2">
                            <span className="h-3 w-3 shrink-0 rounded-sm border border-black/40" style={{ backgroundColor: biome.color }} />
                            <span className="truncate font-cinzel text-[10px] uppercase tracking-widest text-[#d7d0c0]">
                                {t(biome.nameKey, biome.name)}
                            </span>
                        </div>
                        <span className="shrink-0 font-lato text-xs text-[#cba85d]">{percentages[index] ?? 0}%</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
