(() => {
  "use strict";

  const WIDTH = 1280;
  const HEIGHT = 720;
  const FIXED_STEP = 1 / 120;
  const GRAVITY = 1800;
  const JUMP_SPEED = 720;
  const MAX_FALL_SPEED = 900;
  const levelManager = typeof module !== "undefined" && module.exports ? require("./levels.js") : window.ShapeShiftLevels;
  const upgradeManager = typeof module !== "undefined" && module.exports ? require("./upgrades.js") : window.ShapeShiftUpgrades;
  const SHAPE_METRICS = {
    circle: {
      halfWidth: 18,
      halfHeight: 18,
      radius: 18,
      acceleration: 1100,
      maxSpeed: 430,
      friction: 0.992,
      airFriction: 0.999
    },
    square: {
      halfWidth: 24,
      halfHeight: 24,
      friction: 0.997,
      airFriction: 0.999
    },
    triangle: {
      halfWidth: 24,
      halfHeight: 24,
      friction: 0.997,
      airFriction: 0.999
    }
  };

  function createPlayer(level) {
    const shape = level.spawn.shape || "circle";
    return {
      x: level.spawn.x,
      y: level.spawn.y ?? level.platforms[0].y - SHAPE_METRICS[shape].halfHeight,
      vx: 0,
      vy: 0,
      shape,
      facing: 1,
      onGround: true,
      angle: 0,
      angularVelocity: 0,
      health: 3,
      maxHealth: 3,
      accelerationMultiplier: 1,
      attackDamage: 1,
      attackCooldownMultiplier: 1,
      circleFrictionExponent: 1,
      fallSpeedMultiplier: 1,
      invulnerable: 0,
      attackTimer: 0,
      attackCooldown: 0,
      morphFlash: 0,
      blocking: false
    };
  }

  function createEnemies(level) {
    return level.enemies.map((enemy) => {
      const type = enemy.type || "sentry";
      const health = enemy.health ?? (type === "boss" ? 6 : type === "turret" || type === "orbiter" ? 2 : 1);
      const halfWidth = type === "rusher" ? 26 : type === "boss" ? 38 : type === "turret" ? 24 : type === "orbiter" ? 20 : 22;
      const halfHeight = type === "hoppler" ? 20 : type === "boss" ? 38 : type === "turret" ? 24 : type === "orbiter" ? 20 : 22;
      const y = enemy.y ?? level.platforms[0].y - halfHeight;
      return {
        type,
        x: enemy.x,
        y,
        baseX: enemy.x,
        baseY: y,
        halfWidth,
        halfHeight,
        health,
        maxHealth: health,
        alive: true,
        vx: 0,
        vy: 0,
        onGround: type !== "boss" && type !== "orbiter",
        facing: -1,
        phase: 1,
        animation: 0,
        patternTimer: enemy.patternTimer ?? 1.0,
        jumpTimer: enemy.jumpTimer ?? 1.2,
        fireTimer: enemy.fireTimer ?? (type === "turret" ? 1.8 : type === "orbiter" ? 2.2 : 1.4),
        orbitSpeed: enemy.orbitSpeed ?? 1.2,
        orbitRangeX: enemy.orbitRangeX ?? 80,
        orbitRangeY: enemy.orbitRangeY ?? 50,
        hitFlash: 0
      };
    });
  }

  function createState(levelOrIndex = 0) {
    const requestedLevel = typeof levelOrIndex === "string" ? levelManager.getLevelById(levelOrIndex) : levelManager.getLevel(levelOrIndex);
    const safeIndex = requestedLevel ? levelManager.LEVELS.indexOf(requestedLevel) : 0;
    const level = levelManager.getLevel(safeIndex);
    return {
      levelIndex: safeIndex,
      levelId: level.id,
      levelName: level.name,
      custom: Boolean(level.custom),
      width: level.width || WIDTH,
      height: level.height || HEIGHT,
      platforms: level.platforms.map((platform) => {
        const copy = { ...platform };
        if (platform.moveX || platform.moveY) {
          copy.baseX = platform.x;
          copy.baseY = platform.y;
          copy.motionTime = platform.phase || 0;
        }
        return copy;
      }),
      hazards: (level.hazards || []).map((hazard) => ({ ...hazard })),
      hints: (level.hints || []).map((hint) => ({ ...hint })),
      hintIndex: 0,
      tutorialActions: { jump: false, block: false, attack: false, circle: false },
      time: 0,
      goal: { ...level.goal },
      player: createPlayer(level),
      enemies: createEnemies(level),
      bullets: [],
      particles: [],
      status: "playing",
      score: 0,
      blocked: 0,
      bossDefeated: false,
      switchBuffer: null
    };
  }

  function getNextLevelIndex(levelIndex) {
    const nextLevels = levelManager.getNextLevels(levelIndex);
    return nextLevels.length > 0 ? levelManager.LEVELS.indexOf(nextLevels[0]) : 0;
  }

  function getCameraX(playerX, levelWidth) {
    return Math.max(0, Math.min(levelWidth - WIDTH, playerX - WIDTH * 0.42));
  }

  function getCameraY(playerY, levelHeight) {
    return Math.max(0, Math.min(levelHeight - HEIGHT, playerY - HEIGHT * 0.55));
  }

  function getBounds(shape, x, y) {
    const metrics = SHAPE_METRICS[shape];
    return {
      left: x - metrics.halfWidth,
      right: x + metrics.halfWidth,
      top: y - metrics.halfHeight,
      bottom: y + metrics.halfHeight
    };
  }

  function boundsOverlap(bounds, rect) {
    return (
      bounds.left < rect.x + rect.w &&
      bounds.right > rect.x &&
      bounds.top < rect.y + rect.h &&
      bounds.bottom > rect.y
    );
  }

  function canOccupy(shape, x, y, platforms = levelManager.getLevel(0).platforms, levelWidth = WIDTH, levelHeight = HEIGHT) {
    const bounds = getBounds(shape, x, y);
    if (bounds.left < 0 || bounds.right > levelWidth || bounds.top < 0 || bounds.bottom > levelHeight) {
      return false;
    }
    return !platforms.some((platform) => !platform.oneWay && boundsOverlap(bounds, platform));
  }

  function switchShape(state, nextShape) {
    const player = state.player;
    if (state.status !== "playing" || !SHAPE_METRICS[nextShape]) {
      return false;
    }
    if (player.shape === nextShape) {
      state.switchBuffer = null;
      return false;
    }
    const current = SHAPE_METRICS[player.shape];
    const next = SHAPE_METRICS[nextShape];
    const nextY = player.onGround ? player.y + current.halfHeight - next.halfHeight : player.y;
    if (!canOccupy(nextShape, player.x, nextY, state.platforms, state.width, state.height)) {
      state.switchBuffer = nextShape;
      return false;
    }
    player.shape = nextShape;
    player.y = nextY;
    if (nextShape === "circle" && state.tutorialActions) {
      state.tutorialActions.circle = true;
    }
    player.blocking = false;
    player.morphFlash = 0.16;
    state.switchBuffer = null;
    return true;
  }

  function processSwitchBuffer(state) {
    if (!state.switchBuffer || state.status !== "playing") {
      return;
    }
    switchShape(state, state.switchBuffer);
  }

  function tryJump(state) {
    const player = state.player;
    if (state.status !== "playing" || player.shape !== "square" || !player.onGround) {
      return false;
    }
    player.vy = -JUMP_SPEED;
    player.onGround = false;
    if (state.tutorialActions) {
      state.tutorialActions.jump = true;
    }
    return true;
  }

  function spawnParticles(state, x, y, color, count = 8) {
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * 120,
        vy: Math.sin(angle) * 120,
        life: 0.35,
        maxLife: 0.35,
        color,
        size: 4
      });
    }
  }

  function tryAttack(state) {
    const player = state.player;
    if (state.status !== "playing" || player.shape !== "triangle" || player.attackCooldown > 0) {
      return false;
    }
    player.attackTimer = 0.18;
    player.attackCooldown = 0.36 * (player.attackCooldownMultiplier || 1);
    if (state.tutorialActions) {
      state.tutorialActions.attack = true;
    }
    for (const enemy of state.enemies) {
      if (!enemy.alive) {
        continue;
      }
      const distanceX = enemy.x - player.x;
      const inFront = distanceX * player.facing >= 0;
      if (inFront && Math.abs(distanceX) <= 95 && Math.abs(enemy.y - player.y) <= 70) {
        enemy.health -= player.attackDamage || 1;
        enemy.hitFlash = 0.16;
        spawnParticles(state, enemy.x, enemy.y, "#ff9b71");
        if (enemy.health <= 0) {
          enemy.alive = false;
          state.score += enemy.type === "boss" ? 500 : 100;
          if (enemy.type === "boss") {
            state.bossDefeated = true;
          }
          state.bullets = [];
        }
      }
    }
    return true;
  }

  function damagePlayer(state, sourceX) {
    const player = state.player;
    if (state.status !== "playing" || player.invulnerable > 0) {
      return;
    }
    player.health -= 1;
    player.invulnerable = 1;
    player.vx = (player.x < sourceX ? -1 : 1) * 180;
    player.vy = -220;
    player.onGround = false;
    spawnParticles(state, player.x, player.y, "#f4f6fb");
    if (player.health <= 0) {
      player.health = 0;
      state.status = "dead";
    }
  }

  function moveHorizontal(state, dt) {
    const player = state.player;
    const metrics = SHAPE_METRICS[player.shape];
    const previousX = player.x;
    player.x += player.vx * dt;
    let bounds = getBounds(player.shape, player.x, player.y);
    for (const platform of state.platforms) {
      if (platform.oneWay || !boundsOverlap(bounds, platform)) {
        continue;
      }
      if (player.vx > 0 && previousX + metrics.halfWidth <= platform.x + 0.001) {
        player.x = platform.x - metrics.halfWidth;
      } else if (player.vx < 0 && previousX - metrics.halfWidth >= platform.x + platform.w - 0.001) {
        player.x = platform.x + platform.w + metrics.halfWidth;
      } else {
        const moveLeft = bounds.right - platform.x;
        const moveRight = platform.x + platform.w - bounds.left;
        if (moveLeft < moveRight) {
          player.x -= moveLeft;
        } else {
          player.x += moveRight;
        }
      }
      player.vx = 0;
      bounds = getBounds(player.shape, player.x, player.y);
    }
    if (player.x < metrics.halfWidth) {
      player.x = metrics.halfWidth;
      if (player.vx < 0) {
        player.vx = 0;
      }
    }
    if (player.x > (state.width || WIDTH) - metrics.halfWidth) {
      player.x = (state.width || WIDTH) - metrics.halfWidth;
      if (player.vx > 0) {
        player.vx = 0;
      }
    }
  }

  function moveVertical(state, dt) {
    const player = state.player;
    const metrics = SHAPE_METRICS[player.shape];
    const previousY = player.y;
    player.y += player.vy * dt;
    player.onGround = false;
    let bounds = getBounds(player.shape, player.x, player.y);
    for (const platform of state.platforms) {
      if (platform.oneWay && (player.vy < 0 || previousY + metrics.halfHeight > platform.y + 0.001)) {
        continue;
      }
      if (!boundsOverlap(bounds, platform)) {
        continue;
      }
      if (player.vy >= 0 && previousY + metrics.halfHeight <= platform.y + 0.001) {
        player.y = platform.y - metrics.halfHeight;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0 && previousY - metrics.halfHeight >= platform.y + platform.h - 0.001) {
        player.y = platform.y + platform.h + metrics.halfHeight;
        player.vy = 0;
      } else {
        const moveUp = bounds.bottom - platform.y;
        const moveDown = platform.y + platform.h - bounds.top;
        if (player.vy >= 0 || moveUp < moveDown) {
          player.y -= moveUp;
          player.onGround = true;
        } else {
          player.y += moveDown;
        }
        player.vy = 0;
      }
      bounds = getBounds(player.shape, player.x, player.y);
    }
    if (player.y < metrics.halfHeight) {
      player.y = metrics.halfHeight;
      if (player.vy < 0) {
        player.vy = 0;
      }
    }
    const levelHeight = state.height || HEIGHT;
    if (player.y > levelHeight - metrics.halfHeight) {
      player.y = levelHeight - metrics.halfHeight;
      if (player.vy > 0) {
        player.vy = 0;
      }
      player.onGround = true;
    }
  }

  function isRidingPlatform(entity, halfWidth, halfHeight, platform, previousX, previousY) {
    return entity.onGround &&
      Math.abs(entity.y + halfHeight - previousY) <= 2 &&
      entity.x + halfWidth > previousX &&
      entity.x - halfWidth < previousX + platform.w;
  }

  function updatePlatforms(state, dt) {
    const player = state.player;
    const metrics = SHAPE_METRICS[player.shape];
    for (const platform of state.platforms) {
      const previousX = platform.x;
      const previousY = platform.y;
      if (platform.moveX || platform.moveY) {
        platform.motionTime = (platform.motionTime || 0) + dt * (platform.speed || 1);
        platform.x = (platform.baseX ?? previousX) + Math.sin(platform.motionTime) * (platform.moveX || 0);
        platform.y = (platform.baseY ?? previousY) + Math.sin(platform.motionTime) * (platform.moveY || 0);
      }
      const deltaX = platform.x - previousX;
      const deltaY = platform.y - previousY;
      if (deltaX === 0 && deltaY === 0) {
        continue;
      }
      if (isRidingPlatform(player, metrics.halfWidth, metrics.halfHeight, platform, previousX, previousY)) {
        player.x += deltaX;
        player.y += deltaY;
      }
      for (const enemy of state.enemies) {
        if (enemy.alive && isRidingPlatform(enemy, enemy.halfWidth, enemy.halfHeight, platform, previousX, previousY)) {
          enemy.x += deltaX;
          enemy.y += deltaY;
        }
      }
    }
  }

  function updatePlayer(state, dt, input = {}) {
    const player = state.player;
    const metrics = SHAPE_METRICS[player.shape];
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.attackTimer = Math.max(0, player.attackTimer - dt);
    player.attackCooldown = Math.max(0, player.attackCooldown - dt);
    player.morphFlash = Math.max(0, player.morphFlash - dt);
    const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const canAccelerate = player.shape === "circle";
    if (direction !== 0) {
      player.facing = direction;
    }
    if (canAccelerate && direction !== 0) {
      player.vx += direction * metrics.acceleration * (player.accelerationMultiplier || 1) * dt * (player.onGround ? 1 : 0.65);
    } else {
      const groundFriction = player.shape === "circle" ? Math.pow(metrics.friction, player.circleFrictionExponent || 1) : metrics.friction;
      const friction = player.onGround ? groundFriction : metrics.airFriction;
      player.vx *= Math.pow(friction, dt * 60);
      if (Math.abs(player.vx) < 0.5) {
        player.vx = 0;
      }
    }
    const speed = Math.abs(player.vx);
    if (canAccelerate && speed > metrics.maxSpeed) {
      if (direction !== 0 && Math.sign(player.vx) === direction) {
        player.vx = direction * metrics.maxSpeed;
      } else {
        const nextSpeed = Math.max(metrics.maxSpeed, speed - 420 * dt);
        player.vx = Math.sign(player.vx) * nextSpeed;
      }
    }
    player.vy = Math.min(player.vy + GRAVITY * dt, MAX_FALL_SPEED * (player.fallSpeedMultiplier || 1));
    player.blocking = player.shape === "square" && Boolean(input.block);
    if (player.blocking && state.tutorialActions) {
      state.tutorialActions.block = true;
    }
    moveHorizontal(state, dt);
    moveVertical(state, dt);
    if (player.shape === "circle") {
      if (player.onGround) {
        player.angularVelocity = player.vx / metrics.radius;
      }
      player.angle = (player.angle + player.angularVelocity * dt) % (Math.PI * 2);
    } else {
      player.angularVelocity = 0;
    }
    processSwitchBuffer(state);
  }

  function getEnemyBounds(enemy) {
    return {
      left: enemy.x - enemy.halfWidth,
      right: enemy.x + enemy.halfWidth,
      top: enemy.y - enemy.halfHeight,
      bottom: enemy.y + enemy.halfHeight
    };
  }

  function enemyOverlapsPlayer(state, enemy) {
    const player = state.player;
    const enemyBounds = getEnemyBounds(enemy);
    const playerBounds = getBounds(player.shape, player.x, player.y);
    return (
      enemyBounds.left < playerBounds.right &&
      enemyBounds.right > playerBounds.left &&
      enemyBounds.top < playerBounds.bottom &&
      enemyBounds.bottom > playerBounds.top
    );
  }

  function moveEnemyHorizontal(state, enemy, dt) {
    const previousX = enemy.x;
    enemy.x += enemy.vx * dt;
    let bounds = getEnemyBounds(enemy);
    for (const platform of state.platforms) {
      if (platform.oneWay || !boundsOverlap(bounds, platform)) {
        continue;
      }
      if (enemy.vx > 0 && previousX + enemy.halfWidth <= platform.x + 0.001) {
        enemy.x = platform.x - enemy.halfWidth;
      } else if (enemy.vx < 0 && previousX - enemy.halfWidth >= platform.x + platform.w - 0.001) {
        enemy.x = platform.x + platform.w + enemy.halfWidth;
      } else {
        const moveLeft = bounds.right - platform.x;
        const moveRight = platform.x + platform.w - bounds.left;
        if (moveLeft < moveRight) {
          enemy.x -= moveLeft;
        } else {
          enemy.x += moveRight;
        }
      }
      enemy.vx = 0;
      bounds = getEnemyBounds(enemy);
    }
    const width = state.width || WIDTH;
    if (enemy.x < enemy.halfWidth) {
      enemy.x = enemy.halfWidth;
      if (enemy.vx < 0) {
        enemy.vx = 0;
      }
    }
    if (enemy.x > width - enemy.halfWidth) {
      enemy.x = width - enemy.halfWidth;
      if (enemy.vx > 0) {
        enemy.vx = 0;
      }
    }
  }

  function moveEnemyVertical(state, enemy, dt) {
    const previousY = enemy.y;
    enemy.vy = Math.min(enemy.vy + GRAVITY * dt, MAX_FALL_SPEED);
    enemy.y += enemy.vy * dt;
    enemy.onGround = false;
    let bounds = getEnemyBounds(enemy);
    for (const platform of state.platforms) {
      if (platform.oneWay && (enemy.vy < 0 || previousY + enemy.halfHeight > platform.y + 0.001)) {
        continue;
      }
      if (!boundsOverlap(bounds, platform)) {
        continue;
      }
      if (enemy.vy >= 0 && previousY + enemy.halfHeight <= platform.y + 0.001) {
        enemy.y = platform.y - enemy.halfHeight;
        enemy.vy = 0;
        enemy.onGround = true;
      } else if (enemy.vy < 0 && previousY - enemy.halfHeight >= platform.y + platform.h - 0.001) {
        enemy.y = platform.y + platform.h + enemy.halfHeight;
        enemy.vy = 0;
      } else {
        const moveUp = bounds.bottom - platform.y;
        const moveDown = platform.y + platform.h - bounds.top;
        if (enemy.vy >= 0 || moveUp < moveDown) {
          enemy.y -= moveUp;
          enemy.onGround = true;
        } else {
          enemy.y += moveDown;
        }
        enemy.vy = 0;
      }
      bounds = getEnemyBounds(enemy);
    }
    const height = state.height || HEIGHT;
    if (enemy.y < enemy.halfHeight) {
      enemy.y = enemy.halfHeight;
      if (enemy.vy < 0) {
        enemy.vy = 0;
      }
    }
    if (enemy.y > height - enemy.halfHeight) {
      enemy.y = height - enemy.halfHeight;
      if (enemy.vy > 0) {
        enemy.vy = 0;
      }
      enemy.onGround = true;
    }
  }

  function spawnBossBullet(state, enemy, angle, speed, radius = 7) {
    state.bullets.push({
      x: enemy.x + Math.cos(angle) * 42,
      y: enemy.y + Math.sin(angle) * 42,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 5,
      radius,
      color: "#ff9b71"
    });
  }

  function updateBoss(state, enemy, dt) {
    const player = state.player;
    enemy.animation += dt;
    const healthRatio = enemy.health / enemy.maxHealth;
    const nextPhase = healthRatio <= 1 / 3 ? 3 : healthRatio <= 2 / 3 ? 2 : 1;
    if (nextPhase !== enemy.phase) {
      enemy.phase = nextPhase;
      enemy.patternTimer = 0.65;
      spawnParticles(state, enemy.x, enemy.y, "#ff9b71", 16);
    }
    const movement = enemy.phase === 3 ? 70 : enemy.phase === 2 ? 50 : 30;
    enemy.x = enemy.baseX + Math.sin(enemy.animation * (enemy.phase === 3 ? 2.2 : 1.4)) * movement;
    enemy.y = enemy.baseY + Math.sin(enemy.animation * 2) * 12;
    enemy.facing = Math.sign(player.x - enemy.x || 1);
    enemy.patternTimer -= dt;
    if (enemy.patternTimer > 0) {
      return;
    }
    const aim = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    if (enemy.phase === 1) {
      spawnBossBullet(state, enemy, aim, 230);
      enemy.patternTimer = 1.35;
    } else if (enemy.phase === 2) {
      for (const offset of [-0.22, 0, 0.22]) {
        spawnBossBullet(state, enemy, aim + offset, 250);
      }
      enemy.patternTimer = 1.15;
    } else {
      for (let index = 0; index < 8; index += 1) {
        spawnBossBullet(state, enemy, (index * Math.PI) / 4 + enemy.animation * 0.35, 220, 8);
      }
      spawnBossBullet(state, enemy, aim, 290, 8);
      enemy.patternTimer = 0.95;
    }
  }

  function updateEnemies(state, dt) {
    const player = state.player;
    for (const enemy of state.enemies) {
      if (!enemy.alive) {
        continue;
      }
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      if (enemy.type === "rusher") {
        const distanceX = player.x - enemy.x;
        const distanceY = player.y - enemy.y;
        if (Math.abs(distanceX) < 520 && Math.abs(distanceY) < 120) {
          enemy.facing = Math.sign(distanceX || 1);
          enemy.vx = enemy.facing * 260;
        } else {
          enemy.vx *= Math.pow(0.95, dt * 60);
        }
        moveEnemyHorizontal(state, enemy, dt);
        moveEnemyVertical(state, enemy, dt);
      } else if (enemy.type === "hoppler") {
        enemy.jumpTimer -= dt;
        if (enemy.onGround) {
          enemy.vx *= Math.pow(0.9, dt * 60);
          if (enemy.jumpTimer <= 0) {
            const distanceX = player.x - enemy.x;
            enemy.facing = Math.sign(distanceX || 1);
            enemy.vx = enemy.facing * 190;
            enemy.vy = -560;
            enemy.onGround = false;
            enemy.jumpTimer = 1.5;
          }
        }
        moveEnemyHorizontal(state, enemy, dt);
        moveEnemyVertical(state, enemy, dt);
      } else if (enemy.type === "turret") {
        moveEnemyVertical(state, enemy, dt);
        enemy.facing = Math.sign(player.x - enemy.x || 1);
        enemy.fireTimer -= dt;
        if (enemy.fireTimer <= 0) {
          const aim = Math.atan2(player.y - enemy.y, player.x - enemy.x);
          for (const offset of [-0.18, 0, 0.18]) {
            const angle = aim + offset;
            state.bullets.push({
              x: enemy.x + Math.cos(angle) * 30,
              y: enemy.y + Math.sin(angle) * 30,
              vx: Math.cos(angle) * 230,
              vy: Math.sin(angle) * 230,
              life: 4,
              radius: 6,
              color: "#ff9b71"
            });
          }
          enemy.fireTimer = 2.2;
        }
      } else if (enemy.type === "orbiter") {
        enemy.animation += dt;
        enemy.x = enemy.baseX + Math.cos(enemy.animation * enemy.orbitSpeed) * enemy.orbitRangeX;
        enemy.y = enemy.baseY + Math.sin(enemy.animation * enemy.orbitSpeed) * enemy.orbitRangeY;
        enemy.facing = Math.sign(player.x - enemy.x || 1);
        enemy.fireTimer -= dt;
        if (enemy.fireTimer <= 0) {
          const aim = Math.atan2(player.y - enemy.y, player.x - enemy.x);
          state.bullets.push({
            x: enemy.x + Math.cos(aim) * 24,
            y: enemy.y + Math.sin(aim) * 24,
            vx: Math.cos(aim) * 210,
            vy: Math.sin(aim) * 210,
            life: 4,
            radius: 6,
            color: "#72e4f5"
          });
          enemy.fireTimer = 2.0;
        }
      } else if (enemy.type === "boss") {
        updateBoss(state, enemy, dt);
      } else {
        enemy.fireTimer -= dt;
        if (enemy.fireTimer <= 0) {
          const distanceX = player.x - enemy.x;
          const distanceY = player.y - enemy.y;
          const distance = Math.hypot(distanceX, distanceY);
          if (distance > 0 && distance < 780) {
            const speed = 260;
            state.bullets.push({
              x: enemy.x + Math.sign(distanceX || 1) * 26,
              y: enemy.y - 8,
              vx: (distanceX / distance) * speed,
              vy: (distanceY / distance) * speed,
              life: 4,
              radius: 6
            });
          }
          enemy.fireTimer = 1.7;
        }
      }
      if (enemy.type !== "sentry" && enemy.type !== "boss" && enemyOverlapsPlayer(state, enemy)) {
        const player = state.player;
        const facingEnemy = (enemy.x - player.x) * player.facing >= 0;
        if (player.blocking && facingEnemy) {
          state.blocked += 1;
          player.invulnerable = 0.25;
          enemy.vx *= -0.5;
        } else {
          damagePlayer(state, enemy.x);
        }
      }
    }
  }

  function isHazardActive(state, hazard) {
    if (hazard.type !== "laser") {
      return true;
    }
    const period = hazard.period || 3;
    const activeFor = hazard.activeFor ?? period / 2;
    const offset = hazard.offset || 0;
    const time = (((state.time || 0) + offset) % period + period) % period;
    return time < activeFor;
  }

  function updateHazards(state) {
    if (state.status !== "playing") {
      return;
    }
    const player = state.player;
    const bounds = getBounds(player.shape, player.x, player.y);
    for (const hazard of state.hazards || []) {
      if (player.invulnerable > 0 || !isHazardActive(state, hazard) || !boundsOverlap(bounds, hazard)) {
        continue;
      }
      const sourceX = hazard.x + hazard.w / 2;
      const fromFront = (sourceX - player.x) * player.facing >= 0;
      if (hazard.type === "laser" && player.shape === "square" && player.blocking && fromFront) {
        state.blocked += 1;
        player.invulnerable = 0.25;
        spawnParticles(state, sourceX, hazard.y + hazard.h / 2, "#72e4f5", 6);
      } else {
        damagePlayer(state, sourceX);
      }
    }
  }

  function updateBullets(state, dt) {
    const player = state.player;
    for (const bullet of state.bullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (
        bullet.life <= 0 ||
        bullet.x < 0 ||
        bullet.x > (state.width || WIDTH) ||
        bullet.y < 0 ||
        bullet.y > (state.height || HEIGHT)
      ) {
        bullet.dead = true;
        continue;
      }
      const hitPlatform = state.platforms.some(
        (platform) =>
          bullet.x > platform.x &&
          bullet.x < platform.x + platform.w &&
          bullet.y > platform.y &&
          bullet.y < platform.y + platform.h
      );
      if (hitPlatform) {
        bullet.dead = true;
        continue;
      }
      const bounds = getBounds(player.shape, player.x, player.y);
      const hitPlayer =
        bullet.x + bullet.radius > bounds.left &&
        bullet.x - bullet.radius < bounds.right &&
        bullet.y + bullet.radius > bounds.top &&
        bullet.y - bullet.radius < bounds.bottom;
      if (!hitPlayer) {
        continue;
      }
      bullet.dead = true;
      const fromFront = (bullet.x - player.x) * player.facing >= 0;
      if (player.shape === "square" && player.blocking && fromFront) {
        state.blocked += 1;
        spawnParticles(state, bullet.x, bullet.y, "#72e4f5", 6);
      } else {
        damagePlayer(state, bullet.x);
      }
    }
    state.bullets = state.bullets.filter((bullet) => !bullet.dead);
  }

  function updateParticles(state, dt) {
    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      particle.vx *= Math.pow(0.98, dt * 60);
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);
  }

  function getActiveHint(state) {
    const hint = state.hints && state.hints[state.hintIndex];
    if (!hint || state.player.x < hint.x) {
      return null;
    }
    return hint;
  }

  function updateTutorial(state) {
    if (!state.hints || state.hints.length === 0) {
      return;
    }
    const actions = state.tutorialActions || {};
    while (state.hintIndex < state.hints.length) {
      const hint = state.hints[state.hintIndex];
      if (state.player.x < hint.x) {
        break;
      }
      const actionDone = !hint.action || Boolean(actions[hint.action]);
      const until = hint.until ?? hint.x;
      if (state.player.x < until || !actionDone) {
        break;
      }
      state.hintIndex += 1;
    }
  }

  function update(state, dt, input = {}) {
    if (state.status !== "playing") {
      state.switchBuffer = null;
      updateParticles(state, dt);
      return;
    }
    state.time = (state.time || 0) + dt;
    updatePlatforms(state, dt);
    updatePlayer(state, dt, input);
    updateTutorial(state);
    updateEnemies(state, dt);
    updateBullets(state, dt);
    updateHazards(state);
    updateParticles(state, dt);
    const playerBounds = getBounds(state.player.shape, state.player.x, state.player.y);
    const atGoal = boundsOverlap(playerBounds, state.goal);
    const enemiesDefeated = state.enemies.every((enemy) => !enemy.alive);
    if (state.status === "playing" && atGoal && enemiesDefeated) {
      state.status = "won";
    }
    if (state.status !== "playing") {
      state.switchBuffer = null;
    }
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      WIDTH,
      HEIGHT,
      LEVELS: levelManager.LEVELS,
      SHAPE_METRICS,
      createState,
      getNextLevelIndex,
      getCameraX,
      getCameraY,
      getBounds,
      canOccupy,
      switchShape,
      tryJump,
      tryAttack,
      updatePlayer,
      updatePlatforms,
      updateEnemies,
      updateBullets,
      updateHazards,
      isHazardActive,
      getActiveHint,
      updateTutorial,
      update
    };
    return;
  }

  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    return;
  }
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }
  const keybindManager = window.ShapeShiftKeybinds;
  const keybinds = keybindManager.loadKeybinds();
  const customLevelManager = window.ShapeShiftCustomLevels;
  const requestedLevelId = new URLSearchParams(window.location.search).get("level");
  const requestedCustomLevel = requestedLevelId && customLevelManager
    ? customLevelManager.getLevel(requestedLevelId)
    : null;
  if (requestedCustomLevel) {
    levelManager.registerLevel(requestedCustomLevel);
  }
  const ui = {
    levelLabel: document.getElementById("levelLabel"),
    shapeLabel: document.getElementById("shapeLabel"),
    healthLabel: document.getElementById("healthLabel"),
    speedLabel: document.getElementById("speedLabel"),
    objectiveLabel: document.getElementById("objectiveLabel"),
    tutorialHint: document.getElementById("tutorialHint"),
    tutorialHintTitle: document.getElementById("tutorialHintTitle"),
    tutorialHintText: document.getElementById("tutorialHintText"),
    bufferStatus: document.getElementById("bufferStatus"),
    message: document.getElementById("gameMessage"),
    messageEyebrow: document.getElementById("messageEyebrow"),
    messageTitle: document.getElementById("messageTitle"),
    messageText: document.getElementById("messageText"),
    upgradeOptions: document.getElementById("upgradeOptions"),
    roomMapOptions: document.getElementById("roomMapOptions"),
    restartButton: document.getElementById("restartButton"),
    resetButton: document.getElementById("resetButton"),
    settingsDialog: document.getElementById("settingsDialog"),
    settingsButton: document.getElementById("settingsButton"),
    closeSettingsButton: document.getElementById("closeSettingsButton"),
    doneSettingsButton: document.getElementById("doneSettingsButton"),
    resetKeybindsButton: document.getElementById("resetKeybindsButton"),
    keybindList: document.getElementById("keybindList"),
    settingsStatus: document.getElementById("settingsStatus")
  };
  const shapeButtons = Array.from(document.querySelectorAll("[data-shape]"));
  const input = { left: false, right: false, block: false };
  let keyboardBlock = false;
  let mouseBlock = false;
  let rebindingAction = null;
  let runUpgrades = [];
  let upgradeChoices = [];
  let roomChoices = [];
  let state = createState(requestedCustomLevel ? requestedCustomLevel.id : 0);
  let shownStatus = "playing";
  let accumulator = 0;
  let previousTime = performance.now();
  let cameraX = 0;
  let cameraY = 0;

  function syncBlock() {
    input.block = keyboardBlock || mouseBlock;
  }

  function clearInput() {
    input.left = false;
    input.right = false;
    keyboardBlock = false;
    mouseBlock = false;
    syncBlock();
  }

  function showMessage(eyebrow, title, text) {
    ui.messageEyebrow.textContent = eyebrow;
    ui.messageTitle.textContent = title;
    ui.messageText.textContent = text;
    ui.message.hidden = false;
  }

  function hideUpgradeDraft() {
    upgradeChoices = [];
    ui.upgradeOptions.replaceChildren();
    ui.upgradeOptions.hidden = true;
    ui.restartButton.hidden = false;
    ui.message.classList.toggle("upgrade-draft", false);
  }

  function showUpgradeDraft() {
    upgradeChoices = upgradeManager.drawUpgradeChoices();
    ui.upgradeOptions.replaceChildren();
    ui.message.classList.toggle("upgrade-draft", true);
    for (const upgrade of upgradeChoices) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "upgrade-button";
      button.dataset.upgrade = upgrade.id;
      const name = document.createElement("strong");
      name.textContent = upgrade.name;
      const description = document.createElement("span");
      description.textContent = upgrade.description;
      button.append(name, description);
      button.addEventListener("click", () => chooseUpgrade(upgrade.id));
      ui.upgradeOptions.append(button);
    }
    ui.upgradeOptions.hidden = upgradeChoices.length === 0;
    ui.restartButton.hidden = upgradeChoices.length > 0;
  }

  function chooseUpgrade(upgradeId) {
    if (state.status !== "won" || levelManager.getNextLevels(state.levelIndex).length === 0) {
      return;
    }
    if (!upgradeChoices.some((upgrade) => upgrade.id === upgradeId)) {
      return;
    }
    runUpgrades.push(upgradeId);
    hideUpgradeDraft();
    showRoomMap();
  }

  function hideRoomMap() {
    roomChoices = [];
    ui.roomMapOptions.replaceChildren();
    ui.roomMapOptions.hidden = true;
    ui.restartButton.hidden = false;
    ui.message.classList.toggle("upgrade-draft", false);
  }

  function showRoomMap() {
    roomChoices = levelManager.getNextLevels(state.levelIndex);
    ui.roomMapOptions.replaceChildren();
    ui.message.classList.toggle("upgrade-draft", true);
    for (const level of roomChoices) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "upgrade-button room-map-button";
      button.dataset.level = level.id;
      const name = document.createElement("strong");
      name.textContent = level.name;
      const description = document.createElement("span");
      description.textContent = level.description;
      const leadsDirectlyToBoss = levelManager.getNextLevels(level).some((next) => next.id === "boss-arena");
      if (level.id === "boss-arena" || leadsDirectlyToBoss) {
        button.classList.add("boss-route");
        const tag = document.createElement("small");
        tag.className = "room-map-tag";
        tag.textContent = level.id === "boss-arena" ? "FINAL BOSS" : "BOSS NEXT";
        button.append(name, description, tag);
      } else {
        button.append(name, description);
      }
      button.addEventListener("click", () => chooseRoom(level.id));
      ui.roomMapOptions.append(button);
    }
    ui.roomMapOptions.hidden = roomChoices.length === 0;
    ui.restartButton.hidden = roomChoices.length > 0;
    showMessage("Route complete", "Choose the next room", "Select a branch. Routes converge at the Boss Arena; final rooms are marked.");
  }

  function chooseRoom(levelId) {
    if (state.status !== "won" || !roomChoices.some((level) => level.id === levelId)) {
      return;
    }
    startLevel(levelId);
  }

  function getObjective() {
    const player = state.player;
    if (state.enemies.some((enemy) => enemy.alive)) {
      if (state.levelId === "momentum-gym") {
        if (player.x < 330) {
          return "Circle: roll through the tunnel";
        }
        if (player.x < 710) {
          return "Square: jump the wall";
        }
        return "Triangle: defeat the sentry";
      }
      return levelManager.getLevel(state.levelIndex).description;
    }
    return "Reach the exit";
  }

  function updateUI() {
    const player = state.player;
    ui.levelLabel.textContent = state.custom ? `Custom room · ${state.levelName}` : `Room ${state.levelIndex + 1} · ${state.levelName}`;
    ui.shapeLabel.textContent = player.shape.charAt(0).toUpperCase() + player.shape.slice(1);
    ui.healthLabel.textContent = `${player.health} / ${player.maxHealth}`;
    ui.speedLabel.textContent = String(Math.round(Math.abs(player.vx)));
    ui.objectiveLabel.textContent = getObjective();
    const activeHint = getActiveHint(state);
    ui.tutorialHint.hidden = !activeHint || state.status !== "playing";
    if (activeHint) {
      ui.tutorialHintTitle.textContent = activeHint.title;
      ui.tutorialHintText.textContent = activeHint.text;
    }
    if (state.switchBuffer) {
      const queuedShape = state.switchBuffer;
      ui.bufferStatus.hidden = false;
      ui.bufferStatus.textContent = `Queued: ${queuedShape.charAt(0).toUpperCase() + queuedShape.slice(1)} — waiting for clearance`;
    } else {
      ui.bufferStatus.hidden = true;
    }
    for (const button of shapeButtons) {
      const active = button.dataset.shape === player.shape;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
    if (state.status !== shownStatus) {
      if (state.status === "won") {
        const hasNextLevel = levelManager.getNextLevels(state.levelIndex).length > 0;
        if (hasNextLevel) {
          hideRoomMap();
          showMessage("Level complete", "Choose an upgrade", "Pick one bonus for the next room.");
          showUpgradeDraft();
        } else {
          hideUpgradeDraft();
          hideRoomMap();
          ui.restartButton.textContent = "Play again";
          showMessage(
            state.custom ? "Custom level complete" : "Run complete",
            state.custom ? "Nice work!" : state.bossDefeated ? "Boss defeated!" : "Gauntlet complete!",
            state.custom ? "Return to the level creator to keep building or play again." : "You cleared every prototype level."
          );
        }
      } else if (state.status === "dead") {
        hideUpgradeDraft();
        hideRoomMap();
        ui.restartButton.textContent = "Try again";
        showMessage("Run ended", "Try again", "The sentry got the better of you. Reset the room and try a different shape sequence.");
      }
      shownStatus = state.status;
    }
    if (state.status === "playing") {
      ui.message.hidden = true;
      ui.upgradeOptions.hidden = true;
      ui.roomMapOptions.hidden = true;
      ui.restartButton.hidden = false;
    }
  }

  function startLevel(levelOrIndex) {
    state = createState(levelOrIndex);
    for (const upgradeId of runUpgrades) {
      upgradeManager.applyUpgrade(state.player, upgradeId);
    }
    updateCamera();
    clearInput();
    hideUpgradeDraft();
    hideRoomMap();
    accumulator = 0;
    shownStatus = "playing";
    ui.message.hidden = true;
    ui.restartButton.textContent = "Try again";
    updateUI();
  }

  function resetGame() {
    if (state.status === "won" && (upgradeChoices.length > 0 || roomChoices.length > 0)) {
      return;
    }
    startLevel(state.levelIndex);
  }

  function advanceOrRestart() {
    if (state.status !== "won") {
      resetGame();
      return;
    }
    if (state.custom) {
      startLevel(state.levelId);
      return;
    }
    const nextLevels = levelManager.getNextLevels(state.levelIndex);
    if (nextLevels.length > 0 && (upgradeChoices.length > 0 || roomChoices.length > 0)) {
      return;
    }
    if (nextLevels.length === 0) {
      runUpgrades = [];
    }
    startLevel(nextLevels.length === 0 ? 0 : getNextLevelIndex(state.levelIndex));
  }

  function updateCamera() {
    cameraX = getCameraX(state.player.x, state.width || WIDTH);
    cameraY = getCameraY(state.player.y, state.height || HEIGHT);
  }

  function drawBackground() {
    const gradient = context.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "#11172b");
    gradient.addColorStop(1, "#0d1020");
    context.fillStyle = gradient;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.strokeStyle = "rgba(255, 255, 255, 0.035)";
    context.lineWidth = 1;
    const offsetX = (cameraX * 0.25) % 64;
    const offsetY = (cameraY * 0.25) % 64;
    for (let x = -offsetX; x <= WIDTH; x += 64) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, HEIGHT);
      context.stroke();
    }
    for (let y = -offsetY; y <= HEIGHT; y += 64) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(WIDTH, y);
      context.stroke();
    }
  }

  function drawPlatforms() {
    for (const platform of state.platforms) {
      const moving = Boolean(platform.moveX || platform.moveY);
      context.fillStyle = moving ? "#2d3b55" : "#252e47";
      context.fillRect(platform.x, platform.y, platform.w, platform.h);
      context.fillStyle = moving ? "#72e4f5" : "#3a4562";
      context.fillRect(platform.x, platform.y, platform.w, 4);
    }
  }

  function drawHazards() {
    for (const hazard of state.hazards || []) {
      if (hazard.type === "spikes") {
        context.fillStyle = "#ff6b6b";
        const count = Math.max(1, Math.floor(hazard.w / 20));
        const step = hazard.w / count;
        for (let index = 0; index < count; index += 1) {
          const x = hazard.x + index * step;
          context.beginPath();
          context.moveTo(x, hazard.y + hazard.h);
          context.lineTo(x + step / 2, hazard.y);
          context.lineTo(x + step, hazard.y + hazard.h);
          context.closePath();
          context.fill();
        }
        continue;
      }
      const active = isHazardActive(state, hazard);
      context.save();
      context.globalAlpha = active ? 0.9 : 0.18;
      context.fillStyle = active ? "#ff6b6b" : "#596079";
      context.fillRect(hazard.x, hazard.y, hazard.w, hazard.h);
      context.fillStyle = active ? "#f4f6fb" : "#596079";
      const centerX = hazard.x + hazard.w / 2;
      const centerY = hazard.y + hazard.h / 2;
      const points = hazard.w >= hazard.h
        ? [[hazard.x, centerY], [hazard.x + hazard.w, centerY]]
        : [[centerX, hazard.y], [centerX, hazard.y + hazard.h]];
      for (const point of points) {
        context.beginPath();
        context.arc(point[0], point[1], 6, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }
  }

  function drawGoal() {
    const unlocked = state.enemies.every((enemy) => !enemy.alive);
    context.save();
    context.fillStyle = unlocked ? "rgba(198, 245, 111, 0.14)" : "rgba(164, 172, 194, 0.08)";
    context.fillRect(state.goal.x, state.goal.y, state.goal.w, state.goal.h);
    context.strokeStyle = unlocked ? "#c6f56f" : "#596079";
    context.lineWidth = 4;
    context.strokeRect(state.goal.x, state.goal.y, state.goal.w, state.goal.h);
    context.fillStyle = unlocked ? "#c6f56f" : "#a4acc2";
    context.font = "14px monospace";
    context.textAlign = "center";
    context.fillText(unlocked ? "EXIT" : "LOCKED", state.goal.x + state.goal.w / 2, state.goal.y - 12);
    context.restore();
  }

  function getEnemyColor(enemy) {
    if (enemy.type === "boss") {
      return enemy.phase === 3 ? "#ff6b6b" : enemy.phase === 2 ? "#ff9b71" : "#f4f6fb";
    }
    if (enemy.type === "rusher") {
      return "#ff6b6b";
    }
    if (enemy.type === "hoppler") {
      return "#c6f56f";
    }
    if (enemy.type === "orbiter") {
      return "#72e4f5";
    }
    return "#ff9b71";
  }

  function drawEnemies() {
    for (const enemy of state.enemies) {
      if (!enemy.alive) {
        continue;
      }
      context.save();
      context.translate(enemy.x, enemy.y);
      if (enemy.hitFlash > 0) {
        context.globalAlpha = 0.45;
      }
      const color = getEnemyColor(enemy);
      context.fillStyle = color;
      if (enemy.type === "boss") {
        context.save();
        context.rotate(enemy.animation * 0.5);
        context.strokeStyle = color;
        context.lineWidth = 5;
        context.beginPath();
        for (let index = 0; index < 6; index += 1) {
          const angle = (index * Math.PI) / 3;
          const x = Math.cos(angle) * 44;
          const y = Math.sin(angle) * 44;
          if (index === 0) {
            context.moveTo(x, y);
          } else {
            context.lineTo(x, y);
          }
        }
        context.closePath();
        context.stroke();
        context.restore();
        context.fillStyle = color;
        context.beginPath();
        context.arc(0, 0, 28, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#0d1020";
        context.beginPath();
        context.arc(0, 0, 12, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#f4f6fb";
        context.fillRect(-6, -6, 12, 12);
      } else if (enemy.type === "rusher") {
        context.beginPath();
        context.moveTo(26 * enemy.facing, 0);
        context.lineTo(-20 * enemy.facing, -20);
        context.lineTo(-20 * enemy.facing, 20);
        context.closePath();
        context.fill();
        context.fillStyle = "#0d1020";
        context.fillRect(4 * enemy.facing - 4, -6, 8, 8);
      } else if (enemy.type === "orbiter") {
        context.strokeStyle = color;
        context.lineWidth = 4;
        context.beginPath();
        context.arc(0, 0, 20, 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = color;
        context.beginPath();
        context.arc(0, 0, 8, 0, Math.PI * 2);
        context.fill();
      } else if (enemy.type === "turret") {
        context.fillRect(-24, -24, 48, 48);
        context.fillStyle = "#0d1020";
        context.fillRect(-12, -8, 24, 8);
        context.fillStyle = color;
        context.fillRect(enemy.facing > 0 ? 18 : -42, -5, 24, 10);
        context.fillStyle = "#f4f6fb";
        context.fillRect(-8, -6, 5, 4);
        context.fillRect(3, -6, 5, 4);
      } else {
        context.fillRect(-22, -22, 44, 44);
        if (enemy.type === "hoppler") {
          context.fillRect(-14, 22, 8, 8);
          context.fillRect(6, 22, 8, 8);
        }
        context.fillStyle = "#0d1020";
        context.fillRect(-12, -8, 24, 8);
        context.fillStyle = "#f4f6fb";
        context.fillRect(-8, -6, 5, 4);
        context.fillRect(3, -6, 5, 4);
      }
      context.restore();
      const barWidth = enemy.type === "boss" ? 100 : 44;
      const barHeight = enemy.type === "boss" ? 8 : 5;
      const barX = enemy.x - barWidth / 2;
      const barY = enemy.y - (enemy.type === "boss" ? 54 : 34);
      context.fillStyle = "#0d1020";
      context.fillRect(barX, barY, barWidth, barHeight);
      context.fillStyle = color;
      context.fillRect(barX, barY, (barWidth * enemy.health) / enemy.maxHealth, barHeight);
      if (enemy.type === "boss") {
        context.save();
        context.fillStyle = color;
        context.font = "12px monospace";
        context.textAlign = "center";
        context.fillText(`BOSS · PHASE ${enemy.phase}`, enemy.x, barY - 8);
        context.restore();
      }
    }
  }

  function drawBullets() {
    context.fillStyle = "#72e4f5";
    for (const bullet of state.bullets) {
      context.fillStyle = bullet.color || "#72e4f5";
      context.beginPath();
      context.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawParticles() {
    for (const particle of state.particles) {
      context.save();
      context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      context.fillStyle = particle.color;
      context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
      context.restore();
    }
  }

  function drawPlayer() {
    const player = state.player;
    const metrics = SHAPE_METRICS[player.shape];
    context.save();
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) {
      context.globalAlpha = 0.35;
    }
    if (player.morphFlash > 0) {
      context.strokeStyle = "#f4f6fb";
      context.globalAlpha = player.morphFlash / 0.16;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(player.x, player.y, 34, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
    context.translate(player.x, player.y);
    if (player.shape === "circle") {
      context.rotate(player.angle);
      context.fillStyle = "#c6f56f";
      context.beginPath();
      context.arc(0, 0, metrics.radius, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "#0d1020";
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(metrics.radius - 4, 0);
      context.stroke();
      context.fillStyle = "#0d1020";
      context.beginPath();
      context.arc(0, 0, 4, 0, Math.PI * 2);
      context.fill();
    } else if (player.shape === "square") {
      const jumpStretch = !player.onGround && player.vy < 0 ? 1 + Math.min(0.8, (-player.vy / JUMP_SPEED) * 0.8) : 1;
      context.save();
      context.scale(1, jumpStretch);
      context.fillStyle = "#72e4f5";
      context.fillRect(-metrics.halfWidth, -metrics.halfHeight, metrics.halfWidth * 2, metrics.halfHeight * 2);
      context.strokeStyle = "#0d1020";
      context.lineWidth = 3;
      context.strokeRect(-metrics.halfWidth, -metrics.halfHeight, metrics.halfWidth * 2, metrics.halfHeight * 2);
      context.restore();
      if (player.blocking) {
        context.strokeStyle = "#f4f6fb";
        context.lineWidth = 5;
        context.beginPath();
        if (player.facing === 1) {
          context.arc(0, 0, 34, -Math.PI / 2, Math.PI / 2);
        } else {
          context.arc(0, 0, 34, Math.PI / 2, (Math.PI * 3) / 2);
        }
        context.stroke();
      }
    } else {
      context.scale(player.facing, 1);
      context.fillStyle = "#ff9b71";
      context.beginPath();
      context.moveTo(28, 0);
      context.lineTo(-20, -24);
      context.lineTo(-20, 24);
      context.closePath();
      context.fill();
      context.strokeStyle = "#0d1020";
      context.lineWidth = 3;
      context.stroke();
      if (player.attackTimer > 0) {
        context.strokeStyle = "#f4f6fb";
        context.lineWidth = 4;
        context.beginPath();
        context.arc(0, 0, 65, -0.8, 0.8);
        context.stroke();
      }
    }
    context.restore();
  }

  function draw() {
    drawBackground();
    context.save();
    context.translate(-cameraX, -cameraY);
    drawGoal();
    drawPlatforms();
    drawHazards();
    drawEnemies();
    drawBullets();
    drawParticles();
    drawPlayer();
    context.restore();
  }

  function getMappedInput(code) {
    if (code === keybinds.left || code === keybinds.leftAlt) {
      return "left";
    }
    if (code === keybinds.right || code === keybinds.rightAlt) {
      return "right";
    }
    return null;
  }

  function getShapeForCode(code) {
    if (code === keybinds.circle) {
      return "circle";
    }
    if (code === keybinds.square) {
      return "square";
    }
    if (code === keybinds.triangle) {
      return "triangle";
    }
    return null;
  }

  function updateKeybindLabels() {
    for (const element of document.querySelectorAll("[data-bind]")) {
      const action = element.dataset.bind;
      if (keybinds[action]) {
        element.textContent = keybindManager.formatKey(keybinds[action]);
      }
    }
  }

  function renderKeybinds() {
    updateKeybindLabels();
    ui.keybindList.replaceChildren();
    for (const action of Object.keys(keybindManager.DEFAULT_KEYBINDS)) {
      const row = document.createElement("div");
      row.className = "keybind-row";
      const label = document.createElement("span");
      label.textContent = keybindManager.ACTION_LABELS[action];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "keybind-button";
      button.dataset.action = action;
      button.textContent = rebindingAction === action ? "Press a key…" : keybindManager.formatKey(keybinds[action]);
      button.classList.toggle("listening", rebindingAction === action);
      button.setAttribute("aria-label", `Change ${keybindManager.ACTION_LABELS[action]} binding`);
      button.addEventListener("click", () => startRebinding(action));
      row.append(label, button);
      ui.keybindList.append(row);
    }
  }

  function startRebinding(action) {
    rebindingAction = action;
    ui.settingsStatus.textContent = `Press a key for ${keybindManager.ACTION_LABELS[action]}…`;
    renderKeybinds();
    const button = ui.keybindList.querySelector(`[data-action="${action}"]`);
    if (button) {
      button.focus();
    }
  }

  function cancelRebinding() {
    rebindingAction = null;
    renderKeybinds();
    ui.settingsStatus.textContent = "Rebinding cancelled.";
  }

  function openSettings() {
    clearInput();
    rebindingAction = null;
    renderKeybinds();
    ui.settingsStatus.textContent = "Changes save automatically.";
    if (!ui.settingsDialog.open) {
      ui.settingsDialog.showModal();
    }
  }

  function closeSettings() {
    rebindingAction = null;
    ui.settingsDialog.close();
  }

  ui.settingsButton.addEventListener("click", openSettings);
  ui.closeSettingsButton.addEventListener("click", closeSettings);
  ui.doneSettingsButton.addEventListener("click", closeSettings);
  ui.resetKeybindsButton.addEventListener("click", () => {
    rebindingAction = null;
    Object.assign(keybinds, keybindManager.DEFAULT_KEYBINDS);
    keybindManager.saveKeybinds(keybinds);
    clearInput();
    renderKeybinds();
    ui.settingsStatus.textContent = "Default keybinds restored and saved.";
  });
  ui.settingsDialog.addEventListener("close", () => {
    rebindingAction = null;
    clearInput();
    renderKeybinds();
  });
  ui.settingsDialog.addEventListener("cancel", () => {
    rebindingAction = null;
  });

  window.addEventListener(
    "keydown",
    (event) => {
      if (!ui.settingsDialog.open || !rebindingAction) {
        return;
      }
      if (event.code === "Tab") {
        ui.settingsStatus.textContent = "Tab navigates settings. Press Escape to cancel rebinding.";
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) {
        return;
      }
      if (event.code === "Escape") {
        cancelRebinding();
        return;
      }
      const action = rebindingAction;
      const duplicate = keybindManager.findDuplicate(keybinds, action, event.code);
      if (duplicate) {
        ui.settingsStatus.textContent = `${keybindManager.formatKey(event.code)} is already assigned to ${keybindManager.ACTION_LABELS[duplicate]}.`;
        return;
      }
      keybinds[action] = event.code;
      const saved = keybindManager.saveKeybinds(keybinds);
      rebindingAction = null;
      clearInput();
      renderKeybinds();
      ui.settingsStatus.textContent = saved
        ? `${keybindManager.ACTION_LABELS[action]} set to ${keybindManager.formatKey(event.code)}. Saved.`
        : `${keybindManager.ACTION_LABELS[action]} set for this session. Storage is unavailable.`;
    },
    true
  );

  window.addEventListener("keydown", (event) => {
    if (ui.settingsDialog.open) {
      return;
    }
    const mappedInput = getMappedInput(event.code);
    if (mappedInput) {
      input[mappedInput] = true;
    }
    if (event.code === keybinds.block) {
      keyboardBlock = true;
      syncBlock();
    }
    if (mappedInput || event.code === keybinds.jump) {
      event.preventDefault();
    }
    if (event.repeat) {
      return;
    }
    const shape = getShapeForCode(event.code);
    if (shape) {
      switchShape(state, shape);
    } else if (event.code === keybinds.jump) {
      tryJump(state);
    } else if (event.code === keybinds.attack) {
      tryAttack(state);
    } else if (event.code === keybinds.reset) {
      resetGame();
    }
  });

  window.addEventListener("keyup", (event) => {
    if (ui.settingsDialog.open) {
      return;
    }
    const mappedInput = getMappedInput(event.code);
    if (mappedInput) {
      input[mappedInput] = false;
    }
    if (event.code === keybinds.block) {
      keyboardBlock = false;
      syncBlock();
    }
  });

  window.addEventListener("blur", clearInput);

  canvas.addEventListener("mousedown", (event) => {
    if (event.button === 0) {
      tryAttack(state);
    } else if (event.button === 2) {
      mouseBlock = true;
      syncBlock();
      event.preventDefault();
    }
  });

  window.addEventListener("mouseup", (event) => {
    if (event.button === 2) {
      mouseBlock = false;
      syncBlock();
    }
  });

  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  for (const button of shapeButtons) {
    button.addEventListener("click", () => switchShape(state, button.dataset.shape));
  }
  ui.restartButton.addEventListener("click", advanceOrRestart);
  ui.resetButton.addEventListener("click", resetGame);
  renderKeybinds();

  function frame(time) {
    const elapsed = Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    accumulator += elapsed;
    if (ui.settingsDialog.open) {
      accumulator = 0;
    } else {
      while (accumulator >= FIXED_STEP) {
        update(state, FIXED_STEP, input);
        accumulator -= FIXED_STEP;
      }
    }
    updateCamera();
    draw();
    updateUI();
    requestAnimationFrame(frame);
  }

  updateCamera();
  updateUI();
  requestAnimationFrame(frame);
})();
