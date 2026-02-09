#include "game/entities/troops/Mortar.hpp"

Mortar::Mortar(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Mortar.glb", TroopType::MORTAR,
            DEFAULT_PRICE, DEFAULT_HP, DEFAULT_DAMAGE, DEFAULT_HIT_SPEED,
            DEFAULT_BUILD_TIME, DEFAULT_WALK_SPEED, DEFAULT_RANGE) {
}
