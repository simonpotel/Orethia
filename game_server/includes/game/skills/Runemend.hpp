#ifndef SKILL_RUNEMEND_HPP
#define SKILL_RUNEMEND_HPP

#include "game/skills/Skill.hpp"
#include "game/skills/SkillUtils.hpp"

class Runemend : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    bool execute(Game& game, int playerId, const std::set<int>& selectedTroopIds) override {
        bool used = false;
        skill_utils::EffectBudget effects;
        skill_utils::forEachSelectedOwnedTroop(game, playerId, def_.troopType, selectedTroopIds, [&](Troop& source) {
            std::vector<Troop*> allies;
            std::vector<Troop*> enemies;
            const int healAmount = static_cast<int>(source.getDamage() * 3.0f);
            game.queryNearbyTroops(source, source.hitRadius() * 2.0f, allies, enemies);
            for (Troop* ally : allies) {
                if (!ally || !ally->isAlive()) continue;
                if (!skill_utils::healTroop(game, *ally, healAmount)) continue;
                effects.spawn(game, EffectType::HEAL, *ally, 1.5f);
                used = true;
            }
        });
        return used;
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
