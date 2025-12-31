#ifndef FIGHTER_HPP
#define FIGHTER_HPP

#include "../game/Entity.hpp"

class Fighter : public Entity {
private:
    float waypointA[2];
    float waypointB[2];
    bool targetingA = true;
    float idleTimer = 0.0f;
    float moveSpeed;
    
    void startMove();

public:
    Fighter(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = 0);
    void onTick(float dt) override;
};

#endif
