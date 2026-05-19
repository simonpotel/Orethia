#include "ai/AI.hpp"
#include "ai/difficulties/Drengr.hpp"
#include "ai/difficulties/Hersir.hpp"
#include "ai/difficulties/Jarl.hpp"

#include "game/core/Game.hpp"

#include <algorithm>

namespace ai {

AI::AI(int configuredCount, int difficulty)
    : configuredCount(std::max(0, configuredCount)) {
    switch (static_cast<AIDifficulty>(std::max(0, std::min(difficulty, 2)))) {
        case AIDifficulty::DRENGR:
            strategy = std::make_unique<Drengr>();
            break;
        case AIDifficulty::HERSIR:
            strategy = std::make_unique<Hersir>();
            break;
        case AIDifficulty::JARL:
            strategy = std::make_unique<Jarl>();
            break;
    }
}

void AI::registerPlayers(Game& game) {
    if (configuredCount <= 0 || !controllers.empty()) return;

    controllers.reserve(configuredCount);
    for (int i = 0; i < configuredCount; ++i) {
        int playerId = 0;
        game.players.addAIPlayer(makePseudo(static_cast<std::size_t>(i)), playerId);
        controllers.push_back({ playerId, 0.35f * static_cast<float>((i % 4) + 1) });
    }

    game.aiPlayersInitialized = true;
}

void AI::tick(Game& game, float deltaTime) {
    if (!game.gameStarted || controllers.empty() || !strategy) return;

    for (ControllerState& controller : controllers) {
        controller.thinkCooldown -= deltaTime;
        if (controller.thinkCooldown > 0.0f) continue;

        strategy->think(game, controller.playerId);
        controller.thinkCooldown = strategy->thinkCooldown(controller.playerId);
    }
}

const char* AI::makePseudo(std::size_t index) {
    static const char* kNames[] = {
        "Eirik Tidebreaker",
        "Astrid Frostvein",
        "Hakon Ironfjord",
        "Yrsa Whitewolf",
        "Bjorn Stonewake",
        "Sigrid Ashspear",
        "Ivar Snowshield",
        "Runa Stormhand"
    };

    return kNames[index % (sizeof(kNames) / sizeof(kNames[0]))];
}

} // namespace ai
