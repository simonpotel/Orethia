#include "game/entities/troops/Viking.hpp"
#include "game/core/Game.hpp"

Viking::Viking(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Viking.glb", TroopType::VIKING,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool Viking::performCombatActions(Game& game, float /*dt*/, const CombatCallbacks& cb, std::vector<int>& outAnimIds) {
    // to do
    (void)game;
    (void)cb;
    (void)outAnimIds;
    return false;
}
