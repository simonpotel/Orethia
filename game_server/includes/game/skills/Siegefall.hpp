#ifndef SKILL_SIEGEFALL_HPP
#define SKILL_SIEGEFALL_HPP

#include "game/skills/Skill.hpp"
#include "game/skills/SkillUtils.hpp"

class Siegefall : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    bool execute(Game& game, int playerId, const std::set<int>& selectedTroopIds) override {
        skill_utils::EffectBudget effects;
        return skill_utils::forEachSelectedOwnedTroop(game, playerId, def_.troopType, selectedTroopIds, [&](Troop& troop) {
            troop.applyBuff(1.5f, 2.0f, 5.0f);
            effects.spawn(game, EffectType::EXPLOSION, troop, 2.0f);
        });
    }

private:
    SkillDef def_ = {
        6,
        6,
        "Siegefall",
        "SIEG",
        "#84cc16",
        "Morters fire 50% harder and 2x faster for 5s.",
        20.0f
    };
};

#endif
