#ifndef HORSE_HPP
#define HORSE_HPP

#include "../game/Entity.hpp"

class Horse : public Entity {
private:
    float waypointA[2];
    float waypointB[2];
    bool targetingA = true;
    float idleTimer = 0.0f;
    float moveSpeed;
    
    void startMove();

public:
    Horse(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = 12);
    void onTick(float dt) override;
};

#endif
