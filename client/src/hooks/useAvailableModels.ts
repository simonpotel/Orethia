import { AVAILABLE_MODELS } from '@/network/client/messageTypes';

// hook simple pour obtenir la liste des modèles 3d disponibles
export const useAvailableModels = () => ({
    models: AVAILABLE_MODELS,
    loading: false
});

