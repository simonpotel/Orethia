#include "game/entities/Troop.hpp"
#include "game/core/Game.hpp"
#include "game/camps/Camp.hpp"
#include "game/collision/HitboxData.hpp"
#include "game/utils/TroopGameUtils.hpp"
#include <cmath>
#include <cstdlib>
#include <algorithm>
#include <limits>

namespace {
constexpr float kCampRallyArrivalRadius = 2.5f;
constexpr float kCampRallyArrivalSq = kCampRallyArrivalRadius * kCampRallyArrivalRadius;
constexpr float kCampCaptureArrivalRadius = 14.5f;
constexpr float kCampCaptureArrivalSq = kCampCaptureArrivalRadius * kCampCaptureArrivalRadius;

float troopNavigationRadius(const Troop* troop) {
    if (!troop) return 0.55f;
    const EntityState st = troop->getState();
    return std::max(0.55f, st.bbHalfX);
}

bool startTroopNavigationTo(Troop* troop, Game& game, float targetX, float targetZ,
                            float speed, int moveAnimId, int finalAnimId) {
    if (!troop) return false;

    game::troop_utils::NavigationPath route;
    const EntityState st = troop->getState();
    const float radius = troopNavigationRadius(troop);

    const bool pathFound = game::troop_utils::findTroopNavigationPath(game.getEntities(), game.getGeneratedMapTiles(), st.x, st.z, targetX, targetZ, route, radius);

    if (!pathFound || route.empty()) return false;
    troop->setNavigationPath(route);
    return troop->moveToNextNavigationWaypoint(speed, moveAnimId, finalAnimId);
}

bool startAlternateCampNavigation(Troop* troop, Game& game, Camp* camp,
                                  float speed, int moveAnimId, int finalAnimId) {
    if (!troop || !camp) return false;

    const EntityState st = troop->getState();
    const float radius = troopNavigationRadius(troop);
    game::troop_utils::NavigationPath bestRoute;
    float bestX = camp->getX();
    float bestZ = camp->getZ();
    float bestScore = std::numeric_limits<float>::max();
    bool found = false;

    constexpr float kGoldenAngle = 2.39996323f;
    for (int ring = 0; ring < 5; ++ring) {
        const float sampleRadius = 7.5f + static_cast<float>(ring) * 1.45f;
        const int samples = 14 + ring * 6;
        for (int i = 0; i < samples; ++i) {
            const float angle = static_cast<float>(i + ring * 3) * kGoldenAngle;
            float targetX = camp->getX() + std::cos(angle) * sampleRadius;
            float targetZ = camp->getZ() + std::sin(angle) * sampleRadius;
            game.snapPositionToLand(targetX, targetZ);

            const float campDx = targetX - camp->getX();
            const float campDz = targetZ - camp->getZ();
            if (campDx * campDx + campDz * campDz > kCampCaptureArrivalSq) continue;

            game::troop_utils::NavigationPath route;
            if (!game::troop_utils::findTroopNavigationPath(game.getEntities(), game.getGeneratedMapTiles(), st.x, st.z, targetX, targetZ, route, radius)) {
                continue;
            }
            if (route.empty()) continue;

            const float troopDx = targetX - st.x;
            const float troopDz = targetZ - st.z;
            const float score = troopDx * troopDx + troopDz * troopDz + 0.2f * (campDx * campDx + campDz * campDz);
            if (!found || score < bestScore) {
                found = true;
                bestScore = score;
                bestRoute = route;
                bestX = targetX;
                bestZ = targetZ;
            }
        }
    }

    if (!found) return false;

    troop->setCampMarchRally(bestX, bestZ);
    troop->setNavigationPath(bestRoute);
    return troop->moveToNextNavigationWaypoint(speed, moveAnimId, finalAnimId);
}
}

