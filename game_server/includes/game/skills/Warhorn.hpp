#ifndef SKILL_WARHORN_HPP
#define SKILL_WARHORN_HPP

#include "game/skills/Skill.hpp"
#include "game/skills/SkillUtils.hpp"

class Warhorn : public Skill {
public:
    const SkillDef& getDef() const override { return def_; }

    bool execute(Game& game, int playerId, const std::set<int>& selectedTroopIds) override {
        bool used = false;
        skill_utils::EffectBudget effects;
        skill_utils::forEachSelectedOwnedTroop(game, playerId, def_.troopType, selectedTroopIds, [&](Troop& source) {
            const bool buffed = skill_utils::forEachNearbyAlly(game, source, source.hitRadius() * 2.5f, [](Troop& ally) {
                ally.applyBuff(1.5f, 1.5f, 8.0f, 1.25f);
            });
            if (!buffed) return;
            effects.spawn(game, EffectType::MAGIC, source, 3.0f);
            used = true;
        });
        return used;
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
