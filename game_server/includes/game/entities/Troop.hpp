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

    // formation : à la création la troupe "se forme" pendant buildTime secondes.
    // Tant qu'elle n'est pas formée elle reste figée au camp, ne peut être ni
    // déplacée/envoyée ni agir (laisse au client le temps de charger son modèle).
    bool isFormed() const { return formationTime_ <= 0.0f; }
    float getFormationTime() const { return formationTime_; }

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

    // true quand la troupe force son passage vers son but : Game saute alors les
    // passes de collision/séparation pour elle (elle traverse les obstacles).
    bool isNavForceThrough() const { return navForceThrough_; }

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

    // --- navigation unifiée ---
    std::vector<std::pair<float, float>> navigationPath_;
    size_t navigationPathIndex_ = 0;
    float repathCooldown_ = 0.0f;     // throttle des recalculs d'A* (anti-spam)
    float navStuckTime_ = 0.0f;       // temps sans progresser vers le waypoint courant
    float navLastWpDistSq_ = -1.0f;   // distance réelle (position monde) au waypoint courant
    bool  navForcing_ = false;        // mode "forcer" : pas de chemin, on pousse en direct
    // marche-camp : meilleure (plus petite) distance² au rally atteinte + temps sans
    // l'améliorer → permet de "rejoindre au plus près" quand le rally est borné par
    // une structure et reste physiquement inatteignable.
    float navMarchBestDistSq_ = -1.0f;
    float navMarchStuckTime_ = 0.0f;
    // forçage à travers : si la position RÉELLE ne progresse plus (figée OU qui
    // oscille sur place, repoussée par les collisions) alors qu'un but est actif,
    // on pousse droit vers le but en IGNORANT les collisions/séparation jusqu'à
    // l'atteindre. navForceThrough_ est lu par Game pour sauter ces passes.
    float navCheckpointX_ = 0.0f;
    float navCheckpointZ_ = 0.0f;
    float navCheckpointTime_ = 0.0f;  // temps écoulé depuis le dernier checkpoint
    float navNoProgressTime_ = 0.0f;  // temps cumulé sans progrès net réel
    bool  navForceThrough_ = false;
    float navForceThroughTime_ = 0.0f;

    float attackCooldown = 0.0f;
    float formationTime_ = 0.0f;   // temps de formation restant (figée tant que > 0)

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
    // remet à zéro le suivi de progrès réel + le mode forçage (à l'émission d'un
    // nouvel ordre seulement, surtout PAS à chaque recalcul de chemin).
    void resetForceThroughTracking();

    // navigation unifiée : une seule destination active, un seul chemin suivi.
    // resolveNavGoal renseigne le point à atteindre (marche-camp > ordre de move /
    // retour au spawn) ; retourne false si rien à faire (troupe arrivée ou libre
    // pour le combat/patrouille). L'arrivée à un camp est gérée en amont du tick.
    bool resolveNavGoal(Game& game, float& goalX, float& goalZ);
    // avance d'un tick vers (goalX,goalZ) : suit le chemin, recalcule sur cooldown,
    // et force le déplacement direct si bloqué (la collision fait glisser).
    void advanceNavigation(Game& game, float dt, float goalX, float goalZ);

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
