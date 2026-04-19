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
    Entity::onTick(dt);
    const bool isMovingNow = (state.velX != 0.0f || state.velZ != 0.0f);

    if (pendingDestinationCampId != -1) {
        constexpr float kCampArriveSq = 3.5f * 3.5f;
        float dx = state.destX - state.x;
        float dz = state.destZ - state.z;
        if (dx * dx + dz * dz < kCampArriveSq) {
            if (isMovingNow) {
                stopMovement();
            }
            int destCamp = pendingDestinationCampId;
            pendingDestinationCampId = -1;
            if (arriveCallback) {
                arriveCallback(this, destCamp);
            }
            return;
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
        if (pendingDestinationCampId == -1) {
            seekNearestEnemy(game);
        }

        bool isMoving = (state.velX != 0.0f || state.velZ != 0.0f);
        int nextAnim = isMoving ? getAnimRun() : getAnimIdle();
        int oldAnim = state.animId;
        setAnimId(nextAnim);
        if (state.animId != oldAnim && cb.onAnimChanged) {
            cb.onAnimChanged(this);
        }
    }
}

Troop* Troop::findNearestEnemy(Game& game, float searchRadius) const {
    std::vector<Troop*> allies, enemies;
    game.queryNearbyTroops(*this, searchRadius, allies, enemies);

    Troop* nearest = nullptr;
    float minDistSq = searchRadius * searchRadius + 1.0f;
    for (Troop* e : enemies) {
        if (!e->isAlive()) continue;
        float dx = e->getState().x - state.x;
        float dz = e->getState().z - state.z;
        float distSq = dx * dx + dz * dz;
        if (distSq < minDistSq) {
            minDistSq = distSq;
            nearest = e;
        }
    }
    return nearest;
}

float Troop::getCombatSeekRadius() const {
    const float r = range + 28.0f;
    if (r < 22.0f) return 22.0f;
    if (r > 60.0f) return 60.0f;
    return r;
}

void Troop::seekNearestEnemy(Game& game) {
    Troop* target = findNearestEnemy(game, getCombatSeekRadius());
    if (!target) return;

    float dx = target->getState().x - state.x;
    float dz = target->getState().z - state.z;
    float dist = std::sqrt(dx * dx + dz * dz);
    if (dist < 0.01f) return;
    float stopDist = getRange() * 0.85f;
    if (stopDist < 0.5f) stopDist = 0.5f;

    if (dist <= stopDist + 0.5f) {
        state.velX = 0.0f;
        state.velZ = 0.0f;
        state.destX = state.x;
        state.destZ = state.z;
        setRotation(0.0f, std::atan2(dx, dz), 0.0f);
    } else {
        float tx = target->getState().x - (dx / dist) * stopDist;
        float tz = target->getState().z - (dz / dist) * stopDist;
        moveTo(tx, tz, getWalkSpeed(), getAnimRun(), getAnimIdle());
    }
}
