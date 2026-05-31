import { Suspense, type ReactNode } from 'react';
import { AssetErrorBoundary } from './AssetErrorBoundary';

interface SceneLoaderProps {
    children: ReactNode;
}

export function SceneLoader({ children }: SceneLoaderProps) {
    return (
        <AssetErrorBoundary>
            <Suspense fallback={null}>
                {children}
            </Suspense>
        </AssetErrorBoundary>
    );
}
