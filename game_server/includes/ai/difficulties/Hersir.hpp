#ifndef AI_HERSIR_HPP
#define AI_HERSIR_HPP

#include "ai/Strategy.hpp"

namespace ai {

class Hersir : public Strategy {
public:
    void think(Game& game, int playerId) const override;
    float thinkCooldown(int playerId) const override;
};

} // namespace ai

#endif
