(() => {
  "use strict";

  const STORAGE_KEY = "shapeshift-gym.custom-levels.v1";
  const ID_PATTERN = /^custom-[a-z0-9][a-z0-9-]*$/i;
  const SHAPES = new Set(["circle", "square", "triangle"]);
  const ENEMY_TYPES = new Set(["sentry", "rusher", "hoppler", "turret", "orbiter", "boss"]);
  const HAZARD_TYPES = new Set(["spikes", "laser"]);
  const HINT_ACTIONS = new Set(["jump", "block", "attack", "circle"]);
  const MIN_WIDTH = 1280;
  const MIN_HEIGHT = 720;
  const MAX_WIDTH = 6000;
  const MAX_HEIGHT = 4000;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function validateRect(rect, label, width, height, errors) {
    if (!rect || typeof rect !== "object") {
      errors.push(`${label} must be an object.`);
      return;
    }
    if (![rect.x, rect.y, rect.w, rect.h].every(isFiniteNumber)) {
      errors.push(`${label} needs finite x, y, width, and height values.`);
      return;
    }
    if (rect.w <= 0 || rect.h <= 0) {
      errors.push(`${label} must have a positive width and height.`);
    }
    if (rect.x < 0 || rect.y < 0 || rect.x + rect.w > width || rect.y + rect.h > height) {
      errors.push(`${label} must stay inside the level bounds.`);
    }
  }

  function validateLevel(level) {
    const errors = [];
    if (!level || typeof level !== "object" || Array.isArray(level)) {
      return { valid: false, errors: ["Level must be an object."] };
    }
    if (typeof level.id !== "string" || !ID_PATTERN.test(level.id)) {
      errors.push("Custom level IDs must start with custom-.");
    }
    if (typeof level.name !== "string" || !level.name.trim() || level.name.length > 80) {
      errors.push("Level name is required and must be 80 characters or fewer.");
    }
    if (level.description !== undefined && (typeof level.description !== "string" || level.description.length > 240)) {
      errors.push("Description must be 240 characters or fewer.");
    }
    if (!Number.isInteger(level.width) || level.width < MIN_WIDTH || level.width > MAX_WIDTH) {
      errors.push(`Width must be a whole number from ${MIN_WIDTH} to ${MAX_WIDTH}.`);
    }
    if (!Number.isInteger(level.height) || level.height < MIN_HEIGHT || level.height > MAX_HEIGHT) {
      errors.push(`Height must be a whole number from ${MIN_HEIGHT} to ${MAX_HEIGHT}.`);
    }
    if (!Number.isInteger(level.width) || !Number.isInteger(level.height)) {
      return { valid: false, errors };
    }
    if (!Array.isArray(level.platforms) || level.platforms.length === 0) {
      errors.push("Add at least one platform.");
    } else {
      level.platforms.forEach((platform, index) => {
        validateRect(platform, `Platform ${index + 1}`, level.width, level.height, errors);
        if (!platform || typeof platform !== "object") {
          return;
        }
        for (const key of ["moveX", "moveY"]) {
          if (platform[key] !== undefined && (!isFiniteNumber(platform[key]) || platform[key] < 0)) {
            errors.push(`Platform ${index + 1} ${key} must be a non-negative number.`);
          }
        }
        if (platform.speed !== undefined && (!isFiniteNumber(platform.speed) || platform.speed <= 0)) {
          errors.push(`Platform ${index + 1} speed must be positive.`);
        }
      });
    }
    if (!level.spawn || typeof level.spawn !== "object") {
      errors.push("A spawn point is required.");
    } else {
      if (!isFiniteNumber(level.spawn.x) || !isFiniteNumber(level.spawn.y)) {
        errors.push("Spawn point needs finite x and y values.");
      } else if (level.spawn.x < 0 || level.spawn.x > level.width || level.spawn.y < 0 || level.spawn.y > level.height) {
        errors.push("Spawn point must stay inside the level bounds.");
      }
      if (!SHAPES.has(level.spawn.shape)) {
        errors.push("Spawn shape must be circle, square, or triangle.");
      }
    }
    if (!level.goal) {
      errors.push("An exit is required before saving or playtesting.");
    } else {
      validateRect(level.goal, "Goal", level.width, level.height, errors);
    }
    if (!Array.isArray(level.enemies)) {
      errors.push("Enemies must be a list.");
    } else {
      level.enemies.forEach((enemy, index) => {
        if (!enemy || typeof enemy !== "object") {
          errors.push(`Enemy ${index + 1} must be an object.`);
          return;
        }
        if (!ENEMY_TYPES.has(enemy.type)) {
          errors.push(`Enemy ${index + 1} has an unsupported type.`);
        }
        if (!isFiniteNumber(enemy.x) || !isFiniteNumber(enemy.y)) {
          errors.push(`Enemy ${index + 1} needs finite x and y values.`);
        } else if (enemy.x < 0 || enemy.x > level.width || enemy.y < 0 || enemy.y > level.height) {
          errors.push(`Enemy ${index + 1} must stay inside the level bounds.`);
        }
        if (enemy.health !== undefined && (!isFiniteNumber(enemy.health) || enemy.health <= 0)) {
          errors.push(`Enemy ${index + 1} health must be positive.`);
        }
      });
    }
    if (level.hazards !== undefined) {
      if (!Array.isArray(level.hazards)) {
        errors.push("Hazards must be a list.");
      } else {
        level.hazards.forEach((hazard, index) => {
          if (!hazard || typeof hazard !== "object" || Array.isArray(hazard)) {
            errors.push(`Hazard ${index + 1} must be an object.`);
            return;
          }
          if (!HAZARD_TYPES.has(hazard.type)) {
            errors.push(`Hazard ${index + 1} has an unsupported type.`);
          }
          validateRect(hazard, `Hazard ${index + 1}`, level.width, level.height, errors);
          if (hazard.type === "laser") {
            if (hazard.period !== undefined && (!isFiniteNumber(hazard.period) || hazard.period <= 0)) {
              errors.push(`Laser ${index + 1} period must be positive.`);
            }
            if (hazard.activeFor !== undefined && (!isFiniteNumber(hazard.activeFor) || hazard.activeFor <= 0)) {
              errors.push(`Laser ${index + 1} active time must be positive.`);
            }
          }
        });
      }
    }
    if (level.hints !== undefined) {
      if (!Array.isArray(level.hints)) {
        errors.push("Hints must be a list.");
      } else {
        level.hints.forEach((hint, index) => {
          if (!hint || typeof hint !== "object" || Array.isArray(hint)) {
            errors.push(`Hint ${index + 1} must be an object.`);
            return;
          }
          if (!isFiniteNumber(hint.x) || !isFiniteNumber(hint.until) || hint.x < 0 || hint.until < hint.x || hint.until > level.width) {
            errors.push(`Hint ${index + 1} needs valid x and until positions.`);
          }
          if (typeof hint.text !== "string" || !hint.text.trim()) {
            errors.push(`Hint ${index + 1} needs text.`);
          }
          if (hint.title !== undefined && typeof hint.title !== "string") {
            errors.push(`Hint ${index + 1} title must be text.`);
          }
          if (hint.action !== undefined && !HINT_ACTIONS.has(hint.action)) {
            errors.push(`Hint ${index + 1} has an unsupported action.`);
          }
        });
      }
    }
    return { valid: errors.length === 0, errors };
  }

  function normalizeLevel(level) {
    const result = validateLevel(level);
    if (!result.valid) {
      throw new Error(result.errors.join(" "));
    }
    const normalized = clone(level);
    normalized.custom = true;
    normalized.next = [];
    normalized.description = normalized.description || "";
    normalized.enemies = normalized.enemies.map((enemy) => {
      const normalizedEnemy = { ...enemy };
      normalizedEnemy.health = enemy.health ?? (enemy.type === "boss" ? 6 : enemy.type === "turret" || enemy.type === "orbiter" ? 2 : 1);
      return normalizedEnemy;
    });
    return normalized;
  }

  function resolveStorage(storage) {
    if (storage) {
      return storage;
    }
    try {
      return typeof localStorage !== "undefined" ? localStorage : null;
    } catch {
      return null;
    }
  }

  function readLevels(storage) {
    const target = resolveStorage(storage);
    if (!target) {
      return [];
    }
    try {
      const raw = target.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter((level) => validateLevel(level).valid).map(clone);
    } catch {
      return [];
    }
  }

  function writeLevels(levels, storage) {
    const target = resolveStorage(storage);
    if (!target) {
      throw new Error("Local storage is unavailable. Check your browser privacy settings.");
    }
    target.setItem(STORAGE_KEY, JSON.stringify(levels));
  }

  function listLevels(storage) {
    return readLevels(storage);
  }

  function getLevel(id, storage) {
    return readLevels(storage).find((level) => level.id === id) || null;
  }

  function saveLevel(level, storage) {
    const normalized = normalizeLevel(level);
    const target = resolveStorage(storage);
    if (!target) {
      throw new Error("Local storage is unavailable. Check your browser privacy settings.");
    }
    const levels = readLevels(target);
    const existingIndex = levels.findIndex((candidate) => candidate.id === normalized.id);
    if (existingIndex >= 0) {
      levels[existingIndex] = normalized;
    } else {
      levels.push(normalized);
    }
    writeLevels(levels, target);
    return clone(normalized);
  }

  function deleteLevel(id, storage) {
    const target = resolveStorage(storage);
    if (!target) {
      throw new Error("Local storage is unavailable. Check your browser privacy settings.");
    }
    const levels = readLevels(target);
    const remaining = levels.filter((level) => level.id !== id);
    if (remaining.length === levels.length) {
      return false;
    }
    writeLevels(remaining, target);
    return true;
  }

  const api = {
    STORAGE_KEY,
    MIN_WIDTH,
    MIN_HEIGHT,
    MAX_WIDTH,
    MAX_HEIGHT,
    validateLevel,
    normalizeLevel,
    listLevels,
    getLevel,
    saveLevel,
    deleteLevel
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  window.ShapeShiftCustomLevels = api;
})();
