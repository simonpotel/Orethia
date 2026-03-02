#include "game/entities/troops/AntiArmor.hpp"

AntiArmor::AntiArmor(int id, float x, float y, float z)
    : Troop(id, x, y, z, "AntiArmor.glb", TroopType::ANTI_ARMOR,
            DEFAULT_PRICE, DEFAULT_HP, DEFAULT_DAMAGE, DEFAULT_HIT_SPEED,
            DEFAULT_BUILD_TIME, DEFAULT_WALK_SPEED, DEFAULT_RANGE) {
}
