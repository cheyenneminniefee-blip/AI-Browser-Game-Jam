(() => {
  "use strict";

  const FLOOR = { x: 0, y: 650, w: 1280, h: 70 };
  const GOAL = { x: 1190, y: 580, w: 50, h: 70 };
  const LEVELS = [
    {
      id: "momentum-gym",
      name: "Momentum Gym",
      description: "Roll through the tunnel, jump the wall, and defeat the sentry.",
      platforms: [
        FLOOR,
        { x: 340, y: 578, w: 180, h: 30 },
        { x: 710, y: 590, w: 42, h: 60 },
        { x: 1080, y: 578, w: 70, h: 30 }
      ],
      goal: GOAL,
      spawn: { x: 120, shape: "circle" },
      next: ["low-and-high", "shape-gauntlet", "precision-circuit", "crossfire"],
      enemies: [{ x: 930, health: 1, fireTimer: 1.4 }]
    },
    {
      id: "low-and-high",
      name: "Low and High",
      description: "Carry circle momentum through a tighter sequence of obstacles.",
      platforms: [
        FLOOR,
        { x: 250, y: 578, w: 180, h: 30 },
        { x: 620, y: 590, w: 42, h: 60 },
        { x: 1000, y: 578, w: 70, h: 30 }
      ],
      goal: GOAL,
      spawn: { x: 100, shape: "circle" },
      next: ["shape-gauntlet", "high-wire"],
      enemies: [{ x: 820, health: 1, fireTimer: 1.8 }]
    },
    {
      id: "shape-gauntlet",
      name: "Shape Gauntlet",
      description: "Chain every shape skill through two tunnels and a wall.",
      platforms: [
        FLOOR,
        { x: 300, y: 578, w: 180, h: 30 },
        { x: 650, y: 590, w: 42, h: 60 },
        { x: 1000, y: 578, w: 100, h: 30 }
      ],
      goal: GOAL,
      spawn: { x: 120, shape: "circle" },
      next: [],
      enemies: [{ x: 950, health: 1, fireTimer: 1.4 }]
    },
    {
      id: "precision-circuit",
      name: "Precision Circuit",
      description: "Thread an early tunnel and carry speed through a tight final exit.",
      platforms: [
        FLOOR,
        { x: 180, y: 578, w: 150, h: 30 },
        { x: 500, y: 590, w: 42, h: 60 },
        { x: 950, y: 578, w: 70, h: 30 }
      ],
      goal: GOAL,
      spawn: { x: 80, shape: "circle" },
      next: ["shape-gauntlet"],
      enemies: [{ x: 700, health: 1, fireTimer: 1.6 }]
    },
    {
      id: "crossfire",
      name: "Crossfire",
      description: "Defeat two sentries while keeping your footing after the wall.",
      platforms: [
        FLOOR,
        { x: 300, y: 578, w: 180, h: 30 },
        { x: 650, y: 590, w: 42, h: 60 }
      ],
      goal: GOAL,
      spawn: { x: 120, shape: "circle" },
      next: ["shape-gauntlet"],
      enemies: [
        { x: 950, health: 1, fireTimer: 2.2 },
        { x: 1080, health: 1, fireTimer: 2.8 }
      ]
    },
    {
      id: "high-wire",
      name: "High Wire",
      description: "Clear a taller wall and thread the final tunnel without losing momentum.",
      platforms: [
        FLOOR,
        { x: 300, y: 578, w: 150, h: 30 },
        { x: 700, y: 550, w: 42, h: 100 },
        { x: 1050, y: 578, w: 70, h: 30 }
      ],
      goal: GOAL,
      spawn: { x: 120, shape: "circle" },
      next: [],
      enemies: [{ x: 900, health: 1, fireTimer: 1.8 }]
    }
  ];

  function getLevel(index) {
    return LEVELS[index] || null;
  }

  function getLevelById(id) {
    return LEVELS.find((level) => level.id === id) || null;
  }

  function getLevelIndexById(id) {
    return LEVELS.findIndex((level) => level.id === id);
  }

  function getNextLevels(levelOrIndex) {
    const level = typeof levelOrIndex === "string" ? getLevelById(levelOrIndex) : getLevel(levelOrIndex);
    if (!level) {
      return [];
    }
    return (level.next || []).map((id) => getLevelById(id)).filter(Boolean);
  }

  const api = { LEVELS, getLevel, getLevelById, getLevelIndexById, getNextLevels };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  window.ShapeShiftLevels = api;
})();
