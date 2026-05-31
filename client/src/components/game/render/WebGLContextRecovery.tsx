import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

export function WebGLContextRecovery() {
    const gl = useThree((s) => s.gl);
    const invalidate = useThree((s) => s.invalidate);

    useEffect(() => {
        const canvas = gl.domElement;

        const handleLost = (event: Event) => {
            // empêche la perte définitive : autorise le navigateur à restaurer le contexte
            event.preventDefault();
            
            const webglEvent = event as WebGLContextEvent;
            const statusMessage = webglEvent.statusMessage || "Pas de message de statut fourni par le navigateur";
            console.error('[WebGL] !!! Contexte perdu (Context Lost) !!!');
            console.error('[WebGL] Raison (statusMessage) :', statusMessage);
            
            try {
                const rawContext = gl.getContext ? gl.getContext() : null;
                const isLost = rawContext && rawContext.isContextLost ? rawContext.isContextLost() : true;
                console.warn('[WebGL] gl.getContext().isContextLost() indique :', isLost);
            } catch (err) {
                console.error('[WebGL] Impossible d\'interroger isContextLost() :', err);
            }
            
            window.dispatchEvent(new CustomEvent('webgl-context-lost', { 
                detail: { statusMessage } 
            }));
        };

        const handleRestored = () => {
            console.log('[WebGL] context restored, resuming rendering');
            invalidate();
            window.dispatchEvent(new CustomEvent('webgl-context-restored'));
        };

        canvas.addEventListener('webglcontextlost', handleLost, false);
        canvas.addEventListener('webglcontextrestored', handleRestored, false);

        return () => {
            canvas.removeEventListener('webglcontextlost', handleLost);
            canvas.removeEventListener('webglcontextrestored', handleRestored);
        };
    }, [gl, invalidate]);

    return null;
}
