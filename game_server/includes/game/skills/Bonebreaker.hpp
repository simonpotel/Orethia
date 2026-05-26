#ifndef SKILL_BONEBREAKER_HPP
#define SKILL_BONEBREAKER_HPP

#include "game/skills/Skill.hpp"
#include "game/skills/SkillUtils.hpp"

class Bonebreaker : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    bool execute(Game& game, int playerId, const std::set<int>& selectedTroopIds) override {
        skill_utils::EffectBudget effects;
        return skill_utils::forEachSelectedOwnedTroop(game, playerId, def_.troopType, selectedTroopIds, [&](Troop& troop) {
            troop.applyBuff(1.8f, 1.3f, 6.0f);
            effects.spawn(game, EffectType::MAGIC_HIT, troop, 1.5f);
        });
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
