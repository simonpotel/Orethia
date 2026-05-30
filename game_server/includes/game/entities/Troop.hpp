#ifndef TROOP_HPP
#define TROOP_HPP

#include "game/entities/Entity.hpp"
#include <cstddef>
#include <string>
#include <functional>
#include <utility>
#include <vector>

class Game;

// types de troupes disponibles
enum class TroopType : int {
    VIKING = 0,
    SUPPORT = 1,
    HEALER = 2,
    ARCHER = 3,
    TANK = 4,
    ANTI_ARMOR = 5,
    MORTER = 6
};

// troupe = entité avec des stats de combat (prix, hp, dégâts, etc.)
class Troop : public Entity {
public:
    Troop(int id, float x, float y, float z,
          const std::string& modelPath, TroopType type,
          int price, int hp, int damage, float hitSpeed,
          float buildTime, float walkSpeed, float range,
          float scale = DEFAULT_SCALE);

    virtual ~Troop() = default;

    // getters
    TroopType getTroopType() const { return troopType; }
    int getCampId() const { return campId; }
    int getOwnerId() const { return ownerId; }
    int getGroupId() const { return groupId; }
    int getPrice() const { return price; }
    int getHp() const { return hp; }
    int getMaxHp() const { return maxHp; }
    int getDamage() const { return damage; }
    float getHitSpeed() const { return hitSpeed; }
    float getBuildTime() const { return buildTime; }
    float getWalkSpeed() const { return walkSpeed * walkSpeedMultiplier; }
    float getRange() const { return range; }
    /// portée effective pour détecter / frapper (marge vs collision + mêlée si range=0)
    float hitRadius() const;

    // setter pour rattacher la troupe à un camp
    void setCampId(int id) { campId = id; }
    void setOwnerId(int id) { ownerId = id; }
    void setGroupId(int id) { groupId = id; }

    // setters avec validation
    void setHp(int value);
    void setDamage(int value);
    void setHitSpeed(float value);
    void setWalkSpeed(float value);
    void setRange(float value);

    // vérifie si la troupe est en vie
    bool isAlive() const { return hp > 0; }

    // index d'animation par défaut, surchargé par chaque type de troupe
    virtual int getAnimIdle() const { return 0; }
    virtual int getAnimWalk() const { return 1; }
    virtual int getAnimRun() const { return 2; }
    virtual int getAnimDeath() const { return -1; }

    void onTick(float dt) override;

    struct CombatCallbacks {
        std::function<void(Troop* troop)> onHpChanged;      // diffusion du changement de hp
        std::function<void(Troop* troop)> onKilled;         // suppression + diffusion des suppressions
        std::function<void(Troop* troop)> onAnimChanged;    // diffusion de la mise à jour de l'entité (animId)
    };

    // tick combat/comportement de la troupe (attaque/soin/buff, etc.)
    // appelé par Game après le tick de mouvement.
    void onTick(Game& game, float dt, const CombatCallbacks& cb);

    using ArriveCallback = std::function<void(Troop* troop, int campId)>;
    void setArriveCallback(ArriveCallback cb) { arriveCallback = cb; }
    void clearArriveCallback() { arriveCallback = nullptr; }

    void setPendingDestinationCamp(int campId);
    int getPendingDestinationCamp() const { return pendingDestinationCampId; }
    void setCampMarchRally(float rallyX, float rallyZ);
    void setPatrolAnchor(float x, float z);
    void setMoveOrderAnchor(float x, float z);
    void setNavigationPath(const std::vector<std::pair<float, float>>& path);
    void clearNavigationPath();
    bool moveToNextNavigationWaypoint(float speed, int moveAnimId, int finalAnimId);

    float getCombatSeekRadius() const;
    static bool findBestSpawnPosition(Game& game, float campX, float campZ, int troopCountAtCamp, float& outX, float& outZ);

protected:
    TroopType troopType;
    int campId = -1; // -1 = pas de camp
    int ownerId = 0; // 0 = neutre / non assigné
    int groupId = -1; // -1 = pas de groupe / non assigné
    int price;
    int hp;
    int maxHp;
    int damage;
    float hitSpeed;
    float buildTime;
    float walkSpeed;
    float range;

    // système de patrouille commun à toutes les troupes
    float spawnX = 0.0f, spawnZ = 0.0f;
    float patrolRadius = 10.0f;
    float waitTime = 0.0f;
    bool patrolMoving_ = false;
    float patrolPause_ = 0.f;
    float seekPathCooldown_ = 0.0f;

    static constexpr float WAIT_DURATION = 3.0f;
    static constexpr float DEFAULT_SCALE = 1.0f;

    int pendingDestinationCampId = -1;
    float pendingCampRallyX = 0.f;
    float pendingCampRallyZ = 0.f;
    bool marchRallyActive_ = false;
    ArriveCallback arriveCallback;
    std::vector<std::pair<float, float>> navigationPath_;
    size_t navigationPathIndex_ = 0;
    float navProgressDestX_ = 0.0f;
    float navProgressDestZ_ = 0.0f;
    float navLastDistanceSq_ = -1.0f;
    float navStuckTime_ = 0.0f;
    int   navReroutes_ = 0;       // nb de recalculs consécutifs sans progress → détection oscillation

    float attackCooldown = 0.0f;

public:
    float getAttackCooldown() const { return attackCooldown; }
    void setAttackCooldown(float value) { attackCooldown = value; }

    float getDamageMultiplier() const { return damageMultiplier; }
    float getHitSpeedMultiplier() const { return hitSpeedMultiplier; }
    void applyBuff(float dmgMult, float hsMult, float duration, float moveMult = 1.0f) {
        damageMultiplier = dmgMult;
        hitSpeedMultiplier = hsMult;
        walkSpeedMultiplier = moveMult;
        buffTimeRemaining = duration;
    }
    void tickBuff(float dt) {
        if (buffTimeRemaining <= 0.0f) return;
        buffTimeRemaining -= dt;
        if (buffTimeRemaining <= 0.0f) {
            buffTimeRemaining = 0.0f;
            damageMultiplier = 1.0f;
            hitSpeedMultiplier = 1.0f;
            walkSpeedMultiplier = 1.0f;
        }
    }

    Troop* findNearestEnemy(Game& game, float searchRadius) const;
    void seekNearestEnemy(Game& game, Troop* knownTarget = nullptr);

    float damageMultiplier = 1.0f;
    float hitSpeedMultiplier = 1.0f;
    float walkSpeedMultiplier = 1.0f;
    float buffTimeRemaining = 0.0f;

protected:
    void resetPatrolState();
    void wanderNearCamp(Game& game, float dt);

    // actions spécifiques à la troupe (attaque/soin/buff, etc.).
    // poussez toutes les animations d'action dans outAnimIds (peut être multiple).
    // retourne true si au moins une action a été effectuée (démarre le cooldown).
    virtual bool performCombatActions(
        Game& game,
        float dt,
        const CombatCallbacks& cb,
        std::vector<int>& outAnimIds
    ) = 0;
};

#endif
