import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { ReactNode } from 'react';

// types pour les statistiques de rendu 3d
interface ThreeRenderStats {
    modelsLoaded: number; // nombre de modèles différents chargés
    totalInstances: number; // nombre total d'instances affichées
}

interface ThreeDebugContextType {
    stats: ThreeRenderStats;
    updateStats: (stats: ThreeRenderStats) => void;
}

// déclaration de la fonction globale pour mise à jour depuis models.tsx
declare global {
    interface Window {
        __threeDebugUpdate?: (stats: ThreeRenderStats) => void;
    }
}

const ThreeDebugContext = createContext<ThreeDebugContextType | undefined>(undefined);

// provider pour initialiser le contexte et exposer la fonction de mise à jour
export function Context_Three({ children }: { children: ReactNode }) {
    const [stats, setStats] = useState<ThreeRenderStats>({
        modelsLoaded: 0,
        totalInstances: 0,
    });

    const updateStats = useCallback((newStats: ThreeRenderStats) => {
        setStats(newStats);
    }, []);

    // expose la fonction globalement pour que models.tsx puisse l'utiliser sans dépendance directe
    useEffect(() => {
        window.__threeDebugUpdate = updateStats;
        return () => {
            delete window.__threeDebugUpdate;
        };
    }, [updateStats]);

    return (
        <ThreeDebugContext.Provider value={{ stats, updateStats }}>
            {children}
        </ThreeDebugContext.Provider>
    );
}

// hook pour accéder aux stats depuis n'importe quel composant debug
export function useThree() {
    const context = useContext(ThreeDebugContext);
    if (!context) {
        throw new Error('useThree doit être utilisé dans un Context_Three');
    }
    return context;
}
