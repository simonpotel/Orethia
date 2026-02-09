#include "game/entities/troops/Range.hpp"

Range::Range(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Range.glb", TroopType::RANGE,
            DEFAULT_PRICE, DEFAULT_HP, DEFAULT_DAMAGE, DEFAULT_HIT_SPEED,
            DEFAULT_BUILD_TIME, DEFAULT_WALK_SPEED, DEFAULT_RANGE) {
}
