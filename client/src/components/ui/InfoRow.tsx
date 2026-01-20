import { ui } from './theme';

interface InfoRowProps {
    label: string;
    value: string | number;
    valueColor?: 'white' | 'emerald' | 'cyan' | 'amber';
}

export function InfoRow({ label, value, valueColor = 'white' }: InfoRowProps) {
    const colors = {
        white: ui.textWhite,
        emerald: ui.textEmerald,
        cyan: ui.textCyan,
        amber: ui.textAmber
    };

    return (
        <div className="flex justify-between text-xs">
            <span className={ui.label}>{label}</span>
            <span className={`font-bold ${colors[valueColor]}`}>{value}</span>
        </div>
    );
}
