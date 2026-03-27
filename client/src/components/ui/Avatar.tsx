type AvatarStatus = 'online' | 'in-match' | 'offline';
type AvatarShape = 'circle' | 'square';

interface AvatarProps {
    src: string;
    alt?: string;
    status?: AvatarStatus;
    shape?: AvatarShape;
    borderVariant?: 'gold' | 'none';
    hoverScale?: boolean;
    className?: string;
}

const statusDotClasses: Record<AvatarStatus, string> = {
    online: 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]',
    'in-match': 'bg-yellow-500',
    offline: 'bg-gray-600',
};

export function Avatar({
    src,
    alt = '',
    status,
    shape = 'circle',
    borderVariant = 'none',
    hoverScale = false,
    className = '',
}: AvatarProps) {
    const rounded = shape === 'circle' ? 'rounded-full' : 'rounded-sm';
    const bg = shape === 'circle' ? 'bg-[#2a2620]' : 'bg-[#3a352a]';
    const border =
        borderVariant === 'gold'
            ? 'border-2 border-[#cba85d] shadow-[0_0_15px_rgba(203,168,93,0.3)]'
            : 'border border-[#141311]';

    return (
        <div className={`relative shrink-0 ${className}`}>
            <div className={`w-full h-full ${rounded} overflow-hidden ${bg} ${border}`}>
                <img
                    src={src}
                    alt={alt}
                    className={`w-full h-full object-cover${hoverScale ? ' group-hover:scale-110 transition-transform duration-500' : ''}`}
                />
            </div>
            {status && (
                <div
                    className={`absolute -bottom-1 -right-1 w-3 h-3 lg:w-3.5 lg:h-3.5 rounded-full border-2 border-[#1a1814] ${statusDotClasses[status]}`}
                />
            )}
        </div>
    );
}
