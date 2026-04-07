#include "game/camps/types/Basic.hpp"

Basic::Basic(float x, float y, float z) : Camp("Basic Camp", x, y, z) {
}

void Basic::setup(EntityCreator createEntity, std::function<void(Entity*)> onMove) {
    (void)createEntity;
    (void)onMove;
}

void Basic::onInteract(int actionType, int troopType) {
    // actionType 1 = spawn une troupe du type demandé
    if (actionType == 1 && troopSpawner) {
        troopSpawner(x + 10.0f, y, z + 5.0f, troopType);
    }
}
