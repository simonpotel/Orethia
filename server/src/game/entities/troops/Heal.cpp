#include "game/entities/troops/Heal.hpp"

Heal::Heal(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Heal.glb", TroopType::HEAL,
            DEFAULT_PRICE, DEFAULT_HP, DEFAULT_DAMAGE, DEFAULT_HIT_SPEED,
            DEFAULT_BUILD_TIME, DEFAULT_WALK_SPEED, DEFAULT_RANGE) {
}
