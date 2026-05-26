#ifndef SKILL_BULWARK_HPP
#define SKILL_BULWARK_HPP

#include "game/skills/Skill.hpp"
#include "game/core/Game.hpp"
#include <algorithm>

class Bulwark : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    void execute(Game& game, int playerId, int troopType) override {
        for (auto& pair : game.getEntities()) {
            Troop* t = dynamic_cast<Troop*>(pair.second.get());
            if (!t || !t->isAlive() || t->getOwnerId() != playerId) continue;
            if (static_cast<int>(t->getTroopType()) != troopType) continue;
            int healAmt = static_cast<int>(t->getMaxHp() * 0.30f);
            t->setHp(std::min(t->getHp() + healAmt, t->getMaxHp()));
            game.broadcastTroopStatUpdate(t->getId(), 1, static_cast<float>(t->getHp()));
            game.spawnWorldEffect(4, t->getId(), t->getState().x, t->getState().y, t->getState().z, 2.0f);
        }
    }

private:
    SkillDef def_ = {
        4,
        4,
        "Bulwark",
        "DEF",
        "#6366f1",
        "Restores 30% max HP to all Tanks.",
        25.0f
    };
};

#endif
