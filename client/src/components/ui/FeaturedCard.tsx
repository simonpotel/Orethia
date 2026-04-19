import { Button } from './Button';

interface FeaturedCardProps {
    title: string;
    description?: string;
    imageSrc: string;
    label?: string;
    onEnterQueue?: () => void;
    onLearnMore?: () => void;
    className?: string;
    disabled?: boolean;
}

export function FeaturedCard({
    title,
    description,
    imageSrc,
    label = 'FEATURED EVENT',
    onEnterQueue,
    onLearnMore,
    className = '',
    disabled = false,
}: FeaturedCardProps) {
    return (
        <div className={`relative group rounded-sm border border-[#e5c158]/30 ${disabled ? 'opacity-40 grayscale pointer-events-none cursor-not-allowed' : 'hover:border-[#e5c158] cursor-pointer'} overflow-hidden shadow-[0_0_30px_rgba(229,193,88,0.05)] hover:shadow-[0_0_50px_rgba(229,193,88,0.15)] transition-all duration-700 h-64 sm:h-80 lg:h-auto lg:flex-1 lg:min-h-0 flex flex-col bg-[#050a14] ${className}`}>

            <div className="absolute inset-0 z-0 overflow-hidden">
                <img
                    src={imageSrc}
                    alt={title}
                    className="w-full h-full object-cover transform scale-100 group-hover:scale-105 group-hover:-translate-y-2 transition-transform duration-[3s] ease-out opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#050a14] via-[#050a14]/80 lg:via-[#050a14]/70 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050a14] via-transparent to-[#050a14]/20" />

                <div className="absolute inset-0 opacity-0 group-hover:opacity-30 transition-opacity duration-1000 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIj48ZmlsdGVyIGlkPSJuIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iMSIgbnVtT2N0YXZlcz0iMyIgc3RpdGNoVGlsZXM9InN0aXRjaCIvPjwvZmlsdGVyPjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIiBmaWxsPSJ0cmFuc3BhcmVudCIgZmlsdGVyPSJ1cmwoI24pIi8+PC9zdmc+')] mix-blend-color-dodge" />
            </div>

            <div className="relative z-10 p-6 lg:p-12 lg:pr-24 [@media(min-aspect-ratio:2/1)]:p-8 flex flex-col justify-end h-full">
                <div className="text-[#e5c158] font-extrabold text-[10px] lg:text-xs tracking-[0.4em] mb-2 lg:mb-4 flex items-center gap-3 lg:gap-4 shrink-0">
                    {label}
                </div>
                <h2 className="text-4xl sm:text-5xl md:text-6xl xl:text-7xl font-black text-[#f4eef5] tracking-wider sm:tracking-widest leading-none mb-4 lg:mb-6 group-hover:text-[#e5c158] transition-colors [text-shadow:0_4px_8px_rgba(0,0,0,0.5)]">
                    {title}
                </h2>
                {description && (
                    <p className="text-sm lg:text-base xl:text-lg text-[#f4eef5]/80 max-w-3xl mb-6 lg:mb-10 [@media(min-aspect-ratio:2/1)]:mb-6 leading-relaxed border-l-4 border-[#e89a42]/50 pl-3 lg:pl-4 py-1">
                        {description}
                    </p>
                )}


                <div className="flex flex-wrap gap-4 lg:gap-6 mt-auto">
                    <Button
                        variant="primary"
                        onClick={onEnterQueue}
                        className="px-8 lg:px-14 py-3 lg:py-5 tracking-[0.2em] text-sm lg:text-xl border-[#0d1726] shadow-[inset_0_0_0_2px_#f4ba63,0_8px_16px_rgba(0,0,0,0.4)]"
                    >
                        <span className="relative z-10 flex items-center justify-center gap-2 lg:gap-3">
                            <svg className="w-5 h-5 lg:w-6 lg:h-6 fill-current" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                            ENTER QUEUE
                        </span>
                    </Button>

                    <Button
                        variant="secondary"
                        onClick={onLearnMore}
                        className="px-6 lg:px-8 py-3 lg:py-5 bg-[#1a2b4a] border-[#0d1726] tracking-[0.2em] text-xs lg:text-sm shadow-[inset_0_0_0_2px_#2a4a7a,0_8px_16px_rgba(0,0,0,0.4)]"
                    >
                        LEARN MORE
                    </Button>
                </div>

            </div>
        </div>
    );
}
