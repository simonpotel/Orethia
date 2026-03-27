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
        <div className={`relative group rounded-sm border border-[#cba85d]/30 ${disabled ? 'opacity-40 grayscale pointer-events-none cursor-not-allowed' : 'hover:border-[#cba85d] cursor-pointer'} overflow-hidden shadow-[0_0_30px_rgba(203,168,93,0.05)] hover:shadow-[0_0_50px_rgba(203,168,93,0.15)] transition-all duration-700 h-64 sm:h-80 lg:h-auto lg:flex-1 lg:min-h-0 flex flex-col bg-[#0a0908] ${className}`}>
            <div className="absolute inset-0 z-0 overflow-hidden">
                <img
                    src={imageSrc}
                    alt={title}
                    className="w-full h-full object-cover transform scale-100 group-hover:scale-105 group-hover:-translate-y-2 transition-transform duration-[3s] ease-out opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0a0908] via-[#0a0908]/80 lg:via-[#0a0908]/70 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0908] via-transparent to-[#0a0908]/20" />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-30 transition-opacity duration-1000 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIj48ZmlsdGVyIGlkPSJuIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iMSIgbnVtT2N0YXZlcz0iMyIgc3RpdGNoVGlsZXM9InN0aXRjaCIvPjwvZmlsdGVyPjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIiBmaWxsPSJ0cmFuc3BhcmVudCIgZmlsdGVyPSJ1cmwoI24pIi8+PC9zdmc+')] mix-blend-color-dodge" />
            </div>

            <div className="relative z-10 p-6 lg:p-12 lg:pr-24 [@media(min-aspect-ratio:2/1)]:p-8 flex flex-col justify-end h-full">
                <div className="text-[#cba85d] font-cinzel text-[10px] lg:text-xs font-bold tracking-[0.4em] mb-2 lg:mb-4 flex items-center gap-3 lg:gap-4 shrink-0">
                    {label}
                </div>
                <h2 className="font-cinzel text-4xl sm:text-5xl md:text-6xl xl:text-7xl font-black text-white tracking-wider sm:tracking-widest leading-none mb-4 lg:mb-6 group-hover:text-[#f0d494] transition-colors drop-shadow-2xl">
                    {title}
                </h2>
                {description && (
                    <p className="font-lato text-sm lg:text-base xl:text-lg text-[#dcd7c6] max-w-3xl mb-6 lg:mb-10 [@media(min-aspect-ratio:2/1)]:mb-6 leading-relaxed opacity-90 border-l-2 border-[#cba85d]/30 pl-3 lg:pl-4 py-1">
                        {description}
                    </p>
                )}

                <div className="flex flex-wrap gap-4 lg:gap-6 mt-auto">
                    <button
                        onClick={onEnterQueue}
                        className="relative overflow-hidden px-8 lg:px-14 py-3 lg:py-5 bg-gradient-to-b from-[#dfbe73] to-[#b38e40] text-black font-cinzel font-bold tracking-[0.2em] text-sm lg:text-xl hover:brightness-110 transition-all duration-300 border border-[#f0d494] shadow-[0_0_30px_rgba(223,190,115,0.2)] group-hover:shadow-[0_0_40px_rgba(223,190,115,0.5)] rounded-sm"
                    >
                        <span className="relative z-10 flex items-center justify-center gap-2 lg:gap-3">
                            <svg className="w-5 h-5 lg:w-6 lg:h-6 fill-current" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                            ENTER QUEUE
                        </span>
                        <div className="absolute inset-0 bg-white/20 translate-y-full hover:translate-y-0 transition-transform duration-300" />
                    </button>

                    <button
                        onClick={onLearnMore}
                        className="px-6 lg:px-8 py-3 lg:py-5 border border-[#cba85d]/40 text-[#cba85d] font-cinzel font-bold tracking-[0.2em] text-xs lg:text-sm hover:bg-[#cba85d]/10 transition-colors backdrop-blur-sm rounded-sm"
                    >
                        LEARN MORE
                    </button>
                </div>
            </div>
        </div>
    );
}
