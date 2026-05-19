#ifndef AI_STRATEGY_HPP
#define AI_STRATEGY_HPP

class Game;

namespace ai {

// interface abstraite pour les stratégies d'IA par difficulté
class Strategy {
public:
    virtual ~Strategy() = default;

    // exécute un cycle de réflexion pour le joueur donné
    virtual void think(Game& game, int playerId) const = 0;

    // durée entre deux réflexions (varie selon la difficulté)
    virtual float thinkCooldown(int playerId) const = 0;
};

} // namespace ai

#endif
