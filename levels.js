(() => {
  "use strict";

  const FLOOR = { x: 0, y: 650, w: 1280, h: 70 };
  const GOAL = { x: 1190, y: 580, w: 50, h: 70 };
  const makeFloor = (width, y = 650) => ({ x: 0, y, w: width, h: 70 });
  const makeGoal = (width, y = 580) => ({ x: width - 90, y, w: 50, h: 70 });
  const parkourPlatform = (x, y, w = 220) => ({ x, y, w, h: 24, oneWay: true });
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
      next: ["low-and-high", "shape-gauntlet", "precision-circuit", "crossfire", "grand-circuit"],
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
      next: ["shape-gauntlet", "high-wire", "skyline-expanse"],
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
      next: ["boss-arena"],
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
      next: ["shape-gauntlet", "vertical-ascent"],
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
      next: ["shape-gauntlet", "vertical-spiral", "enemy-lab"],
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
      next: ["grand-circuit"],
      enemies: [{ x: 900, health: 1, fireTimer: 1.8 }]
    },
    {
      id: "grand-circuit",
      name: "Grand Circuit",
      description: "Cross a multi-screen circuit with three encounters and repeated shape tests.",
      width: 2600,
      platforms: [
        makeFloor(2600),
        { x: 300, y: 578, w: 180, h: 30 },
        { x: 650, y: 590, w: 42, h: 60 },
        { x: 1000, y: 578, w: 100, h: 30 },
        { x: 1400, y: 550, w: 42, h: 100 },
        { x: 1750, y: 578, w: 100, h: 30 },
        { x: 2050, y: 590, w: 42, h: 60 },
        { x: 2250, y: 578, w: 70, h: 30 }
      ],
      goal: makeGoal(2600),
      spawn: { x: 120, shape: "circle" },
      next: ["shape-gauntlet", "boss-arena"],
      enemies: [
        { x: 850, health: 1, fireTimer: 2.0 },
        { x: 1550, health: 1, fireTimer: 2.2 },
        { x: 2150, health: 1, fireTimer: 2.4 }
      ]
    },
    {
      id: "skyline-expanse",
      name: "Skyline Expanse",
      description: "Traverse a wide skyline with elevated platforms and two tall-wall encounters.",
      width: 2200,
      platforms: [
        makeFloor(2200),
        { x: 250, y: 578, w: 150, h: 30 },
        { x: 600, y: 590, w: 42, h: 60 },
        { x: 1250, y: 560, w: 180, h: 20 },
        { x: 1100, y: 550, w: 42, h: 100 },
        { x: 1400, y: 578, w: 150, h: 30 },
        { x: 1900, y: 578, w: 70, h: 30 }
      ],
      goal: makeGoal(2200),
      spawn: { x: 100, shape: "circle" },
      next: ["grand-circuit"],
      enemies: [
        { x: 750, health: 1, fireTimer: 2.0 },
        { x: 1300, health: 1, fireTimer: 2.2 }
      ]
    },
    {
      id: "vertical-ascent",
      name: "Vertical Ascent",
      description: "Climb a nine-platform zigzag and defeat the sentry before reaching the sky exit.",
      width: 1280,
      height: 1440,
      platforms: [
        makeFloor(1280, 1370),
        parkourPlatform(250, 1250),
        parkourPlatform(600, 1130),
        parkourPlatform(250, 1010),
        parkourPlatform(600, 890),
        parkourPlatform(250, 770),
        parkourPlatform(600, 650),
        parkourPlatform(250, 530),
        parkourPlatform(600, 410),
        parkourPlatform(250, 290, 400)
      ],
      goal: { x: 350, y: 220, w: 50, h: 70 },
      spawn: { x: 120, shape: "circle" },
      next: ["grand-circuit"],
      enemies: [{ x: 700, y: 868, health: 1, fireTimer: 4.5 }]
    },
    {
      id: "vertical-spiral",
      name: "Vertical Spiral",
      description: "Climb a taller spiral of one-way platforms while fighting two skybound sentries.",
      width: 1600,
      height: 1800,
      platforms: [
        makeFloor(1600, 1730),
        parkourPlatform(250, 1610),
        parkourPlatform(600, 1490),
        parkourPlatform(250, 1370),
        parkourPlatform(600, 1250),
        parkourPlatform(250, 1130),
        parkourPlatform(600, 1010),
        parkourPlatform(250, 890),
        parkourPlatform(600, 770),
        parkourPlatform(250, 650),
        parkourPlatform(600, 530),
        parkourPlatform(250, 410),
        parkourPlatform(250, 290, 400)
      ],
      goal: { x: 350, y: 220, w: 50, h: 70 },
      spawn: { x: 100, shape: "circle" },
      next: ["grand-circuit"],
      enemies: [
        { x: 700, y: 988, health: 1, fireTimer: 5.0 },
        { x: 700, y: 508, health: 1, fireTimer: 5.5 }
      ]
    },
    {
      id: "enemy-lab",
      name: "Enemy Lab",
      description: "Face a charging rusher and a jumping hoppler in a compact combat arena.",
      width: 1600,
      platforms: [
        makeFloor(1600),
        { x: 300, y: 578, w: 180, h: 30 },
        { x: 650, y: 590, w: 42, h: 60 }
      ],
      goal: makeGoal(1600),
      spawn: { x: 120, shape: "circle" },
      next: ["shape-gauntlet"],
      enemies: [
        { x: 850, y: 628, type: "rusher", health: 1 },
        { x: 1100, y: 628, type: "hoppler", health: 1, jumpTimer: 1.0 }
      ]
    },
    {
      id: "boss-arena",
      name: "Boss Arena",
      description: "Defeat a multi-phase boss with aimed, spread, and radial projectile patterns.",
      width: 1600,
      platforms: [
        makeFloor(1600),
        { x: 300, y: 578, w: 180, h: 30, oneWay: true },
        { x: 800, y: 578, w: 180, h: 30, oneWay: true }
      ],
      goal: makeGoal(1600),
      spawn: { x: 120, shape: "circle" },
      next: [],
      enemies: [{ x: 1150, y: 570, type: "boss", health: 6 }]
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

  function registerLevel(level) {
    if (!level || typeof level.id !== "string" || !level.id || getLevelById(level.id)) {
      return false;
    }
    LEVELS.push(level);
    return true;
  }

  const api = { LEVELS, getLevel, getLevelById, getLevelIndexById, getNextLevels, registerLevel };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  window.ShapeShiftLevels = api;
})();
