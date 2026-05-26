#ifndef SKILL_WARHORN_HPP
#define SKILL_WARHORN_HPP

#include "game/skills/Skill.hpp"
#include "game/core/Game.hpp"

class Warhorn : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    void execute(Game& game, int playerId, int troopType) override {
        for (auto& pair : game.entities) {
            Troop* t = dynamic_cast<Troop*>(pair.second.get());
            if (!t || !t->isAlive() || t->getOwnerId() != playerId) continue;
            if (static_cast<int>(t->getTroopType()) != troopType) continue;
            std::vector<Troop*> allies, enemies;
            game.queryNearbyTroops(*t, t->hitRadius() * 2.5f, allies, enemies);
            for (Troop* a : allies) {
                if (a->isAlive()) a->applyBuff(1.5f, 1.5f, 8.0f);
            }
            game.spawnWorldEffect(2, t->getId(), t->getState().x, t->getState().y, t->getState().z, 3.0f);
        }
    }

private:
    SkillDef def_ = {
        1,
        1,
        "Warhorn",
        "HORN",
        "#f59e0b",
        "Buffs attack and speed of all nearby allies for 8s.",
        20.0f
    };
};

#endif
