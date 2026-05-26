#ifndef SKILL_HAILSTORM_HPP
#define SKILL_HAILSTORM_HPP

#include "game/skills/Skill.hpp"
#include "game/skills/SkillUtils.hpp"

class Hailstorm : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    bool execute(Game& game, int playerId, const std::set<int>& selectedTroopIds) override {
        skill_utils::EffectBudget effects;
        return skill_utils::forEachSelectedOwnedTroop(game, playerId, def_.troopType, selectedTroopIds, [&](Troop& troop) {
            troop.applyBuff(2.0f, 1.0f, 5.0f);
            effects.spawn(game, EffectType::MAGIC, troop, 1.0f);
        });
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
