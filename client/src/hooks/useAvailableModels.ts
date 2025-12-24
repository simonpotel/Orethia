import { useState, useEffect } from 'react';
import { AVAILABLE_MODELS } from '@/network/client/messageTypes';

// hook pour obtenir la liste des modèles 3d disponibles
export function useAvailableModels() {
    const [models, setModels] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // on utilise la liste prédéfinie pour plus de simplicité
        setModels([...AVAILABLE_MODELS]);
        setLoading(false);
    }, []);

    return { models, loading };
}
