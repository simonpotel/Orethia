#include "game/entities/troops/Infantry.hpp"

Infantry::Infantry(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Infantry.glb", TroopType::INFANTRY,
            DEFAULT_PRICE, DEFAULT_HP, DEFAULT_DAMAGE, DEFAULT_HIT_SPEED,
            DEFAULT_BUILD_TIME, DEFAULT_WALK_SPEED, DEFAULT_RANGE) {
}
