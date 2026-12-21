(() => {
  "use strict";

  const UPGRADES = [
    {
      id: "overclock",
      name: "Overclock",
      description: "+15% circle acceleration.",
      apply(player) {
        player.accelerationMultiplier = (player.accelerationMultiplier ?? 1) * 1.15;
      }
    },
    {
      id: "reinforced",
      name: "Reinforced",
      description: "+1 max health and heal 1.",
      apply(player) {
        player.maxHealth = (player.maxHealth ?? 3) + 1;
        player.health = Math.min(player.maxHealth, (player.health ?? player.maxHealth) + 1);
      }
    },
    {
      id: "sharp-edges",
      name: "Sharp Edges",
      description: "+1 attack damage.",
      apply(player) {
        player.attackDamage = (player.attackDamage ?? 1) + 1;
      }
    },
    {
      id: "quick-recovery",
      name: "Quick Recovery",
      description: "15% shorter attack cooldown.",
      apply(player) {
        player.attackCooldownMultiplier = (player.attackCooldownMultiplier ?? 1) * 0.85;
      }
    },
    {
      id: "momentum",
      name: "Momentum",
      description: "Reduce circle ground friction by 20%.",
      apply(player) {
        player.circleFrictionExponent = (player.circleFrictionExponent ?? 1) * 0.8;
      }
    },
    {
      id: "soft-landing",
      name: "Soft Landing",
      description: "Reduce maximum fall speed by 10%.",
      apply(player) {
        player.fallSpeedMultiplier = (player.fallSpeedMultiplier ?? 1) * 0.9;
      }
    }
  ];

  function drawUpgradeChoices(random = Math.random, count = 3) {
    const pool = [...UPGRADES];
    const choices = [];
    const amount = Math.min(Math.max(0, count), pool.length);
    while (choices.length < amount) {
      const index = Math.max(0, Math.min(pool.length - 1, Math.floor(random() * pool.length)));
      choices.push(pool.splice(index, 1)[0]);
    }
    return choices;
  }

  function applyUpgrade(player, upgradeId) {
    const upgrade = UPGRADES.find((candidate) => candidate.id === upgradeId);
    if (!player || !upgrade) {
      return false;
    }
    upgrade.apply(player);
    return true;
  }

  const api = { UPGRADES, drawUpgradeChoices, applyUpgrade };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  window.ShapeShiftUpgrades = api;
})();
