interface ProgressBarProps {
    value: number;
    max: number;
    color?: string;
    className?: string;
    showValue?: boolean;
}

export const ProgressBar = ({ 
    value, 
    max, 
    color = 'bg-[#e5c158]', 
    className = '',
    showValue = false 
}: ProgressBarProps) => {
    const percentage = Math.min(100, Math.max(0, (value / max) * 100));

    return (
        <div className={`relative w-full h-2 bg-[#0d0d0f] rounded-full overflow-hidden border border-[#1e1e24] ${className}`}>
            <div 
                className={`h-full ${color} transition-all duration-300`}
                style={{ width: `${percentage}%` }}
            />
            {showValue && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-[8px] font-black text-white mix-blend-difference">
                        {Math.round(value)} / {max}
                    </span>
                </div>
            )}
        </div>
    );
};
