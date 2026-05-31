import { useTranslation } from 'react-i18next';

export interface MapSizePreset {
    id: 'small' | 'medium' | 'large';
    label: string;
    radius: number;
}

export const MAP_SIZE_PRESETS: MapSizePreset[] = [
    { id: 'small', label: 'Small', radius: 75 },
    { id: 'medium', label: 'Medium', radius: 100 },
    { id: 'large', label: 'Large', radius: 125 },
];

export const DEFAULT_MAP_SIZE_PRESET = MAP_SIZE_PRESETS[1];

interface MapSizePresetSelectProps {
    value: number;
    onChange: (radius: number) => void;
}

export function MapSizePresetSelect({ value, onChange }: MapSizePresetSelectProps) {
    const { t } = useTranslation();
    const selectedPreset = MAP_SIZE_PRESETS.find((preset) => preset.radius === value) ?? MAP_SIZE_PRESETS[0];

    return (
        <div className="grid w-full grid-cols-3 gap-2">
            {MAP_SIZE_PRESETS.map((preset) => {
                const selected = preset.radius === selectedPreset.radius;

                return (
                    <button
                        key={preset.id}
                        type="button"
                        onClick={() => onChange(preset.radius)}
                        className={`h-12 min-w-0 rounded-sm border px-2 text-center transition-colors sm:h-14 ${
                            selected
                                ? 'border-[#cba85d]/70 bg-[#cba85d]/12 text-[#f3dfad] shadow-[inset_0_0_12px_rgba(203,168,93,0.12)]'
                                : 'border-[#3a352a] bg-[#0a0908] text-[#8c8577] hover:border-[#cba85d]/40 hover:text-[#e0dcd0]'
                        }`}
                    >
                        <span className="block truncate font-cinzel text-[10px] font-bold uppercase tracking-[0.12em] sm:tracking-widest">
                            {t(`map_sizes.${preset.id}`, preset.label)}
                        </span>
                        <span className="mt-0.5 block font-lato text-[10px] sm:mt-1">
                            R{preset.radius}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
