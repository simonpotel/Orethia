#ifndef CHARACTER_HPP
#define CHARACTER_HPP

#include "game/Entity.hpp"

class Character : public Entity {
public:
    Character(int id, float x, float y, float z,
               float rotX, float rotY, float rotZ, float scale,
               int animId, const std::string& modelPath);
    
    void setPatrolPoints(float x1, float z1, float x2, float z2);
    void startRandomPatrol(float centerX, float centerZ, float radius);
    void onTick(float dt) override;

private:
    float patrolAX = 0.0f, patrolAZ = 0.0f;
    float patrolBX = 0.0f, patrolBZ = 0.0f;
    bool goingToB = true;
    
    float homeX = 0.0f, homeZ = 0.0f;
    float patrolRadius = 0.0f;
    bool isRandomPatrol = false;

    float waitTime = 0.0f;
    static constexpr float WAIT_DURATION = 3.0f;
    static constexpr float MOVE_SPEED = 3.0f;
    static constexpr float RUN_SPEED = 8.0f;
    
    static constexpr int ANIM_IDLE = 4;
    static constexpr int ANIM_INTERACT = 10;
    static constexpr int ANIM_ROLL = 15;
    static constexpr int ANIM_RUN = 16;
    static constexpr int ANIM_WALK = 22;
};

#endif
