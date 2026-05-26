#ifndef SKILL_BULWARK_HPP
#define SKILL_BULWARK_HPP

#include "game/skills/Skill.hpp"
#include "game/skills/SkillUtils.hpp"

class Bulwark : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    bool execute(Game& game, int playerId, const std::set<int>& selectedTroopIds) override {
        bool used = false;
        skill_utils::EffectBudget effects;
        skill_utils::forEachSelectedOwnedTroop(game, playerId, def_.troopType, selectedTroopIds, [&](Troop& troop) {
            const int healAmount = static_cast<int>(troop.getMaxHp() * 0.30f);
            if (!skill_utils::healTroop(game, troop, healAmount)) return;
            effects.spawn(game, EffectType::SHIELD, troop, 2.0f);
            used = true;
        });
        return used;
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
