#ifndef SKILL_BLOODLUST_HPP
#define SKILL_BLOODLUST_HPP

#include "game/skills/Skill.hpp"
#include "game/skills/SkillUtils.hpp"

class Bloodlust : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    bool execute(Game& game, int playerId, const std::set<int>& selectedTroopIds) override {
        skill_utils::EffectBudget effects;
        return skill_utils::forEachSelectedOwnedTroop(game, playerId, def_.troopType, selectedTroopIds, [&](Troop& troop) {
            troop.applyBuff(2.0f, 1.5f, 5.0f);
            effects.spawn(game, EffectType::MAGIC_HIT, troop, 1.0f);
        });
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
