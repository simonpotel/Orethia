#ifndef ANIMAL_HPP
#define ANIMAL_HPP

#include "game/entities/Entity.hpp"

// animal qui se déplace aléatoirement (vache, cerf, taureau)
class Animal : public Entity {
public:
    Animal(int id, float x, float y, float z,
           float rotX, float rotY, float rotZ, float scale,
           int animId, const std::string& modelPath);
    
    void startRandomPatrol(float centerX, float centerZ, float radius);
    void onTick(float dt) override;

private:
    float homeX = 0.0f, homeZ = 0.0f;
    float patrolRadius = 100.0f;
    float waitTime = 0.0f;
    bool patrolActive = false;

    static constexpr float WALK_SPEED = 4.0f;
    static constexpr float RUN_SPEED = 12.0f;
    static constexpr float WAIT_DURATION = 4.0f;
    
    static constexpr int ANIM_EATING = 3;
    static constexpr int ANIM_GALLOP = 4;
    static constexpr int ANIM_GALLOP_JUMP = 5;
    static constexpr int ANIM_WALK = 9;
    static constexpr int ANIM_IDLE_HEADLOW = 10;
    static constexpr int ANIM_IDLE_2 = 11;
    static constexpr int ANIM_IDLE_3 = 12;
};

#endif
