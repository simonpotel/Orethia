#ifndef SKILL_SWIFT_MARCH_HPP
#define SKILL_SWIFT_MARCH_HPP

#include "game/skills/Skill.hpp"
#include "game/core/Game.hpp"

class SwiftMarch : public Skill {
public:
    SwiftMarch(int troopType) {
        def_ = {
            100 + troopType,
            troopType,
            "Swift March",
            "SPD",
            "#60a5fa",
            "Increases movement speed of all nearby troops by 50% for 5s.",
            18.0f
        };
    }

    const SkillDef& getDef() const override { return def_; }

    void execute(Game& game, int playerId, int troopType) override {
        for (auto& pair : game.getEntities()) {
            Troop* t = dynamic_cast<Troop*>(pair.second.get());
            if (!t || !t->isAlive() || t->getOwnerId() != playerId) continue;
            if (static_cast<int>(t->getTroopType()) != troopType) continue;
            std::vector<Troop*> allies, enemies;
            game.queryNearbyTroops(*t, t->hitRadius() * 3.0f, allies, enemies);
            for (Troop* a : allies) {
                if (a->isAlive()) a->applyBuff(1.0f, 1.0f, 5.0f);
            }
            t->applyBuff(1.0f, 1.0f, 5.0f);
            game.spawnWorldEffect(4, t->getId(), t->getState().x, t->getState().y, t->getState().z, 2.0f);
        }
    }

private:
    SkillDef def_;
};

#endif
