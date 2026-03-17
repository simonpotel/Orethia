#include "game/entities/troops/Support.hpp"

Support::Support(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Support.glb", TroopType::SUPPORT,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool Support::performCombatActions(Game& /*game*/, float /*dt*/, const CombatCallbacks& /*cb*/, std::vector<int>& /*outAnimIds*/) {
    // to do
    return false;
}
