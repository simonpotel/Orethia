import { useState, useEffect, useRef } from 'react';

export function CustomCursor() {
    const [isDesktop, setIsDesktop] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const [isHovering, setIsHovering] = useState(false);
    
    // Ref for raw mouse coordinates
    const mouseRef = useRef({ x: -100, y: -100 });
    
    // DOM element ref
    const cursorElRef = useRef<HTMLDivElement>(null);
    
    // Check if the device is a desktop (supports hover, no touch priority)
    useEffect(() => {
        const checkDevice = () => {
            const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
            const hoverSupported = window.matchMedia('(hover: hover)').matches;
            setIsDesktop(!hasTouch && hoverSupported);
        };
        
        checkDevice();
        window.addEventListener('resize', checkDevice);
        return () => window.removeEventListener('resize', checkDevice);
    }, []);

    // Handle cursor styles and move listeners
    useEffect(() => {
        if (!isDesktop) return;

        // Apply global style class to hide default cursor when custom cursor is active
        document.body.classList.add('custom-cursor-enabled');

        const handleMouseMove = (e: MouseEvent) => {
            const x = e.clientX;
            const y = e.clientY;
            mouseRef.current = { x, y };
            
            // Instantly position the main pointer to completely eliminate input lag
            if (cursorElRef.current) {
                cursorElRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
            }
            
            if (!isVisible) setIsVisible(true);
        };

        const handleMouseEnter = () => setIsVisible(true);
        const handleMouseLeave = () => setIsVisible(false);

        // Hover detection via event delegation
        const handleMouseOver = (e: MouseEvent) => {
            const target = e.target as HTMLElement | null;
            if (!target) return;

            const isInteractive = target.closest('button, a, input, select, textarea, [role="button"], .cursor-pointer, [data-interactive]') !== null
                || window.getComputedStyle(target).cursor === 'pointer';

            setIsHovering(isInteractive);
        };

        window.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseleave', handleMouseLeave);
        document.addEventListener('mouseenter', handleMouseEnter);
        window.addEventListener('mouseover', handleMouseOver);

        return () => {
            document.body.classList.remove('custom-cursor-enabled');
            window.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseleave', handleMouseLeave);
            document.removeEventListener('mouseenter', handleMouseEnter);
            window.removeEventListener('mouseover', handleMouseOver);
        };
    }, [isDesktop, isVisible]);

    if (!isDesktop || !isVisible) return null;

    return (
        <>
            {/* Global style override to hide standard cursor and make it clean */}
            <style dangerouslySetInnerHTML={{ __html: `
                body.custom-cursor-enabled,
                body.custom-cursor-enabled * {
                    cursor: none !important;
                }
            `}} />

            {/* Glowing Custom Cursor Container */}
            <div className="fixed inset-0 pointer-events-none z-[99999] overflow-hidden">
                {/* Main Pointer Cursor image (Instantly positioned outer element, NO transitions) */}
                <div
                    ref={cursorElRef}
                    className="absolute pointer-events-none"
                    style={{
                        width: '32px',
                        height: '32px',
                        marginTop: '-2px',
                        marginLeft: '-2px',
                        willChange: 'transform',
                    }}
                >
                    {/* Inner image wrapper (handles hover scale transitions safely without delaying movement) */}
                    <div
                        className="w-full h-full"
                        style={{
                            transform: isHovering ? 'scale(1.15)' : 'scale(1)',
                            transition: 'transform 0.15s ease-out',
                            transformOrigin: 'top left',
                        }}
                    >
                        <img 
                            src="/ui/Cursor.png" 
                            alt="Cursor" 
                            className="w-full h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                        />
                    </div>
                </div>
            </div>
        </>
    );
}
