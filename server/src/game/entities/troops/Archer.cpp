#include "game/entities/troops/Archer.hpp"

Archer::Archer(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Archer.glb", TroopType::RANGE,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}
