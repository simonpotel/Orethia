#include "game/core/CollisionEngine.hpp"
#include "game/core/Hitbox.hpp"

void CollisionEngine::update(std::map<int, std::unique_ptr<Entity>>& entities) {
    for (auto& [id1, entity1] : entities) {
        auto& hitboxes = entity1->getHitboxes();
        if (hitboxes.empty()) continue;

        for (auto& hitbox : hitboxes) {
            if (!hitbox.active) continue;

            auto worldHitboxShape = hitbox.getWorldShape(entity1->getPosition());

            for (auto& [id2, entity2] : entities) {
                if (id1 == id2) continue;
                
                auto& hurtboxes = entity2->getHurtboxes();
                if (hurtboxes.empty()) continue;

                for (auto& hurtbox : hurtboxes) {
                    if (!hurtbox.active) continue;

                    auto worldHurtboxShape = hurtbox.getWorldShape(entity2->getPosition());

                    if (Collision::intersects(worldHitboxShape, worldHurtboxShape)) {
                        // HIT!
                        entity2->takeDamage(static_cast<int>(hitbox.damage * hurtbox.damageMultiplier));
                        
                        // Disable hitbox for this frame/target logic
                        // In a real game, we might want to keep it active for other targets 
                        // but store that we already hit this target.
                        // For Orethia, disabling it after first hit is a safe starting point.
                        hitbox.active = false; 
                        break; 
                    }
                }
                if (!hitbox.active) break;
            }
        }
    }
}
