#ifndef ADVENTURER_HPP
#define ADVENTURER_HPP

#include "game/Entity.hpp"

class Adventurer : public Entity {
public:
    Adventurer(int id, float x, float y, float z,
               float rotX, float rotY, float rotZ, float scale,
               int animId, const std::string& modelPath);
    
    void setPatrolPoints(float x1, float z1, float x2, float z2);
    void onTick(float dt) override;

private:
    float patrolAX = 0.0f, patrolAZ = 0.0f;
    float patrolBX = 0.0f, patrolBZ = 0.0f;
    bool goingToB = true;
    float waitTime = 0.0f;
    static constexpr float WAIT_DURATION = 2.0f;
    static constexpr float MOVE_SPEED = 2.0f;
    static constexpr int ANIM_IDLE = 4;
    static constexpr int ANIM_WALK = 22;
};

#endif
