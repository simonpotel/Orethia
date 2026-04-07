#include "game/entities/Troop.hpp"
#include "game/core/Game.hpp"
#include "game/collision/HitboxData.hpp"
#include <cmath>
#include <cstdlib>
#include <algorithm>

Troop::Troop(int id, float x, float y, float z,
             const std::string& modelPath, TroopType type,
             int price, int hp, int damage, float hitSpeed,
             float buildTime, float walkSpeed, float range,
             float scale)
    : Entity(id, x, y, z, 0.0f, 0.0f, 0.0f, scale, 0, modelPath),
      troopType(type), price(price), hp(hp), maxHp(hp),
      damage(damage), hitSpeed(hitSpeed), buildTime(buildTime),
      walkSpeed(walkSpeed), range(range) {
    spawnX = x;
    spawnZ = z;
    waitTime = 0.5f + ((rand() % 200) / 100.0f);
    // les troupes ont toujours une collision
    state.collision = true;
    
    try {
        int targetAnim = 0; // index par défaut
        const AnimHitbox& hb = getHitbox(modelPath, targetAnim);
        state.bbHalfX = hb.halfX * scale;
        state.bbHalfY = hb.halfY * scale;
        state.bbHalfZ = hb.halfZ * scale;
    } catch (...) {
        // pas de hitbox data trouvé
    }
}

void Troop::setHp(int value) {
    hp = value;
    if (hp < 0) hp = 0;
    if (hp > maxHp) hp = maxHp;
}

void Troop::setDamage(int value) {
    damage = value;
    if (damage < 0) damage = 0;
}

void Troop::setHitSpeed(float value) {
    hitSpeed = value;
    if (hitSpeed < 0.0f) hitSpeed = 0.0f;
}

void Troop::setWalkSpeed(float value) {
    walkSpeed = value;
    if (walkSpeed < 0.0f) walkSpeed = 0.0f;
}

void Troop::setRange(float value) {
    range = value;
    if (range < 0.0f) range = 0.0f;
}

void Troop::onTick(float dt) {
    bool wasMoving = (state.velX != 0.0f || state.velZ != 0.0f);
    Entity::onTick(dt);
    bool isMovingNow = (state.velX != 0.0f || state.velZ != 0.0f);

    // arrivée à une destination de camp (ordre camp->camp)
    if (pendingDestinationCampId != -1 && wasMoving && !isMovingNow) {
        int destCamp = pendingDestinationCampId;
        pendingDestinationCampId = -1;
        if (arriveCallback) {
            arriveCallback(this, destCamp);
        }
    }
}

void Troop::onTick(Game& game, float dt, const CombatCallbacks& cb) {
    if (!isAlive()) return;
    if (ownerId == 0) return;

    // tick des buffs
    tickBuff(dt);

    // cooldown: hitSpeed = attaques par seconde
    attackCooldown -= dt;
    if (attackCooldown < 0.0f) attackCooldown = 0.0f;
    

    if (attackCooldown > 0.0f) {
        float hs = hitSpeed * getHitSpeedMultiplier();
        float interval = (hs > 0.0f) ? (1.0f / hs) : 9999.0f;
        if (attackCooldown < interval * 0.5f) {
            bool isMoving = (state.velX != 0.0f || state.velZ != 0.0f);
            int nextAnim = isMoving ? getAnimRun() : getAnimIdle();
            int oldAnim = state.animId;
            setAnimId(nextAnim);
            if (state.animId != oldAnim && cb.onAnimChanged) {
                cb.onAnimChanged(this);
            }
        }
        return;
    }

    std::vector<int> anims;
    anims.reserve(2);
    bool acted = performCombatActions(game, dt, cb, anims);
    
    if (acted) {
        if (!anims.empty()) {
            setAnimId(anims.back());
            if (cb.onAnimChanged) cb.onAnimChanged(this);
        }

        const float hs = hitSpeed * getHitSpeedMultiplier();
        const float interval = (hs > 0.0f) ? (1.0f / hs) : 9999.0f;
        attackCooldown = interval;
    } else {
        bool isMoving = (state.velX != 0.0f || state.velZ != 0.0f);
        int nextAnim = isMoving ? getAnimRun() : getAnimIdle();
        int oldAnim = state.animId;
        setAnimId(nextAnim);
        if (state.animId != oldAnim && cb.onAnimChanged) {
            cb.onAnimChanged(this);
        }
    }
}
