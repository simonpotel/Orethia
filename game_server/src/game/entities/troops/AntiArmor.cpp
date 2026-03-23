#include "game/entities/troops/AntiArmor.hpp"

AntiArmor::AntiArmor(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/anti-armor.glb", TroopType::ANTI_ARMOR,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}

bool AntiArmor::performCombatActions(Game& /*game*/, float /*dt*/, const CombatCallbacks& /*cb*/, std::vector<int>& /*outAnimIds*/) {
    // to do
    return false;
}
