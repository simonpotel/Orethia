import { useState, useEffect, useMemo, type ReactNode } from 'react';

const BACKGROUND_IMAGES = [
    '/photos/island.webp',
    '/photos/night.webp',
    '/photos/night-island.webp',
    '/photos/biomes.webp'
];

function LoadingIndicator() {
    return (
        <div className="absolute inset-0 flex items-center justify-center z-50">
            <div className="flex flex-col items-center gap-4">
                <div className="relative">
                    <div className="w-16 h-16 border-4 border-amber-500/20 rounded-full"></div>
                    <div className="absolute inset-0 w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
            </div>
        </div>
    );
}

interface LobbySceneProps {
    children?: ReactNode;
}

export function LobbyScene({ children }: LobbySceneProps) {
    const [isLoaded, setIsLoaded] = useState(false);
    
    const backgroundImage = useMemo(() => {
        const randomIndex = Math.floor(Math.random() * BACKGROUND_IMAGES.length);
        return BACKGROUND_IMAGES[randomIndex];
    }, []);

    useEffect(() => {
        const img = new Image();
        img.src = backgroundImage;
        img.onload = () => setIsLoaded(true);
    }, [backgroundImage]);

    return (
        <div className="relative w-screen h-screen overflow-hidden bg-[#080c0e]">
            {/* Background Image */}
            <div className="absolute inset-0">
                <img 
                    src={backgroundImage} 
                    alt="Background" 
                    className={`w-full h-full object-cover transition-all duration-1000 ${isLoaded ? 'opacity-60 scale-110' : 'opacity-0 scale-125'}`}
                    style={{ objectPosition: 'center 40px' }}
                />
            </div>

            {/* Overlays for atmosphere and readability */}
            <div
                className="absolute inset-0"
                style={{
                    background: 'linear-gradient(180deg, rgba(10, 15, 26, 0.4) 0%, transparent 30%, transparent 70%, rgba(13, 26, 13, 0.4) 100%)'
                }}
            />
            
            <div
                className="absolute inset-0"
                style={{
                    background: 'radial-gradient(ellipse at center, transparent 20%, rgba(8, 12, 14, 0.4) 70%, rgba(8, 12, 14, 0.8) 100%)'
                }}
            />

            {!isLoaded && <LoadingIndicator />}

            <div
                className="absolute inset-0 flex flex-col items-center pointer-events-none transition-opacity duration-700"
                style={{ opacity: isLoaded ? 1 : 0 }}
            >
                <div className="pt-8 md:pt-12">
                    <img
                        src="/Logo_title_orethia.svg"
                        alt="Orethia"
                        className="h-16 md:h-24 lg:h-28 w-auto drop-shadow-2xl"
                        style={{
                            filter: 'drop-shadow(0 0 20px rgba(244, 193, 93, 0.3))'
                        }}
                    />
                </div>

                {children && (
                    <div className="flex-1 flex items-center justify-center w-full pointer-events-auto">
                        {children}
                    </div>
                )}
            </div>
        </div>
    );
}