bool Troop::findBestSpawnPosition(Game& game, float campX, float campZ, int troopCountAtCamp, float& outX, float& outZ) {
    constexpr float kPi = 3.14159265f;
    constexpr float kGoldenAngle = 2.39996323f;

    outX = campX;
    outZ = campZ;

    for (int ring = 0; ring < 10; ++ring) {
        const float radius = 6.0f + static_cast<float>(ring) * 1.25f;
        const int samples = 18 + ring * 4;
        for (int i = 0; i < samples; ++i) {
            const int slot = troopCountAtCamp + i;
            const float angle = static_cast<float>(slot) * kGoldenAngle +
                                (static_cast<float>(ring) * kPi / static_cast<float>(samples));
            float candidateX = campX + std::cos(angle) * radius;
            float candidateZ = campZ + std::sin(angle) * radius;
            game.snapPositionToLand(candidateX, candidateZ);
            if (game::troop_utils::isTroopSpawnPositionClear(game, game.getEntities(), candidateX, candidateZ, 0.95f)) {
                outX = candidateX;
                outZ = candidateZ;
                return true;
            }
        }
    }

    for (int ring = 0; ring < 24; ++ring) {
        const float radius = 18.0f + static_cast<float>(ring) * 1.5f;
        constexpr int samples = 48;
        for (int i = 0; i < samples; ++i) {
            const int slot = troopCountAtCamp + i;
            const float angle = static_cast<float>(slot) * kGoldenAngle +
                                (static_cast<float>(ring) * kPi / static_cast<float>(samples));
            float candidateX = campX + std::cos(angle) * radius;
            float candidateZ = campZ + std::sin(angle) * radius;
            game.snapPositionToLand(candidateX, candidateZ);
            if (game::troop_utils::isTroopSpawnPositionClear(game, game.getEntities(), candidateX, candidateZ, 0.55f)) {
                outX = candidateX;
                outZ = candidateZ;
                return true;
            }
        }
    }

    return false;
}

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
    seekPathCooldown_ = static_cast<float>(rand() % 300) / 1000.0f;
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

void Troop::onTick(float dt) {
    Entity::onTick(dt);
}

