#include "game/core/HitboxDataManager.hpp"

void HitboxDataManager::initializeEntity(const std::string& modelPath, std::vector<Collision::Hurtbox>& outHurtboxes) {
    outHurtboxes.clear();
    
    if (modelPath == "Characters/Viking.glb") {
        // Body
        Collision::Hurtbox body;
        body.id = 1;
        body.shape = Geometry::Capsule{ {0, 2, 0}, {0, 10, 0}, 3.0f };
        body.localOffset = {0, 0, 0};
        body.damageMultiplier = 1.0f;
        outHurtboxes.push_back(body);

        // Head
        Collision::Hurtbox head;
        head.id = 2;
        head.shape = Geometry::Sphere{ {0, 12, 0}, 2.5f };
        head.localOffset = {0, 0, 0};
        head.damageMultiplier = 2.0f;
        outHurtboxes.push_back(head);
    }
}

void HitboxDataManager::updateHitboxes(const std::string& modelPath, int animId, std::vector<Collision::Hitbox>& outHitboxes) {
    outHitboxes.clear();

    if (modelPath == "Characters/Viking.glb") {
        if (animId == 6) { // ANIM_STANDING_MELEE_COMBO_ATTACK_V2_VIKING
            Collision::Hitbox sword;
            sword.id = 101;
            sword.shape = Geometry::Sphere{ {0, 8, 8}, 5.0f };
            sword.localOffset = {0, 0, 0};
            sword.damage = 15;
            sword.active = true;
            sword.tag = "sword";
            outHitboxes.push_back(sword);
        }
    }
}
