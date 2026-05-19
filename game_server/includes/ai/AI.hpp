#ifndef AI_AI_HPP
#define AI_AI_HPP

#include <vector>
#include <cstddef>
#include <memory>

#include "ai/Strategy.hpp"

class Game;

namespace ai {

class AI {
public:
    AI(int configuredCount, int difficulty);

    void registerPlayers(Game& game);
    void tick(Game& game, float deltaTime);

private:
    struct ControllerState {
        int playerId = 0;
        float thinkCooldown = 0.0f;
    };

    int configuredCount = 0;
    std::unique_ptr<Strategy> strategy;
    std::vector<ControllerState> controllers;

    static const char* makePseudo(std::size_t index);
};

} // namespace ai

#endif
