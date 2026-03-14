#include "game/entities/troops/AntiArmor.hpp"

AntiArmor::AntiArmor(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/AntiArmor.glb", TroopType::ANTI_ARMOR,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}
