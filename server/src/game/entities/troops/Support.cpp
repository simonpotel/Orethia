#include "game/entities/troops/Support.hpp"

Support::Support(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Support.glb", TroopType::SUPPORT,
            DEFAULT_PRICE, DEFAULT_HP, DEFAULT_DAMAGE, DEFAULT_HIT_SPEED,
            DEFAULT_BUILD_TIME, DEFAULT_WALK_SPEED, DEFAULT_RANGE) {
}
