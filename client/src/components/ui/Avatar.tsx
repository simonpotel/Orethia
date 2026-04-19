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
    'in-match': 'bg-[#eab308]',
    offline: 'bg-[#2a4a7a]',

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
    const rounded = shape === 'circle' ? 'rounded-full' : 'rounded-[6px]';
    const bg = 'bg-[#0a1220]';

    const border =
        borderVariant === 'gold'
            ? 'border-[3px] border-[#e89a42] shadow-[0_0_15px_rgba(232,154,66,0.3)]'
            : 'border-2 border-[#0d1726]';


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
                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 lg:w-3.5 lg:h-3.5 rounded-full border-2 border-[#0d1726] ${statusDotClasses[status]}`}

                />
            )}
        </div>
    );
}

