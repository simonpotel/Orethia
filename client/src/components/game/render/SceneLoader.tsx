import { Suspense, type ReactNode } from 'react';
import { SplashLoader3D } from '@/components/ui/SplashLoader';

interface SceneLoaderProps {
    children: ReactNode;
}

// wrapper suspense pour le chargement des assets 3D
export function SceneLoader({ children }: SceneLoaderProps) {
    return (
        <Suspense fallback={null}>
            {children}
        </Suspense>
    );
}
