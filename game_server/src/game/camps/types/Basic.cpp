#include "game/camps/types/Basic.hpp"
#include <cstdlib>

Basic::Basic(float x, float y, float z, bool withDecorations) : Camp("Basic Camp", x, y, z), spawnDecorations(withDecorations) {
}

void Basic::setup(EntityCreator createEntity, std::function<void(Entity*)> onMove) {
    if (spawnDecorations) {
        // éléments statiques du camp classiques
        addEntity(createEntity(x - 13.0f, y + 2.0f, z + 7.0f, 0.0f, 0.0f, 0.0f, 4.0f, 0, "Campfire_1.glb"));
        addEntity(createEntity(x + 17.5f, y + 0.2f, z + 4.5f, 0.0f, -1.0f, 0.0f, 1.3f, 0, "Tent.glb"));
        addEntity(createEntity(x - 2.5f, y + 0.1f, z + 5.0f, 0.0f, 0.0f, 0.0f, 8.0f, 0, "Rocks.glb"));
        addEntity(createEntity(x - 15.5f, y + 0.1f, z + 16.0f, 0.0f, -1.6f, 0.0f, 10.9f, 0, "Rocks.glb"));
        addEntity(createEntity(x - 11.5f, y + 0.1f, z - 5.0f, 0.0f, -3.2f, 0.0f, 9.4f, 0, "Rocks.glb"));
        addEntity(createEntity(x + 12.0f, y + 0.1f, z - 7.5f, 0.0f, -1.2f, 0.0f, 8.0f, 0, "Rocks.glb"));
        addEntity(createEntity(x - 24.0f, y, z + 9.0f, 0.0f, 0.0f, 0.0f, 6.0f, 0, "Wood_Log_with_Moss.glb"));
        addEntity(createEntity(x - 5.5f, y, z - 4.5f, 0.0f, 0.0f, 0.0f, 0.1f, 0, "Tree.glb"));
        addEntity(createEntity(x + 0.0f, y + 0.2f, z + 1.5f, 0.0f, 0.0f, 0.0f, 1.0f, 0, "Flower_Group.glb"));
        addEntity(createEntity(x - 6.5f, y + 0.2f, z + 17.0f, 0.0f, 0.0f, 0.0f, 1.3f, 0, "Flower_Group.glb"));
        addEntity(createEntity(x + 21.0f, y + 0.2f, z + 14.5f, 0.0f, 0.2f, 0.0f, 1.4f, 0, "Flower_Group.glb"));
        addEntity(createEntity(x - 1.5f, y + 0.3f, z - 4.0f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Mushroom_1.glb"));
    }
}

void Basic::onInteract(int actionType, int troopType) {
    // actionType 1 = spawn une troupe du type demandé
    if (actionType == 1 && troopSpawner) {
        troopSpawner(x + 1.0f, y, z + 1.0f, troopType);
    }
}
