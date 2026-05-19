#ifndef AI_DRENGR_HPP
#define AI_DRENGR_HPP

#include "ai/Strategy.hpp"

namespace ai {

class Drengr : public Strategy {
public:
    void think(Game& game, int playerId) const override;
    float thinkCooldown(int playerId) const override;
};

} // namespace ai

#endif
