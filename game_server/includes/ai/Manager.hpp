#ifndef AI_MANAGER_HPP
#define AI_MANAGER_HPP

#include <vector>
#include <cstddef>

class Game;

namespace ai {

class Manager {
public:
    explicit Manager(int configuredCount);

    void registerPlayers(Game& game);
    void tick(Game& game, float deltaTime);

private:
    struct ControllerState {
        int playerId = 0;
        float thinkCooldown = 0.0f;
    };

    int configuredCount = 0;
    std::vector<ControllerState> controllers;

    void think(Game& game, int playerId) const;
    static const char* makePseudo(std::size_t index);
};

} // namespace ai

#endif
