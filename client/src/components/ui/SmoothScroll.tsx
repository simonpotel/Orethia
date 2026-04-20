import { ReactLenis } from 'lenis/react';
import { useEffect, useState } from 'react';

interface SmoothScrollProps {
    children: React.ReactNode;
}

/**
 * SmoothScroll component using Lenis.
 * Only enables smooth scrolling on desktop devices (> 1024px) for performance.
 * Optimized for a clean, premium feel with a slightly slowed down scroll.
 */
export function SmoothScroll({ children }: SmoothScrollProps) {
    const [isDesktop, setIsDesktop] = useState(false);

    useEffect(() => {
        const checkDesktop = () => {
            setIsDesktop(window.innerWidth > 1024);
        };
        
        checkDesktop();
        window.addEventListener('resize', checkDesktop);
        return () => window.removeEventListener('resize', checkDesktop);
    }, []);

    // On mobile/tablet, we disable Lenis to preserve native feel and performance
    if (!isDesktop) {
        return <>{children}</>;
    }

    return (
        <ReactLenis 
            root 
            options={{
                lerp: 0.08,        // Lower lerp = smoother and feels slightly "slower" as it catches up
                duration: 1.5,     // Longer duration for a more cinematic feel
                smoothWheel: true,
                wheelMultiplier: 0.9, // Slightly reduce wheel speed for that "ralenti" requested
                touchMultiplier: 1.5,
                infinite: false,
            }}
        >
            {children}
        </ReactLenis>
    );
}
