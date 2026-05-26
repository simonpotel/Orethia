#ifndef SKILL_BLOODLUST_HPP
#define SKILL_BLOODLUST_HPP

#include "game/skills/Skill.hpp"
#include "game/core/Game.hpp"

class Bloodlust : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    void execute(Game& game, int playerId, int troopType) override {
        for (auto& pair : game.entities) {
            Troop* t = dynamic_cast<Troop*>(pair.second.get());
            if (!t || !t->isAlive() || t->getOwnerId() != playerId) continue;
            if (static_cast<int>(t->getTroopType()) != troopType) continue;
            t->applyBuff(2.0f, 1.5f, 5.0f);
            game.spawnWorldEffect(6, t->getId(), t->getState().x, t->getState().y, t->getState().z, 1.0f);
        }
    }

private:
    SkillDef def_ = {
        0,
        0,
        "Bloodlust",
        "RAGE",
        "#ef4444",
        "Doubles damage and increases attack speed of all Vikings for 5s.",
        20.0f
    };
};

#endif
