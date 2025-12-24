// statistiques de rendu 3d
export interface RenderStats {
    modelsLoaded: number;      // nombre de modèles différents (ex: tree, grass, flower)
    totalInstances: number;    // nombre total d'instances rendues
    entityCount: number;       // nombre total d'entités dans le state
    modelDetails: ModelDetail[]; // détails par modèle
}

export interface ModelDetail {
    modelPath: string;
    instanceCount: number;
}

// store pour les statistiques de rendu
class RenderDebugStore {
    private stats: RenderStats = {
        modelsLoaded: 0,
        totalInstances: 0,
        entityCount: 0,
        modelDetails: []
    };
    private listeners: Set<() => void> = new Set();

    // met à jour les stats
    updateStats(stats: Partial<RenderStats>) {
        this.stats = { ...this.stats, ...stats };
        this.notifyListeners();
    }

    // met à jour les détails des modèles
    updateModelDetails(details: ModelDetail[]) {
        this.stats = {
            ...this.stats,
            modelsLoaded: details.length,
            totalInstances: details.reduce((sum, d) => sum + d.instanceCount, 0),
            modelDetails: details
        };
        this.notifyListeners();
    }

    // retourne les stats
    getSnapshot = (): RenderStats => {
        return this.stats;
    };

    // abonnement aux changements
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    private notifyListeners() {
        this.listeners.forEach(l => l());
    }
}

// instance singleton
export const renderDebugStore = new RenderDebugStore();
