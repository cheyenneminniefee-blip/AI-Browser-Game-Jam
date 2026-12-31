(() => {
  "use strict";

  const FLOOR = { x: 0, y: 650, w: 1280, h: 70 };
  const GOAL = { x: 1190, y: 580, w: 50, h: 70 };
  const makeFloor = (width, y = 650) => ({ x: 0, y, w: width, h: 70 });
  const makeGoal = (width, y = 580) => ({ x: width - 90, y, w: 50, h: 70 });
  const parkourPlatform = (x, y, w = 220) => ({ x, y, w, h: 24, oneWay: true });
  const movingPlatform = (x, y, w, h, moveX = 0, moveY = 0, speed = 1, phase = 0, oneWay = true) => ({
    x,
    y,
    w,
    h,
    ...(oneWay ? { oneWay: true } : {}),
    moveX,
    moveY,
    speed,
    phase
  });
  const spikes = (x, y, w, h = 20) => ({ type: "spikes", x, y, w, h });
  const laser = (x, y, w, h, period = 3, offset = 0, activeFor = 1.1) => ({ type: "laser", x, y, w, h, period, offset, activeFor });
  const LEVELS = [
    {
      id: "tutorial",
      name: "Tutorial: ShapeShift Gym",
      description: "A long guided run through movement, shapes, combat, and hazards.",
      width: 5200,
      height: 720,
      platforms: [
        makeFloor(5200),
        { x: 800, y: 590, w: 42, h: 60 },
        { x: 1100, y: 560, w: 180, h: 30 },
        { x: 2500, y: 570, w: 180, h: 40 },
        parkourPlatform(2800, 560, 160),
        movingPlatform(3000, 500, 140, 20, 100, 0, 1.2),
        parkourPlatform(3200, 500, 160),
        { x: 4100, y: 590, w: 42, h: 60 },
        parkourPlatform(4300, 540, 160)
      ],
      goal: makeGoal(5200),
      spawn: { x: 120, y: 632, shape: "circle" },
      next: ["momentum-gym"],
      enemies: [
        { x: 1900, y: 628, type: "sentry", health: 1, fireTimer: 1.8 },
        { x: 4700, y: 626, type: "turret", health: 2 }
      ],
      hazards: [
        spikes(3600, 630, 100),
        laser(3900, 500, 8, 150, 3, 0, 1.1),
        spikes(4200, 630, 80)
      ],
      hints: [
        { x: 0, until: 650, title: "01 · Roll", text: "Circle form: hold A/D or the arrow keys to move. Only the circle accelerates, so build momentum." },
        { x: 650, until: 1200, title: "02 · Jump", text: "Press 2 for Square form, then press Space to jump over the wall.", action: "jump" },
        { x: 1200, until: 1800, title: "03 · Block", text: "Stay Square and hold K or right-click to block incoming shots from the front.", action: "block" },
        { x: 1800, until: 2400, title: "04 · Attack", text: "Press 3 for Triangle form. Press J or left-click near an enemy to attack.", action: "attack" },
        { x: 2400, until: 3100, title: "05 · Keep momentum", text: "Press 1 to return to Circle. Roll through the low tunnel without losing speed.", action: "circle" },
        { x: 3100, until: 3800, title: "06 · Moving ledges", text: "Cyan platforms move. Ride them, switch to Square, and jump between ledges." },
        { x: 3800, until: 4500, title: "07 · Hazards", text: "Red spikes hurt on contact. Jump over spikes and wait for laser beams to switch off." },
        { x: 4500, until: 5200, title: "08 · Finish", text: "Defeat the turret with Triangle attacks, then reach the green exit." }
      ]
    },
    {
      id: "momentum-gym",
      name: "Momentum Gym",
      description: "Roll through the tunnel, jump the wall, and try the moving ledge.",
      platforms: [
        FLOOR,
        { x: 300, y: 570, w: 180, h: 40 },
        { x: 700, y: 590, w: 42, h: 60 },
        parkourPlatform(960, 540, 180),
        movingPlatform(1040, 460, 120, 20, 0, 35, 1.4)
      ],
      goal: GOAL,
      spawn: { x: 120, shape: "circle" },
      next: ["low-and-high", "shape-gauntlet", "precision-circuit", "crossfire", "grand-circuit"],
      enemies: [{ x: 930, health: 1, fireTimer: 1.4 }],
      hazards: []
    },
    {
      id: "low-and-high",
      name: "Low and High",
      description: "Choose the low tunnel or climb the high road, then clear the spike strip.",
      platforms: [
        FLOOR,
        { x: 250, y: 570, w: 180, h: 40 },
        parkourPlatform(220, 530, 160),
        parkourPlatform(480, 430, 160),
        parkourPlatform(740, 530, 160),
        { x: 650, y: 590, w: 42, h: 60 },
        movingPlatform(850, 470, 120, 20, 70, 0, 1.2)
      ],
      goal: GOAL,
      spawn: { x: 100, shape: "circle" },
      next: ["shape-gauntlet", "high-wire", "skyline-expanse"],
      enemies: [
        { x: 820, health: 1, fireTimer: 1.8 },
        { x: 1080, y: 630, type: "hoppler", health: 1, jumpTimer: 1.0 }
      ],
      hazards: [spikes(580, 630, 70)]
    },
    {
      id: "shape-gauntlet",
      name: "Shape Gauntlet",
      description: "Chain circle tunnels, square walls, and triangle fights through a switching maze.",
      width: 1600,
      platforms: [
        makeFloor(1600),
        { x: 260, y: 570, w: 180, h: 40 },
        { x: 540, y: 590, w: 42, h: 60 },
        { x: 760, y: 570, w: 180, h: 40 },
        { x: 1080, y: 550, w: 42, h: 100 },
        parkourPlatform(1180, 500, 160),
        movingPlatform(900, 450, 120, 20, 0, 45, 1.5)
      ],
      goal: makeGoal(1600),
      spawn: { x: 120, shape: "circle" },
      next: ["boss-arena"],
      enemies: [
        { x: 700, health: 1, fireTimer: 1.4 },
        { x: 1320, y: 628, type: "rusher", health: 1 }
      ],
      hazards: [spikes(960, 630, 70)]
    },
    {
      id: "precision-circuit",
      name: "Precision Circuit",
      description: "Thread spike strips and timed lasers while using moving ledges for precision.",
      width: 1600,
      platforms: [
        makeFloor(1600),
        parkourPlatform(220, 560, 120),
        parkourPlatform(480, 500, 120),
        parkourPlatform(740, 560, 120),
        parkourPlatform(1000, 480, 120),
        movingPlatform(850, 430, 100, 20, 80, 0, 1.6)
      ],
      goal: makeGoal(1600),
      spawn: { x: 80, shape: "circle" },
      next: ["shape-gauntlet", "vertical-ascent"],
      enemies: [
        { x: 600, health: 1, fireTimer: 1.6 },
        { x: 1050, y: 626, type: "turret", health: 2 }
      ],
      hazards: [
        spikes(180, 630, 100),
        spikes(420, 630, 100),
        spikes(680, 630, 100),
        spikes(940, 630, 100),
        spikes(1180, 630, 100),
        laser(1120, 500, 8, 150, 2.8, 0, 1.0),
        laser(1250, 560, 200, 8, 3.2, 1.2, 1.1)
      ]
    },
    {
      id: "crossfire",
      name: "Crossfire",
      description: "Hold cover, block crossfire, and hunt the orbiting sentry.",
      width: 1600,
      platforms: [
        makeFloor(1600),
        { x: 300, y: 560, w: 180, h: 30 },
        parkourPlatform(700, 540, 180),
        { x: 1100, y: 560, w: 180, h: 30 },
        movingPlatform(850, 420, 140, 20, 90, 0, 1.1)
      ],
      goal: makeGoal(1600),
      spawn: { x: 120, shape: "circle" },
      next: ["shape-gauntlet", "vertical-spiral", "enemy-lab"],
      enemies: [
        { x: 900, health: 1, fireTimer: 2.2 },
        { x: 1250, y: 626, type: "turret", health: 2 },
        { x: 700, y: 500, type: "orbiter", health: 2, orbitRangeX: 90, orbitRangeY: 35, orbitSpeed: 1.4 }
      ],
      hazards: [
        laser(400, 620, 800, 8, 3.5, 0, 1.2),
        laser(1000, 450, 8, 200, 4, 1.5, 1.3)
      ]
    },
    {
      id: "high-wire",
      name: "High Wire",
      description: "Climb the high wire, ride the moving ledge, and clear the spike floor.",
      width: 1800,
      height: 900,
      platforms: [
        makeFloor(1800, 830),
        { x: 500, y: 730, w: 42, h: 100 },
        parkourPlatform(700, 700, 160),
        parkourPlatform(950, 590, 160),
        parkourPlatform(1200, 480, 160),
        parkourPlatform(1450, 610, 160),
        movingPlatform(1050, 710, 120, 20, 0, 80, 1.2)
      ],
      goal: makeGoal(1800, 760),
      spawn: { x: 120, shape: "circle" },
      next: ["grand-circuit"],
      enemies: [
        { x: 900, y: 808, health: 1, fireTimer: 1.8 },
        { x: 1550, y: 810, type: "hoppler", health: 1, jumpTimer: 1.0 }
      ],
      hazards: [
        spikes(750, 810, 100),
        spikes(1100, 810, 100),
        spikes(1400, 810, 100),
        laser(1320, 560, 8, 270, 3, 0.5, 1.1)
      ]
    },
    {
      id: "grand-circuit",
      name: "Grand Circuit",
      description: "Cross a multi-screen circuit of moving ledges, hazards, and mixed enemies.",
      width: 3200,
      platforms: [
        makeFloor(3200),
        { x: 250, y: 570, w: 180, h: 40 },
        { x: 550, y: 590, w: 42, h: 60 },
        movingPlatform(750, 520, 140, 20, 100, 0, 1.2),
        parkourPlatform(1000, 500, 180),
        { x: 1300, y: 550, w: 42, h: 100 },
        movingPlatform(1500, 470, 120, 20, 0, 70, 1.5),
        { x: 1800, y: 560, w: 180, h: 30 },
        parkourPlatform(2100, 540, 180),
        { x: 2400, y: 590, w: 42, h: 60 },
        movingPlatform(2600, 520, 140, 20, 90, 0, 1.3)
      ],
      goal: makeGoal(3200),
      spawn: { x: 120, shape: "circle" },
      next: ["shape-gauntlet", "boss-arena"],
      enemies: [
        { x: 900, health: 1, fireTimer: 2.0 },
        { x: 1550, y: 628, type: "rusher", health: 1 },
        { x: 2000, y: 626, type: "turret", health: 2 },
        { x: 2200, y: 500, type: "orbiter", health: 2, orbitRangeX: 80, orbitRangeY: 35, orbitSpeed: 1.3 },
        { x: 2900, y: 630, type: "hoppler", health: 1, jumpTimer: 1.0 }
      ],
      hazards: [
        spikes(650, 630, 70),
        spikes(1150, 630, 100),
        spikes(1650, 630, 100),
        spikes(2250, 630, 100),
        spikes(2750, 630, 100),
        laser(1400, 600, 300, 8, 3, 0, 1.0),
        laser(2300, 450, 8, 200, 3.5, 1, 1.2)
      ]
    },
    {
      id: "skyline-expanse",
      name: "Skyline Expanse",
      description: "Cross a wide skyline of one-way ledges, moving platforms, and skybound enemies.",
      width: 2400,
      height: 900,
      platforms: [
        makeFloor(2400, 830),
        parkourPlatform(250, 700, 180),
        parkourPlatform(550, 580, 180),
        parkourPlatform(850, 460, 180),
        parkourPlatform(1150, 580, 180),
        parkourPlatform(1450, 700, 180),
        parkourPlatform(1750, 560, 180),
        parkourPlatform(2050, 700, 180),
        { x: 700, y: 730, w: 42, h: 100 },
        { x: 1600, y: 730, w: 42, h: 100 },
        movingPlatform(1000, 700, 120, 20, 100, 0, 1.1),
        movingPlatform(1850, 450, 120, 20, 0, 70, 1.4)
      ],
      goal: makeGoal(2400, 760),
      spawn: { x: 100, shape: "circle" },
      next: ["grand-circuit"],
      enemies: [
        { x: 750, y: 810, type: "hoppler", health: 1, jumpTimer: 1.0 },
        { x: 1200, y: 808, health: 1, fireTimer: 2.0 },
        { x: 1800, y: 806, type: "turret", health: 2 },
        { x: 1200, y: 540, type: "orbiter", health: 2, orbitRangeX: 80, orbitRangeY: 35, orbitSpeed: 1.1 }
      ],
      hazards: [
        spikes(450, 810, 100),
        spikes(1000, 810, 100),
        spikes(1400, 810, 100),
        spikes(1950, 810, 100),
        laser(1300, 500, 8, 330, 3, 0.5, 1.1)
      ]
    },
    {
      id: "vertical-ascent",
      name: "Vertical Ascent",
      description: "Climb a moving zigzag while dodging shaft lasers and skybound enemies.",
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
        parkourPlatform(250, 290, 400),
        movingPlatform(450, 1190, 120, 20, 0, 45, 1.3),
        movingPlatform(450, 710, 120, 20, 70, 0, 1.1)
      ],
      goal: { x: 350, y: 220, w: 50, h: 70 },
      spawn: { x: 120, shape: "circle" },
      next: ["grand-circuit"],
      enemies: [
        { x: 700, y: 628, health: 1, fireTimer: 4.5 },
        { x: 700, y: 850, type: "orbiter", health: 2, orbitRangeX: 70, orbitRangeY: 50, orbitSpeed: 1.2 }
      ],
      hazards: [
        spikes(500, 1350, 100),
        laser(500, 900, 8, 300, 3, 0.5, 1.0)
      ]
    },
    {
      id: "vertical-spiral",
      name: "Vertical Spiral",
      description: "Spiral through a taller hazard course with moving ledges and mixed enemies.",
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
        parkourPlatform(250, 290, 400),
        movingPlatform(450, 1550, 120, 20, 0, 50, 1.2),
        movingPlatform(450, 1050, 120, 20, 70, 0, 1.4),
        movingPlatform(450, 600, 120, 20, 0, 45, 1.1)
      ],
      goal: { x: 350, y: 220, w: 50, h: 70 },
      spawn: { x: 100, shape: "circle" },
      next: ["grand-circuit"],
      enemies: [
        { x: 700, y: 988, type: "orbiter", health: 2, orbitRangeX: 70, orbitRangeY: 50, orbitSpeed: 1.2 },
        { x: 700, y: 506, type: "turret", health: 2 }
      ],
      hazards: [
        spikes(600, 1710, 120),
        laser(500, 1100, 8, 400, 3.2, 0, 1.2),
        laser(800, 700, 300, 8, 2.8, 1, 1.0)
      ]
    },
    {
      id: "enemy-lab",
      name: "Enemy Lab",
      description: "Test every enemy behavior in a cover-and-crossfire lab.",
      width: 1600,
      platforms: [
        makeFloor(1600),
        { x: 250, y: 560, w: 180, h: 30 },
        parkourPlatform(650, 540, 180),
        { x: 1050, y: 560, w: 180, h: 30 },
        movingPlatform(850, 420, 140, 20, 80, 0, 1.4)
      ],
      goal: makeGoal(1600),
      spawn: { x: 120, shape: "circle" },
      next: ["shape-gauntlet"],
      enemies: [
        { x: 800, y: 628, type: "rusher", health: 1 },
        { x: 1100, y: 630, type: "hoppler", health: 1, jumpTimer: 1.0 },
        { x: 1350, y: 626, type: "turret", health: 2 },
        { x: 650, y: 500, type: "orbiter", health: 2, orbitRangeX: 70, orbitRangeY: 35, orbitSpeed: 1.4 }
      ],
      hazards: [
        spikes(500, 630, 80),
        spikes(950, 630, 80),
        laser(350, 610, 900, 8, 3, 0, 1.1)
      ]
    },
    {
      id: "boss-arena",
      name: "Boss Arena",
      description: "Defeat the multi-phase boss across a moving arena of cover and timed lasers.",
      width: 1600,
      platforms: [
        makeFloor(1600),
        parkourPlatform(300, 578, 180),
        parkourPlatform(800, 578, 180),
        movingPlatform(550, 480, 140, 20, 70, 0, 1.2),
        movingPlatform(1050, 480, 140, 20, 0, 45, 1.4)
      ],
      goal: makeGoal(1600),
      spawn: { x: 120, shape: "circle" },
      next: [],
      enemies: [{ x: 1150, y: 570, type: "boss", health: 6 }],
      hazards: [
        laser(200, 500, 8, 150, 3, 0, 1.0),
        laser(1400, 500, 8, 150, 3, 1.5, 1.0)
      ]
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
