#ifndef SKILL_BONEBREAKER_HPP
#define SKILL_BONEBREAKER_HPP

#include "game/skills/Skill.hpp"
#include "game/core/Game.hpp"

class Bonebreaker : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    void execute(Game& game, int playerId, int troopType) override {
        for (auto& pair : game.entities) {
            Troop* t = dynamic_cast<Troop*>(pair.second.get());
            if (!t || !t->isAlive() || t->getOwnerId() != playerId) continue;
            if (static_cast<int>(t->getTroopType()) != troopType) continue;
            t->applyBuff(1.8f, 1.3f, 6.0f);
            game.spawnWorldEffect(9, t->getId(), t->getState().x, t->getState().y, t->getState().z, 1.5f);
        }
    }

private:
    SkillDef def_ = {
        5,
        5,
        "Bonebreaker",
        "BONE",
        "#f50ba3",
        "Anti-Armor units deal 1.8x damage and attack faster for 6s.",
        22.0f
    };
};

#endif
