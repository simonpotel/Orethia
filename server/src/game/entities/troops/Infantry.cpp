#include "game/entities/troops/Infantry.hpp"

Infantry::Infantry(int id, float x, float y, float z)
    : Troop(id, x, y, z, "Characters/Infantry.glb", TroopType::INFANTRY,
            PRICE, HP, DAMAGE, HIT_SPEED, BUILD_TIME, WALK_SPEED, RANGE) {
}
