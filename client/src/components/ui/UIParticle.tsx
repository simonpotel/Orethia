import { useState, useMemo } from 'react';
import type { ReactNode } from 'react';

type ParticleTheme = 'white' | 'gold';

interface ParticlesProps {
    theme?: ParticleTheme;
    density?: number;
}

export function Particles({ theme = 'white', density = 18 }: ParticlesProps) {
    const particles = useMemo(() => {
        return Array.from({ length: density }).map((_, i) => ({
            id: i,
            left: `${Math.random() * 120 - 10}%`,
            top: `${Math.random() * 140 - 20}%`,
            width: `${Math.random() * 1.5 + 0.5}px`,
            height: `${Math.random() * 1.5 + 0.5}px`,
            animationDelay: `${Math.random() * 2}s`,
            animationDuration: `${Math.random() * 1.5 + 1}s`,
        }));
    }, [density]);

    const isGold = theme === 'gold';

    return (
        <div className="absolute -inset-[25px] pointer-events-none z-0 overflow-visible">
            {particles.map(p => (
                <div
                    key={p.id}
                    className={`absolute rounded-full opacity-0 animate-float ${
                        isGold
                            ? 'bg-[#F5D76E] shadow-[0_0_8px_2px_rgba(212,175,55,0.7)]'
                            : 'bg-white shadow-[0_0_4px_1px_rgba(255,255,255,0.5)]'
                    }`}
                    style={{
                        left: p.left,
                        top: p.top,
                        width: p.width,
                        height: p.height,
                        animationDelay: p.animationDelay,
                        animationDuration: p.animationDuration,
                    }}
                />
            ))}
        </div>
    );
}

interface ParticlesWrapperProps {
    children: ReactNode;
    className?: string;
    theme?: ParticleTheme;
    density?: number;
    alwaysOn?: boolean;
}

export function ParticlesWrapper({
    children,
    className = '',
    theme = 'white',
    density = 18,
    alwaysOn = false,
}: ParticlesWrapperProps) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <div
            className={`relative inline-block ${className}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {(alwaysOn || isHovered) && <Particles theme={theme} density={density} />}
            <div className="relative z-10">{children}</div>
        </div>
    );
}
