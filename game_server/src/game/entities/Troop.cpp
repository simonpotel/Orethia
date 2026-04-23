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

float Troop::hitRadius() const {
    if (range <= 0.01f) return 2.5f;
    return range + 0.5f;
}

void Troop::setCampMarchRally(float rallyX, float rallyZ) {
    pendingCampRallyX = rallyX;
    pendingCampRallyZ = rallyZ;
    marchRallyActive_ = true;
}

void Troop::onTick(float dt) {
    Entity::onTick(dt);
    const bool isMovingNow = (state.velX != 0.0f || state.velZ != 0.0f);

    if (pendingDestinationCampId != -1 && marchRallyActive_) {
        constexpr float kCampArriveSq = 3.5f * 3.5f;
        float dx = pendingCampRallyX - state.x;
        float dz = pendingCampRallyZ - state.z;
        if (dx * dx + dz * dz < kCampArriveSq) {
            if (isMovingNow) {
                stopMovement();
            }
            int destCamp = pendingDestinationCampId;
            pendingDestinationCampId = -1;
            marchRallyActive_ = false;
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
        if (pendingDestinationCampId != -1 && marchRallyActive_) {
            Troop* enemy = findNearestEnemy(game, getCombatSeekRadius());
            if (enemy) {
                resetPatrolState();
                seekNearestEnemy(game, enemy);
            } else {
                constexpr float kCampResumeSq = 3.5f * 3.5f;
                constexpr float kDestTolSq = 0.35f * 0.35f;
                float rdx = pendingCampRallyX - state.x;
                float rdz = pendingCampRallyZ - state.z;
                const float distRallySq = rdx * rdx + rdz * rdz;
                if (distRallySq > kCampResumeSq) {
                    if (state.velX != 0.0f || state.velZ != 0.0f) {
                        return;
                    }

                    float nextX = pendingCampRallyX;
                    float nextZ = pendingCampRallyZ;
                    if (!game.findTroopNavigationTarget(state.x, state.z, pendingCampRallyX, pendingCampRallyZ, nextX, nextZ)) {
                        state.velX = 0.0f;
                        state.velZ = 0.0f;
                        state.destX = state.x;
                        state.destZ = state.z;
                        return;
                    }

                    float ddx = state.destX - nextX;
                    float ddz = state.destZ - nextZ;
                    if (ddx * ddx + ddz * ddz > kDestTolSq) {
                        moveTo(nextX, nextZ, getWalkSpeed(), getAnimRun(), getAnimIdle());
                    }
                }
            }
        } else if (pendingDestinationCampId == -1) {
            Troop* enemy = findNearestEnemy(game, getCombatSeekRadius());
            if (enemy) {
                resetPatrolState();
                seekNearestEnemy(game, enemy);
            } else {
                wanderNearCamp(game, dt);
            }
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

void Troop::seekNearestEnemy(Game& game, Troop* knownTarget) {
    Troop* target = knownTarget ? knownTarget : findNearestEnemy(game, getCombatSeekRadius());
    if (!target) return;

    float dx = target->getState().x - state.x;
    float dz = target->getState().z - state.z;
    float dist = std::sqrt(dx * dx + dz * dz);
    if (dist < 0.01f) return;
    float stopDist = hitRadius() * 0.85f;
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
        game.snapPositionToLand(tx, tz);
        moveTo(tx, tz, getWalkSpeed(), getAnimRun(), getAnimIdle());
    }
}

void Troop::resetPatrolState() {
    patrolMoving_ = false;
    patrolPause_ = 0.f;
}

void Troop::wanderNearCamp(Game& game, float dt) {
    if (waitTime > 0.0f) {
        waitTime -= dt;
        return;
    }

    float centerX = spawnX;
    float centerZ = spawnZ;

    const bool isMoving = (state.velX != 0.0f || state.velZ != 0.0f);

    if (patrolMoving_) {
        if (isMoving) return;
        patrolMoving_ = false;
        patrolPause_ = 2.0f + ((rand() % 3000) / 1000.0f);
        return;
    }

    if (patrolPause_ > 0.0f) {
        patrolPause_ -= dt;
        return;
    }

    for (int attempt = 0; attempt < 16; ++attempt) {
        const float angle = (static_cast<float>(rand() % 10000) / 10000.0f) * 6.2831853f;
        const float u = static_cast<float>(rand() % 10000) / 10000.0f;
        const float radius = std::sqrt(u) * patrolRadius;
        float tx = centerX + std::cos(angle) * radius;
        float tz = centerZ + std::sin(angle) * radius;
        game.snapPositionToLand(tx, tz);

        if (game.isPositionWater(tx, tz)) continue;
        if (!game.isTroopSpawnPositionClear(tx, tz, 0.45f)) continue;

        moveTo(tx, tz, getWalkSpeed(), getAnimWalk(), getAnimIdle());
        patrolMoving_ = true;
        return;
    }

    patrolPause_ = 1.0f;
}
