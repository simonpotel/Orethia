#ifndef SKILL_RUNEMEND_HPP
#define SKILL_RUNEMEND_HPP

#include "game/skills/Skill.hpp"
#include "game/core/Game.hpp"

class Runemend : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    void execute(Game& game, int playerId, int troopType) override {
        for (auto& pair : game.getEntities()) {
            Troop* t = dynamic_cast<Troop*>(pair.second.get());
            if (!t || !t->isAlive() || t->getOwnerId() != playerId) continue;
            if (static_cast<int>(t->getTroopType()) != troopType) continue;
            std::vector<Troop*> allies, enemies;
            game.queryNearbyTroops(*t, t->hitRadius() * 2.0f, allies, enemies);
            int healAmt = static_cast<int>(t->getDamage() * 3.0f);
            for (Troop* a : allies) {
                if (!a->isAlive()) continue;
                a->setHp(a->getHp() + healAmt);
                game.broadcastTroopStatUpdate(a->getId(), 1, static_cast<float>(a->getHp()));
            }
            game.spawnWorldEffect(1, t->getId(), t->getState().x, t->getState().y, t->getState().z, 1.5f);
        }
    }

private:
    SkillDef def_ = {
        2,
        2,
        "Runemend",
        "HEAL",
        "#22c55e",
        "Heals all nearby allies for 3x the Healer's damage.",
        15.0f
    };
};

#endif
