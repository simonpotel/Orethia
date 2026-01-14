type ButtonVariant = 'primary' | 'danger' | 'variant' | 'alternative';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
    onClick: () => void;
    disabled?: boolean;
    children: React.ReactNode;
    className?: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
}

const BUTTON_IMAGES: Record<ButtonVariant, string> = {
    primary: '/ui/ButtonLiane.png',
    danger: '/ui/ButtonRed.png',
    variant: '/ui/ButtonVariant.png',
    alternative: '/ui/ButtonAlternative.png',
};

const SIZE_CONFIG: Record<ButtonSize, { minWidth: number; height: number; fontSize: string; padding: string }> = {
    sm: { minWidth: 100, height: 45, fontSize: '0.875rem', padding: '0 24px' },
    md: { minWidth: 140, height: 60, fontSize: '1rem', padding: '0 32px' },
    lg: { minWidth: 180, height: 75, fontSize: '1.125rem', padding: '0 40px' },
};

export function Button({ onClick, disabled, children, className = '', variant = 'primary', size = 'md' }: ButtonProps) {
    const imageSrc = BUTTON_IMAGES[variant];
    const sizeConfig = SIZE_CONFIG[size];

    const extraPadding = variant === 'primary' ? 16 : 0;

    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`
                relative inline-flex items-center justify-center
                transition-all duration-200
                hover:scale-101 hover:brightness-110
                active:scale-95
                disabled:opacity-50 disabled:hover:scale-100 disabled:hover:brightness-100
                ${className}
            `}
            style={{
                background: 'transparent',
                border: 'none',
                minWidth: sizeConfig.minWidth + extraPadding,
                height: sizeConfig.height,
            }}
        >
            <img
                src={imageSrc}
                alt=""
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{ objectFit: 'fill' }}
                draggable={false}
            />
            <span
                className="relative z-10 text-white font-bold whitespace-nowrap select-none"
                style={{
                    textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 8px rgba(0,0,0,0.5)',
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    fontSize: sizeConfig.fontSize,
                    padding: sizeConfig.padding,
                }}
            >
                {children}
            </span>
        </button>
    );
}
