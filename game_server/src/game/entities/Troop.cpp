#include "game/entities/Troop.hpp"
#include "game/core/Game.hpp"
#include "game/camps/Camp.hpp"
#include "game/collision/HitboxData.hpp"
#include "game/utils/TroopGameUtils.hpp"
#include <cmath>
#include <cstdlib>
#include <cstdio>
#include <algorithm>
#include <unordered_map>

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
            const float rallyDistSq = rdx * rdx + rdz * rdz;

            // Arrivée normale : dans le rayon du camp, ou tout près du point de rally.
            bool arrived = (dx * dx + dz * dz <= arrivalSq) || (rallyDistSq <= kCampRallyArrivalSq);

            // Arrivée "au plus près" : si la troupe ne parvient plus à se rapprocher
            // de son rally alors qu'elle en est déjà proche (structure qui borde le
            // camp et rend le point physiquement inatteignable), elle rejoint sur
            // place. On suit la MEILLEURE distance atteinte (insensible aux oscillations
            // de poussée/collision). Remplace l'ancienne recherche coûteuse d'approche.
            if (!arrived) {
                constexpr float kMarchGiveUpRallySq = 8.0f * 8.0f;
                constexpr float kMarchStuckArriveTime = 1.2f;
                constexpr float kMarchProgressEps = 0.25f;
                if (navMarchBestDistSq_ < 0.0f || rallyDistSq < navMarchBestDistSq_ - kMarchProgressEps) {
                    navMarchBestDistSq_ = rallyDistSq;
                    navMarchStuckTime_ = 0.0f;
                } else {
                    navMarchStuckTime_ += dt;
                }
                if (rallyDistSq <= kMarchGiveUpRallySq && navMarchStuckTime_ >= kMarchStuckArriveTime) {
                    arrived = true;
                }
            }

            if (arrived) {
                stopMovement();
                const int destCamp = pendingDestinationCampId;
                pendingDestinationCampId = -1;
                marchRallyActive_ = false;
                clearNavigationPath();
                navMarchBestDistSq_ = -1.0f;
                navMarchStuckTime_ = 0.0f;
                resetForceThroughTracking();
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

    // navigation unifiée : un seul but actif, un seul chemin suivi, un seul
    // helper pour avancer/recalculer/forcer. (Voir resolveNavGoal/advanceNavigation.)
    float goalX = 0.0f;
    float goalZ = 0.0f;
    bool hasNavGoal = resolveNavGoal(game, goalX, goalZ);
    if (hasNavGoal) {
        hasActiveMoveOrder = true;
        advanceNavigation(game, dt, goalX, goalZ);
    }

    // [DEBUG TEMPORAIRE] trace des troupes en ordre de déplacement (~toutes les 0.5s)
    if (hasNavGoal) {
        static std::unordered_map<int, float> dbgAccum;
        float& acc = dbgAccum[getId()];
        acc += dt;
        if (acc >= 0.5f) {
            acc = 0.0f;
            const float dGoal = std::sqrt((goalX - state.x) * (goalX - state.x) + (goalZ - state.z) * (goalZ - state.z));
            const float vel = std::sqrt(state.velX * state.velX + state.velZ * state.velZ);
            fprintf(stderr,
                "[NAV] id=%d pos=(%.1f,%.1f) goal=(%.1f,%.1f) dGoal=%.1f vel=%.2f path=%zu/%zu force=%d noProg=%.2f forceT=%.2f\n",
                getId(), state.x, state.z, goalX, goalZ, dGoal, vel,
                navigationPathIndex_, navigationPath_.size(), navForceThrough_ ? 1 : 0,
                navNoProgressTime_, navForceThroughTime_);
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
        // en combat la troupe est occupée, pas "bloquée" : on annule tout forçage.
        resetForceThroughTracking();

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

bool Troop::resolveNavGoal(Game& game, float& goalX, float& goalZ) {
    (void)game;
    // 1. marche vers un camp : on chemine vers le point de rally d'approche.
    //    (l'arrivée au camp est gérée en amont du tick, avec le callback.)
    if (pendingDestinationCampId != -1 && marchRallyActive_) {
        const float dx = pendingCampRallyX - state.x;
        const float dz = pendingCampRallyZ - state.z;
        if (dx * dx + dz * dz <= kCampRallyArrivalSq) return false;
        goalX = pendingCampRallyX;
        goalZ = pendingCampRallyZ;
        return true;
    }

    // 2. ordre de déplacement / retour à l'ancre (même but : spawnX/Z).
    if (pendingDestinationCampId == -1 && campId == -1) {
        constexpr float kOrderArriveSq = 1.0f * 1.0f;
        const float dx = spawnX - state.x;
        const float dz = spawnZ - state.z;
        if (dx * dx + dz * dz <= kOrderArriveSq) return false; // arrivée : libre
        goalX = spawnX;
        goalZ = spawnZ;
        return true;
    }

    return false;
}

void Troop::advanceNavigation(Game& game, float dt, float goalX, float goalZ) {
    constexpr float kRepathCooldown = 0.75f; // throttle dur des recalculs d'A*
    constexpr float kStuckTime = 1.0f;        // temps sans progresser avant réaction
    constexpr float kProgressEps = 0.05f;     // progrès min (m²) pour rester "en mouvement"
    // forçage à travers : si la position RÉELLE ne progresse plus (figée ou qui
    // oscille sur place) sur une fenêtre, on pousse droit vers le but en ignorant
    // les collisions (Game lit isNavForceThrough()).
    constexpr float kCheckpointInterval = 0.6f;        // fenêtre de mesure du progrès réel
    constexpr float kNetProgressSq = 0.8f * 0.8f;      // déplacement net min sur la fenêtre
    constexpr float kNoProgressTrigger = 1.0f;         // temps cumulé sans progrès → forçage
    constexpr float kForceArriveSq = 1.0f * 1.0f;      // but considéré atteint en forçage
    constexpr float kForceMaxTime = 4.0f;              // sécurité : durée max d'un forçage

    if (repathCooldown_ > 0.0f) repathCooldown_ -= dt;

    // --- mode forçage actif : pousse droit vers le but, collisions ignorées ---
    if (navForceThrough_) {
        navForceThroughTime_ += dt;
        const float gdx = goalX - state.x;
        const float gdz = goalZ - state.z;
        if (gdx * gdx + gdz * gdz <= kForceArriveSq || navForceThroughTime_ >= kForceMaxTime) {
            navForceThrough_ = false;
            navForceThroughTime_ = 0.0f;
            navNoProgressTime_ = 0.0f;
            navCheckpointX_ = state.x;
            navCheckpointZ_ = state.z;
            navCheckpointTime_ = 0.0f;
            navForcing_ = false;
            clearNavigationPath();   // repart proprement depuis la nouvelle position
            stopMovement();
            return;
        }
        moveTo(goalX, goalZ, getWalkSpeed(), getAnimRun(), getAnimIdle());
        return;
    }

    // --- mesure du progrès RÉEL par fenêtre (insensible aux oscillations de poussée) ---
    navCheckpointTime_ += dt;
    if (navCheckpointTime_ >= kCheckpointInterval) {
        const float netDx = state.x - navCheckpointX_;
        const float netDz = state.z - navCheckpointZ_;
        if (netDx * netDx + netDz * netDz < kNetProgressSq) {
            navNoProgressTime_ += navCheckpointTime_;
            if (navNoProgressTime_ >= kNoProgressTrigger) {
                // bloquée pour de bon : on force le passage vers le but.
                navForceThrough_ = true;
                navForceThroughTime_ = 0.0f;
                navNoProgressTime_ = 0.0f;
                moveTo(goalX, goalZ, getWalkSpeed(), getAnimRun(), getAnimIdle());
                navCheckpointX_ = state.x;
                navCheckpointZ_ = state.z;
                navCheckpointTime_ = 0.0f;
                return;
            }
        } else {
            navNoProgressTime_ = 0.0f; // progrès net réel : tout va bien
        }
        navCheckpointX_ = state.x;
        navCheckpointZ_ = state.z;
        navCheckpointTime_ = 0.0f;
    }

    const bool moving = (state.velX != 0.0f || state.velZ != 0.0f);

    // 1. suit le chemin courant : si arrêtée, passe au prochain waypoint.
    if (!navigationPath_.empty()) {
        if (!moving) {
            moveToNextNavigationWaypoint(getWalkSpeed(), getAnimRun(), getAnimIdle());
        }
    } else if (!moving && !navForcing_) {
        // 2. pas de chemin et à l'arrêt : (re)calcule un chemin sur cooldown.
        if (repathCooldown_ <= 0.0f) {
            repathCooldown_ = kRepathCooldown;
            if (!startTroopNavigationTo(this, game, goalX, goalZ, getWalkSpeed(), getAnimRun(), getAnimIdle())) {
                // échec : on force le cap direct, la collision fera glisser.
                navForcing_ = true;
                moveTo(goalX, goalZ, getWalkSpeed(), getAnimRun(), getAnimIdle());
            }
        }
    }

    // 3. détection de blocage par delta de position RÉEL vers le waypoint courant.
    //    (Insensible aux poussées de séparation/collision qui écrasent state.dest.)
    float wpX = goalX;
    float wpZ = goalZ;
    if (!navigationPath_.empty() && navigationPathIndex_ < navigationPath_.size()) {
        wpX = navigationPath_[navigationPathIndex_].first;
        wpZ = navigationPath_[navigationPathIndex_].second;
    }
    const float dx = wpX - state.x;
    const float dz = wpZ - state.z;
    const float distSq = dx * dx + dz * dz;

    if (navLastWpDistSq_ < 0.0f || distSq < navLastWpDistSq_ - kProgressEps) {
        navLastWpDistSq_ = distSq;
        navStuckTime_ = 0.0f;
        navForcing_ = false; // on progresse : sort du mode forcer
        return;
    }

    navStuckTime_ += dt;
    if (navStuckTime_ < kStuckTime) return;

    // Bloquée : recalcule un chemin si le cooldown le permet, sinon FORCE le cap
    // direct vers le but sans freeze (pas de cycle freeze→reroute → fini les
    // allers-retours ; la séparation/collision fait glisser le long des obstacles).
    navStuckTime_ = 0.0f;
    navLastWpDistSq_ = -1.0f;
    if (repathCooldown_ <= 0.0f) {
        repathCooldown_ = kRepathCooldown;
        clearNavigationPath();
        if (startTroopNavigationTo(this, game, goalX, goalZ, getWalkSpeed(), getAnimRun(), getAnimIdle())) {
            navForcing_ = false;
            return;
        }
    }
    navForcing_ = true;
    const float gdx = goalX - state.x;
    const float gdz = goalZ - state.z;
    if (gdx * gdx + gdz * gdz > 0.5f * 0.5f) {
        moveTo(goalX, goalZ, getWalkSpeed(), getAnimRun(), getAnimIdle());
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
