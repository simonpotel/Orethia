#include "game/entities/troops/Heavy.hpp"

Heavy::Heavy(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Heavy.glb", TroopType::HEAVY,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
    setAnimId(getAnimIdle());
}
