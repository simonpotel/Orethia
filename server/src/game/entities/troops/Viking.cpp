#include "game/entities/troops/Viking.hpp"

Viking::Viking(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Viking.glb", TroopType::VIKING,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}
