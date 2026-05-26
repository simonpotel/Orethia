#ifndef SKILL_SIEGEFALL_HPP
#define SKILL_SIEGEFALL_HPP

#include "game/skills/Skill.hpp"
#include "game/core/Game.hpp"

class Siegefall : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    void execute(Game& game, int playerId, int troopType) override {
        for (auto& pair : game.entities) {
            Troop* t = dynamic_cast<Troop*>(pair.second.get());
            if (!t || !t->isAlive() || t->getOwnerId() != playerId) continue;
            if (static_cast<int>(t->getTroopType()) != troopType) continue;
            t->applyBuff(1.5f, 2.0f, 5.0f);
            game.spawnWorldEffect(8, t->getId(), t->getState().x, t->getState().y, t->getState().z, 2.0f);
        }
    }

private:
    SkillDef def_ = {
        6,
        6,
        "Siegefall",
        "SIEG",
        "#84cc16",
        "Morters fire 50% harder and 2x faster for 5s.",
        20.0f
    };
};

#endif
