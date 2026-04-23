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
    online: 'bg-[#4ade80] shadow-[0_0_10px_rgba(74,222,128,0.5)]',
    'in-match': 'bg-[#F5D76E] shadow-[0_0_10px_rgba(245,215,110,0.5)]',
    offline: 'bg-[#5a6c70]',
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
    const bg = 'bg-[#0d1417]';

    const border =
        borderVariant === 'gold'
            ? 'border-[2px] border-[#F5D76E] shadow-[0_0_15px_rgba(245,215,110,0.35)]'
            : 'border border-[#1a2325]';


    return (
        <div className={`relative shrink-0 ${rounded} ${className}`}>
            <div className={`w-full h-full ${rounded} overflow-hidden ${bg} ${border}`}>
                <img
                    src={src}
                    alt={alt}
                    className={`w-full h-full object-cover${hoverScale ? ' group-hover:scale-110 transition-transform duration-500' : ''}`}
                />
            </div>
            {status && (
                <div
                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 lg:w-3.5 lg:h-3.5 rounded-full border-2 border-[#080c0e] ${statusDotClasses[status]}`}

                />
            )}
        </div>
    );
}