void Troop::onTick(Game& game, float dt, const CombatCallbacks& cb) {
    if (!isAlive()) return;

    // tick des buffs
    tickBuff(dt);
    if (seekPathCooldown_ > 0.0f) seekPathCooldown_ -= dt;

    if (pendingDestinationCampId != -1 && marchRallyActive_) {
        Camp* destinationCamp = game.getCampById(pendingDestinationCampId);
        if (destinationCamp) {
            const bool isPort = destinationCamp->getKind() == Camp::Kind::Port;
            constexpr float kPortArrivalSq = 18.0f * 18.0f;
            constexpr float kCampArrivalSq = kCampCaptureArrivalSq;
            const float arrivalSq = isPort ? kPortArrivalSq : kCampArrivalSq;
            const float dx = destinationCamp->getX() - state.x;
            const float dz = destinationCamp->getZ() - state.z;
            const float rdx = pendingCampRallyX - state.x;
            const float rdz = pendingCampRallyZ - state.z;
            if (dx * dx + dz * dz <= arrivalSq || rdx * rdx + rdz * rdz <= kCampRallyArrivalSq) {
                stopMovement();
                const int destCamp = pendingDestinationCampId;
                pendingDestinationCampId = -1;
                marchRallyActive_ = false;
                clearNavigationPath();
                if (arriveCallback) {
                    arriveCallback(this, destCamp);
                }
                return;
            }
        }
    }

    if (ownerId == 0) {
        if (state.velX != 0.0f || state.velZ != 0.0f || !navigationPath_.empty() || pendingDestinationCampId != -1) {
            freezeAt(state.x, state.y, state.z);
            setMoveOrderAnchor(state.x, state.z);
        }
        int oldAnim = state.animId;
        setAnimId(getAnimIdle());
        if (state.animId != oldAnim && cb.onAnimChanged) {
            cb.onAnimChanged(this);
        }
        return;
    }

    bool hasActiveMoveOrder = false;

    auto startNavigationTo = [&](float targetX, float targetZ) {
        return startTroopNavigationTo(this, game, targetX, targetZ, getWalkSpeed(), getAnimRun(), getAnimIdle());
    };

    auto monitorNavigationProgress = [&](float targetX, float targetZ) {
        if (state.velX == 0.0f && state.velZ == 0.0f) {
            navLastDistanceSq_ = -1.0f;
            navStuckTime_ = 0.0f;
            return;
        }

        const float destDx = state.destX - navProgressDestX_;
        const float destDz = state.destZ - navProgressDestZ_;
        if (destDx * destDx + destDz * destDz > 0.2f * 0.2f) {
            navProgressDestX_ = state.destX;
            navProgressDestZ_ = state.destZ;
            navLastDistanceSq_ = -1.0f;
            navStuckTime_ = 0.0f;
        }

        const float dx = state.destX - state.x;
        const float dz = state.destZ - state.z;
        const float distSq = dx * dx + dz * dz;
        if (navLastDistanceSq_ < 0.0f || distSq < navLastDistanceSq_ - 0.03f) {
            navLastDistanceSq_ = distSq;
            navStuckTime_ = 0.0f;
            navReroutes_ = 0; // on avance : reset le compteur d'oscillation
            return;
        }

        navStuckTime_ += dt;
        if (navStuckTime_ < 0.9f) return;

        freezeAt(state.x, state.y, state.z);
        clearNavigationPath();

        // Détection d'oscillation : après 3 recalculs consécutifs sans avancer,
        // forcer un mouvement en ligne droite vers la cible.
        // resolveTroopStaticCollisions() gère les obstacles physiques frame par frame.
        navReroutes_++;
        if (navReroutes_ >= 3) {
            navReroutes_ = 0;
            const float ddx = targetX - state.x;
            const float ddz = targetZ - state.z;
            const float ddist = std::sqrt(ddx * ddx + ddz * ddz);
            if (ddist > 0.5f) {
                moveTo(targetX, targetZ, getWalkSpeed(), getAnimRun(), getAnimIdle());
            }
            patrolPause_ = 0.0f;
            return;
        }

        Camp* destinationCamp = pendingDestinationCampId != -1 ? game.getCampById(pendingDestinationCampId) : nullptr;
        bool startedRoute = startNavigationTo(targetX, targetZ);
        if (!startedRoute && destinationCamp && destinationCamp->getKind() != Camp::Kind::Port) {
            startedRoute = startAlternateCampNavigation(this, game, destinationCamp, getWalkSpeed(), getAnimRun(), getAnimIdle());
        }
        patrolPause_ = startedRoute ? 0.0f : 0.5f;
    };

    if (pendingDestinationCampId == -1 && !navigationPath_.empty()) {
        hasActiveMoveOrder = true;
        if (state.velX == 0.0f && state.velZ == 0.0f) {
            moveToNextNavigationWaypoint(getWalkSpeed(), getAnimRun(), getAnimIdle());
        }
    }

    if (pendingDestinationCampId != -1 && marchRallyActive_) {
        const float rdx = pendingCampRallyX - state.x;
        const float rdz = pendingCampRallyZ - state.z;
        const float distRallySq = rdx * rdx + rdz * rdz;

        if (distRallySq > kCampRallyArrivalSq) {
            hasActiveMoveOrder = true;
            if (state.velX == 0.0f && state.velZ == 0.0f) {
                if (patrolPause_ > 0.0f) {
                    patrolPause_ -= dt;
                } else if (!moveToNextNavigationWaypoint(getWalkSpeed(), getAnimRun(), getAnimIdle())) {
                    Camp* destinationCamp = game.getCampById(pendingDestinationCampId);
                    bool startedRoute = startNavigationTo(pendingCampRallyX, pendingCampRallyZ);
                    if (!startedRoute && destinationCamp && destinationCamp->getKind() != Camp::Kind::Port) {
                        startedRoute = startAlternateCampNavigation(this, game, destinationCamp, getWalkSpeed(), getAnimRun(), getAnimIdle());
                    }
                    if (!startedRoute) {
                        state.velX = 0.0f;
                        state.velZ = 0.0f;
                        state.destX = state.x;
                        state.destZ = state.z;
                        patrolPause_ = 0.5f;
                    } else {
                        patrolPause_ = 0.0f;
                    }
                }
            }
        }
    }

    if (pendingDestinationCampId == -1 && campId == -1 && navigationPath_.empty()) {
        constexpr float kOrderArriveSq = 1.0f * 1.0f;
        const float dx = spawnX - state.x;
        const float dz = spawnZ - state.z;
        if (dx * dx + dz * dz > kOrderArriveSq) {
            hasActiveMoveOrder = true;
            if (state.velX == 0.0f && state.velZ == 0.0f) {
                if (patrolPause_ > 0.0f) {
                    patrolPause_ -= dt;
                } else {
                    const bool startedRoute = startNavigationTo(spawnX, spawnZ);
                    if (startedRoute) {
                        patrolPause_ = 0.0f;
                    } else {
                        patrolPause_ = 0.5f;
                    }
                }
            }
        }
    }

    if (pendingDestinationCampId != -1 && marchRallyActive_) {
        const float dx = pendingCampRallyX - state.x;
        const float dz = pendingCampRallyZ - state.z;
        if (dx * dx + dz * dz > kCampRallyArrivalSq) {
            monitorNavigationProgress(pendingCampRallyX, pendingCampRallyZ);
        }
    } else if (pendingDestinationCampId == -1 && campId == -1) {
        constexpr float kOrderArriveSq = 1.0f * 1.0f;
        const float dx = spawnX - state.x;
        const float dz = spawnZ - state.z;
        if (dx * dx + dz * dz > kOrderArriveSq) {
            monitorNavigationProgress(spawnX, spawnZ);
        }
    }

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
        // Freeze the troop immediately so they don't slide during attack/healing animation
        freezeAt(state.x, state.y, state.z);

        if (!anims.empty()) {
            setAnimId(anims.back());
            if (cb.onAnimChanged) cb.onAnimChanged(this);
        }

        const float hs = hitSpeed * getHitSpeedMultiplier();
        const float interval = (hs > 0.0f) ? (1.0f / hs) : 9999.0f;
        attackCooldown = interval;
    } else {
        if (ownerId == 0) {
            resetPatrolState();
        } else if (pendingDestinationCampId != -1 && marchRallyActive_) {
            Troop* enemy = findNearestEnemy(game, getCombatSeekRadius());
            if (enemy) {
                resetPatrolState();
                seekNearestEnemy(game, enemy);
            }
        } else if (!hasActiveMoveOrder && pendingDestinationCampId == -1) {
            Troop* enemy = findNearestEnemy(game, getCombatSeekRadius());
            if (enemy) {
                resetPatrolState();
                seekNearestEnemy(game, enemy);
            } else if (campId != -1) {
                resetPatrolState();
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
        seekPathCooldown_ = 0.0f;
    } else if (seekPathCooldown_ <= 0.0f) {
        float tx = target->getState().x - (dx / dist) * stopDist;
        float tz = target->getState().z - (dz / dist) * stopDist;
        if (startTroopNavigationTo(this, game, tx, tz, getWalkSpeed(), getAnimRun(), getAnimIdle())) {
            seekPathCooldown_ = 0.20f + static_cast<float>(rand() % 400) / 1000.0f;
        } else {
            state.velX = 0.0f;
            state.velZ = 0.0f;
            state.destX = state.x;
            state.destZ = state.z;
        }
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
        if (!game::troop_utils::isTroopSpawnPositionClear(game, game.getEntities(), tx, tz, 0.45f)) continue;

        if (startTroopNavigationTo(this, game, tx, tz, getWalkSpeed(), getAnimWalk(), getAnimIdle())) {
            patrolMoving_ = true;
            return;
        }
    }

    patrolPause_ = 1.0f;
}
