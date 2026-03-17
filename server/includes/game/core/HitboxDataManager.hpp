#ifndef HITBOX_DATA_MANAGER_HPP
#define HITBOX_DATA_MANAGER_HPP

#include "game/core/Hitbox.hpp"
#include <string>
#include <map>

class HitboxDataManager {
public:
    static void initializeEntity(const std::string& modelPath, std::vector<Collision::Hurtbox>& outHurtboxes);
    static void updateHitboxes(const std::string& modelPath, int animId, std::vector<Collision::Hitbox>& outHitboxes);
};

#endif
