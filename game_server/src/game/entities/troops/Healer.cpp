#include "game/entities/troops/Healer.hpp"

Healer::Healer(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Healer.glb", TroopType::HEALER,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool Healer::performCombatActions(Game& /*game*/, float /*dt*/, const CombatCallbacks& /*cb*/, std::vector<int>& /*outAnimIds*/) {
    // to do
    return false;
}
