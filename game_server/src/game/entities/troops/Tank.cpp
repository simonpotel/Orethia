#include "game/entities/troops/Tank.hpp"

Tank::Tank(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/tank.glb", TroopType::TANK,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool Tank::performCombatActions(Game& /*game*/, float /*dt*/, const CombatCallbacks& /*cb*/, std::vector<int>& /*outAnimIds*/) {
    // to do
    return false;
}
