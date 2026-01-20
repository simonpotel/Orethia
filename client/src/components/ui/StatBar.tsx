import { ui, progressColors } from './theme';

interface StatBarProps {
    label: string;
    current: number;
    max: number;
    color?: 'red' | 'blue' | 'yellow' | 'green';
}

export function StatBar({ label, current, max, color = 'red' }: StatBarProps) {
    const percentage = Math.min(100, Math.max(0, (current / max) * 100));

    const colorTheme = progressColors[color];

    return (
        <div className="flex items-center gap-3 w-full mb-3">
            <div className="flex-1">
                <div className={`flex justify-between ${ui.label} mb-1`}>
                    <span>{label}</span>
                    <span>{current}/{max}</span>
                </div>
                <div className={`${ui.progressBase} ${colorTheme.bg}`}>
                    <div
                        className={`${ui.progressFill} ${colorTheme.fill}`}
                        style={{ width: `${percentage}%` }}
                    ></div>
                </div>
            </div>
        </div>
    );
}
