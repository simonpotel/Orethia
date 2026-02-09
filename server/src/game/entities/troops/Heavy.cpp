#include "game/entities/troops/Heavy.hpp"

Heavy::Heavy(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Heavy.glb", TroopType::HEAVY,
            DEFAULT_PRICE, DEFAULT_HP, DEFAULT_DAMAGE, DEFAULT_HIT_SPEED,
            DEFAULT_BUILD_TIME, DEFAULT_WALK_SPEED, DEFAULT_RANGE) {
}
