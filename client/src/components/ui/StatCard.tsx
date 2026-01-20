import { ui } from './theme';

interface StatCardProps {
    label: string;
    value: string | number;
    color?: 'white' | 'emerald' | 'cyan' | 'red' | 'amber';
    size?: 'normal' | 'large';
}

export function StatCard({ label, value, color = 'white', size = 'large' }: StatCardProps) {
    const colors = {
        white: ui.textWhite,
        emerald: ui.textEmerald,
        cyan: ui.textCyan,
        red: ui.textRed,
        amber: ui.textAmber
    };

    const sizes = {
        normal: 'text-xl',
        large: 'text-2xl'
    };

    return (
        <div className={`${ui.card} p-3`}>
            <div className={`${ui.label} mb-1`}>{label}</div>
            <div className={`font-bold ${sizes[size]} ${colors[color]}`}>{value}</div>
        </div>
    );
}
