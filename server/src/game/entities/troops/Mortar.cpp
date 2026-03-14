#include "game/entities/troops/Mortar.hpp"

Mortar::Mortar(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Mortar.glb", TroopType::MORTAR,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}
