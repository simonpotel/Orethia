#ifndef BASIC_HPP
#define BASIC_HPP

#include "game/camps/Camp.hpp"
#include <cstdint>
#include <functional>

class Basic : public Camp {
public:

    Basic(Game& game, float x, float y, float z, uint8_t centerTileRotation);

    void initialize() override;
    void onTick(float deltaTime, const std::vector<Troop*>& troops) override;
    float getRecruitmentCooldownDuration() const override;

    void onInteract(int actionType, int troopType = 0) override;

private:
    uint8_t centerTileRotation = 0;
    int arbaletEntityId = -1;
    float attackCooldown = 0.0f;
};

#endif
