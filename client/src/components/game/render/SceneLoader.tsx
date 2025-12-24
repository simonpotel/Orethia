import { Suspense, type ReactNode } from 'react';
import { Loader } from '@/components/ui/Loader';

interface SceneLoaderProps {
    children: ReactNode;
}

// wrapper suspense pour le chargement des assets 3D
export function SceneLoader({ children }: SceneLoaderProps) {
    return (
        <Suspense fallback={<Loader />}>
            {children}
        </Suspense>
    );
}
