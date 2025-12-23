interface ButtonProps {
    onClick: () => void;
    disabled?: boolean;
    children: React.ReactNode;
    className?: string;
}

// component button 

export function Button({ onClick, disabled, children, className = '' }: ButtonProps) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`px-4 py-2 bg-gray-600 hover:bg-gray-500 disabled:opacity-50 rounded text-white font-mono ${className}`}
        >
            {children}
        </button>
    );
}
