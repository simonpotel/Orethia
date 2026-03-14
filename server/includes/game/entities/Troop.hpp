#ifndef TROOP_HPP
#define TROOP_HPP

#include "game/entities/Entity.hpp"
#include <string>

// types de troupes disponibles
enum class TroopType : int {
    VIKING = 0,
    SUPPORT = 1,
    HEALER = 2,
    RANGE = 3,
    HEAVY = 4,
    ANTI_ARMOR = 5,
    MORTAR = 6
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
    int getPrice() const { return price; }
    int getHp() const { return hp; }
    int getMaxHp() const { return maxHp; }
    int getDamage() const { return damage; }
    float getHitSpeed() const { return hitSpeed; }
    float getBuildTime() const { return buildTime; }
    float getWalkSpeed() const { return walkSpeed; }
    float getRange() const { return range; }

    // setter pour rattacher la troupe à un camp
    void setCampId(int id) { campId = id; }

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

    void onTick(float dt) override;

protected:
    TroopType troopType;
    int campId = -1; // -1 = pas de camp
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

    static constexpr float WAIT_DURATION = 3.0f;
    static constexpr float DEFAULT_SCALE = 6.4f;
};

#endif
