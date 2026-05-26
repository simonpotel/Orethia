#ifndef SKILL_HAILSTORM_HPP
#define SKILL_HAILSTORM_HPP

#include "game/skills/Skill.hpp"
#include "game/core/Game.hpp"

class Hailstorm : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    void execute(Game& game, int playerId, int troopType) override {
        for (auto& pair : game.entities) {
            Troop* t = dynamic_cast<Troop*>(pair.second.get());
            if (!t || !t->isAlive() || t->getOwnerId() != playerId) continue;
            if (static_cast<int>(t->getTroopType()) != troopType) continue;
            t->applyBuff(2.0f, 1.0f, 5.0f);
            game.spawnWorldEffect(7, t->getId(), t->getState().x, t->getState().y, t->getState().z, 1.0f);
        }
    }

private:
    SkillDef def_ = {
        3,
        3,
        "Hailstorm",
        "HAIL",
        "#f59e0b",
        "All Archers deal double damage for 5s.",
        18.0f
    };
};

#endif
