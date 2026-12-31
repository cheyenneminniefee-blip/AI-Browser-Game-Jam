(() => {
  "use strict";

  const customLevelManager = typeof module !== "undefined" && module.exports ? require("./custom-levels.js") : window.ShapeShiftCustomLevels;
  const CIRCLE_HITBOX = 36;
  const GRID = CIRCLE_HITBOX / 2;
  const TOOL_HELP = {
    platform: "Drag on the canvas to draw a solid platform.",
    oneWay: "Drag to draw a one-way parkour platform.",
    spawn: "Click to place the player spawn.",
    goal: "Click to place or move the exit.",
    sentry: "Click to place a sentry.",
    rusher: "Click to place a charging rusher.",
    hoppler: "Click to place a jumping hoppler.",
    turret: "Click to place a spread-firing turret.",
    orbiter: "Click to place a floating orbiter.",
    boss: "Click to place a multi-phase boss.",
    erase: "Click an enemy, platform, or exit to remove it."
  };

  let idCounter = 0;

  function makeId() {
    idCounter += 1;
    return `custom-${Date.now().toString(36)}-${idCounter}`;
  }

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function snap(value) {
    return Math.round(value / GRID) * GRID;
  }

  function createDefaultLevel(id = makeId()) {
    return {
      id,
      name: "My custom room",
      description: "A custom ShapeShift Gym room.",
      custom: true,
      width: 1296,
      height: 720,
      platforms: [{ x: 0, y: 648, w: 1296, h: 72 }],
      spawn: { x: 126, y: 630, shape: "circle" },
      goal: { x: 1188, y: 576, w: 72, h: 72 },
      enemies: [{ type: "sentry", x: 936, y: 626, health: 1, fireTimer: 1.4 }],
      next: []
    };
  }

  function rectFromPoints(start, end, oneWay = false) {
    const x = Math.min(start.x, end.x);
    const y = Math.min(start.y, end.y);
    return {
      x,
      y,
      w: Math.max(GRID, Math.abs(end.x - start.x)),
      h: oneWay ? GRID : Math.max(GRID, Math.abs(end.y - start.y)),
      ...(oneWay ? { oneWay: true } : {})
    };
  }

  function clampPlatform(platform, level) {
    const x = clamp(platform.x, 0, level.width - GRID);
    const y = clamp(platform.y, 0, level.height - GRID);
    return {
      ...platform,
      x,
      y,
      w: Math.min(platform.w, level.width - x),
      h: Math.min(platform.h, level.height - y)
    };
  }

  function nearbyPlatform(point, level) {
    return level.platforms.find((candidate) =>
      point.x >= candidate.x &&
      point.x <= candidate.x + candidate.w &&
      Math.abs(point.y - candidate.y) <= GRID * 2
    );
  }

  function makeSpawn(point, level) {
    const platform = nearbyPlatform(point, level);
    return {
      x: clamp(point.x, GRID, level.width - GRID),
      y: clamp(platform ? platform.y - GRID : point.y, GRID, level.height - GRID),
      shape: "circle"
    };
  }

  function makeGoal(point, level) {
    const w = GRID * 4;
    const h = GRID * 4;
    const platform = nearbyPlatform(point, level);
    return {
      x: clamp(point.x - w / 2, 0, level.width - w),
      y: clamp(platform ? platform.y - h : point.y - h / 2, 0, level.height - h),
      w,
      h
    };
  }

  function enemyHalfHeight(type) {
    if (type === "boss") {
      return 38;
    }
    if (type === "hoppler" || type === "orbiter") {
      return 20;
    }
    if (type === "turret") {
      return 24;
    }
    return 22;
  }

  function enemyHalfWidth(type) {
    if (type === "boss") {
      return 38;
    }
    if (type === "rusher") {
      return 26;
    }
    if (type === "turret") {
      return 24;
    }
    if (type === "orbiter") {
      return 20;
    }
    return 22;
  }

  function makeEnemy(type, point, level) {
    const halfHeight = enemyHalfHeight(type);
    const halfWidth = enemyHalfWidth(type);
    const platform = nearbyPlatform(point, level);
    const y = platform ? platform.y - halfHeight : point.y;
    const enemy = {
      type,
      x: clamp(point.x, halfWidth, level.width - halfWidth),
      y: clamp(y, halfHeight, level.height - halfHeight),
      health: type === "boss" ? 6 : type === "turret" || type === "orbiter" ? 2 : 1
    };
    if (type === "sentry") {
      enemy.fireTimer = 1.4;
    }
    if (type === "turret") {
      enemy.fireTimer = 1.8;
    }
    if (type === "hoppler") {
      enemy.jumpTimer = 1.0;
    }
    if (type === "orbiter") {
      enemy.fireTimer = 2.2;
      enemy.orbitSpeed = 1.2;
      enemy.orbitRangeX = 80;
      enemy.orbitRangeY = 50;
    }
    return enemy;
  }

  function slugify(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "shapeshift-level";
  }

  function serializeLevel(level) {
    return `${JSON.stringify(customLevelManager.normalizeLevel(level), null, 2)}\n`;
  }

  function parseImportedLevels(text) {
    const parsed = JSON.parse(text);
    const candidates = Array.isArray(parsed) ? parsed : [parsed];
    if (candidates.length === 0 || candidates.length > 100) {
      throw new Error("Import one level or a list of up to 100 levels.");
    }
    return candidates.map((candidate) => {
      if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
        throw new Error("Each imported level must be an object.");
      }
      const imported = JSON.parse(JSON.stringify(candidate));
      imported.id = makeId();
      imported.custom = true;
      imported.next = [];
      return customLevelManager.normalizeLevel(imported);
    });
  }

  const api = {
    CIRCLE_HITBOX,
    GRID,
    createDefaultLevel,
    rectFromPoints,
    clampPlatform,
    makeSpawn,
    makeGoal,
    makeEnemy,
    snap,
    slugify,
    serializeLevel,
    parseImportedLevels
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }

  const canvas = document.getElementById("editorCanvas");
  if (!canvas) {
    return;
  }
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const ui = {
    name: document.getElementById("levelName"),
    description: document.getElementById("levelDescription"),
    width: document.getElementById("levelWidth"),
    height: document.getElementById("levelHeight"),
    applySize: document.getElementById("applySizeButton"),
    newLevel: document.getElementById("newLevelButton"),
    save: document.getElementById("saveLevelButton"),
    playtest: document.getElementById("playtestButton"),
    exportLevel: document.getElementById("exportLevelButton"),
    importLevel: document.getElementById("importLevelButton"),
    importInput: document.getElementById("importLevelInput"),
    delete: document.getElementById("deleteLevelButton"),
    savedLevels: document.getElementById("savedLevels"),
    status: document.getElementById("editorStatus"),
    help: document.getElementById("editorHelp"),
    stats: document.getElementById("levelStats"),
    coordinates: document.getElementById("editorCoordinates")
  };

  let level = createDefaultLevel();
  let tool = "platform";
  let dragStart = null;
  let draft = null;

  function setStatus(message, isError = false) {
    ui.status.textContent = message;
    ui.status.classList.toggle("error", isError);
  }

  function syncInputs() {
    ui.name.value = level.name;
    ui.description.value = level.description || "";
    ui.width.value = String(level.width);
    ui.height.value = String(level.height);
    ui.stats.textContent = `${level.width} × ${level.height} · ${level.platforms.length} platforms · ${level.enemies.length} enemies`;
  }

  function syncLevelFromInputs() {
    const candidate = {
      ...level,
      name: ui.name.value.trim(),
      description: ui.description.value.trim(),
      width: Number(ui.width.value),
      height: Number(ui.height.value)
    };
    const result = customLevelManager.validateLevel(candidate);
    if (!result.valid) {
      setStatus(result.errors[0], true);
      return null;
    }
    level = candidate;
    return level;
  }

  function drawPlatform(platform) {
    const moving = Boolean(platform.moveX || platform.moveY);
    context.fillStyle = moving ? "rgba(114, 228, 245, 0.12)" : platform.oneWay ? "rgba(114, 228, 245, 0.18)" : "#252e47";
    context.fillRect(platform.x, platform.y, platform.w, platform.h);
    context.strokeStyle = moving || platform.oneWay ? "#72e4f5" : "#3a4562";
    context.lineWidth = moving || platform.oneWay ? 2 : 1;
    context.setLineDash(moving || platform.oneWay ? [8, 6] : []);
    context.strokeRect(platform.x, platform.y, platform.w, platform.h);
    context.setLineDash([]);
  }

  function drawEnemy(enemy) {
    const color = enemy.type === "boss" ? "#ff6b6b" : enemy.type === "rusher" ? "#ff6b6b" : enemy.type === "hoppler" ? "#c6f56f" : enemy.type === "orbiter" ? "#72e4f5" : "#ff9b71";
    const halfWidth = enemyHalfWidth(enemy.type);
    const halfHeight = enemyHalfHeight(enemy.type);
    context.save();
    context.translate(enemy.x, enemy.y);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.lineWidth = 3;
    if (enemy.type === "hoppler") {
      context.beginPath();
      context.moveTo(0, -halfHeight);
      context.lineTo(halfWidth, halfHeight);
      context.lineTo(-halfWidth, halfHeight);
      context.closePath();
      context.fill();
    } else if (enemy.type === "boss") {
      context.strokeRect(-halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2);
      context.beginPath();
      context.arc(0, 0, 12, 0, Math.PI * 2);
      context.stroke();
    } else if (enemy.type === "orbiter") {
      context.beginPath();
      context.arc(0, 0, halfWidth, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.arc(0, 0, 6, 0, Math.PI * 2);
      context.fill();
    } else if (enemy.type === "turret") {
      context.fillRect(-halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2);
      context.fillStyle = "#0d1020";
      context.fillRect(-10, -6, 20, 6);
      context.fillStyle = color;
      context.fillRect(halfWidth - 4, -4, 16, 8);
    } else {
      context.fillRect(-halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2);
    }
    context.fillStyle = "#f4f6fb";
    context.font = "12px monospace";
    context.textAlign = "center";
    context.fillText(enemy.type.toUpperCase(), 0, -halfHeight - 8);
    context.restore();
  }

  function drawEditorHazards() {
    for (const hazard of level.hazards || []) {
      context.save();
      context.fillStyle = hazard.type === "spikes" ? "rgba(255, 107, 107, 0.65)" : "rgba(255, 107, 107, 0.25)";
      context.fillRect(hazard.x, hazard.y, hazard.w, hazard.h);
      context.fillStyle = "#ff9b71";
      context.font = "12px monospace";
      context.textAlign = "left";
      context.fillText(hazard.type === "spikes" ? "SPIKES" : "LASER", hazard.x, Math.max(12, hazard.y - 6));
      context.restore();
    }
  }

  function drawEditor() {
    if (canvas.width !== level.width) {
      canvas.width = level.width;
    }
    if (canvas.height !== level.height) {
      canvas.height = level.height;
    }
    context.fillStyle = "#0d1020";
    context.fillRect(0, 0, level.width, level.height);
    context.strokeStyle = "rgba(255, 255, 255, 0.045)";
    context.lineWidth = 1;
    for (let x = 0; x <= level.width; x += GRID) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, level.height);
      context.stroke();
    }
    for (let y = 0; y <= level.height; y += GRID) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(level.width, y);
      context.stroke();
    }
    level.platforms.forEach(drawPlatform);
    drawEditorHazards();
    if (level.goal) {
      context.fillStyle = "rgba(198, 245, 111, 0.16)";
      context.fillRect(level.goal.x, level.goal.y, level.goal.w, level.goal.h);
      context.strokeStyle = "#c6f56f";
      context.lineWidth = 3;
      context.strokeRect(level.goal.x, level.goal.y, level.goal.w, level.goal.h);
      context.fillStyle = "#c6f56f";
      context.font = "14px monospace";
      context.textAlign = "center";
      context.fillText("EXIT", level.goal.x + level.goal.w / 2, level.goal.y - 10);
    } else {
      context.fillStyle = "#a4acc2";
      context.font = "14px monospace";
      context.textAlign = "center";
      context.fillText("NO EXIT - CHOOSE EXIT TO PLACE ONE", level.width / 2, 36);
    }
    context.fillStyle = "#72e4f5";
    context.beginPath();
    context.arc(level.spawn.x, level.spawn.y, GRID, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#72e4f5";
    context.font = "12px monospace";
    context.fillText("SPAWN", level.spawn.x, level.spawn.y - 28);
    level.enemies.forEach(drawEnemy);
    if (draft) {
      context.save();
      context.strokeStyle = "#f4f6fb";
      context.lineWidth = 2;
      context.setLineDash([6, 5]);
      context.strokeRect(draft.x, draft.y, draft.w, draft.h);
      context.restore();
    }
    context.strokeStyle = "rgba(255, 255, 255, 0.2)";
    context.lineWidth = 2;
    context.strokeRect(1, 1, level.width - 2, level.height - 2);
    ui.stats.textContent = `${level.width} × ${level.height} · ${level.platforms.length} platforms · ${level.enemies.length} enemies`;
  }

  function eventPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) * (canvas.width / rect.width), 0, level.width),
      y: clamp((event.clientY - rect.top) * (canvas.height / rect.height), 0, level.height)
    };
  }

  function snappedEventPoint(event) {
    const point = eventPoint(event);
    return {
      x: clamp(snap(point.x), 0, level.width),
      y: clamp(snap(point.y), 0, level.height)
    };
  }

  function eraseAt(point) {
    if (
      level.goal &&
      point.x >= level.goal.x && point.x <= level.goal.x + level.goal.w &&
      point.y >= level.goal.y && point.y <= level.goal.y + level.goal.h
    ) {
      level.goal = null;
      setStatus("Exit removed. Choose Exit and click to place a new one.");
      return;
    }
    const enemyIndex = level.enemies.findIndex((enemy) =>
      Math.abs(enemy.x - point.x) <= enemyHalfWidth(enemy.type) + GRID &&
      Math.abs(enemy.y - point.y) <= enemyHalfHeight(enemy.type) + GRID
    );
    if (enemyIndex >= 0) {
      level.enemies.splice(enemyIndex, 1);
      setStatus("Enemy removed.");
      return;
    }
    const platformIndex = level.platforms.findIndex((platform) =>
      point.x >= platform.x && point.x <= platform.x + platform.w &&
      point.y >= platform.y && point.y <= platform.y + platform.h
    );
    if (platformIndex >= 0) {
      if (level.platforms.length === 1) {
        setStatus("Keep at least one platform in the level.", true);
        return;
      }
      level.platforms.splice(platformIndex, 1);
      setStatus("Platform removed.");
    }
  }

  function finishPlatform(event) {
    if (!dragStart) {
      return;
    }
    const end = snappedEventPoint(event);
    const platform = clampPlatform(rectFromPoints(dragStart, end, tool === "oneWay"), level);
    level.platforms.push(platform);
    dragStart = null;
    draft = null;
    setStatus(tool === "oneWay" ? "One-way platform added." : "Platform added.");
    drawEditor();
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    const point = snappedEventPoint(event);
    if (tool === "platform" || tool === "oneWay") {
      dragStart = point;
      draft = rectFromPoints(point, point, tool === "oneWay");
      if (canvas.setPointerCapture) {
        canvas.setPointerCapture(event.pointerId);
      }
      drawEditor();
      return;
    }
    if (tool === "erase") {
      eraseAt(point);
    } else if (tool === "spawn") {
      level.spawn = makeSpawn(point, level);
      setStatus("Spawn moved.");
    } else if (tool === "goal") {
      level.goal = makeGoal(point, level);
      setStatus("Exit moved.");
    } else {
      level.enemies.push(makeEnemy(tool, point, level));
      setStatus(`${tool.charAt(0).toUpperCase() + tool.slice(1)} added.`);
    }
    drawEditor();
  });

  canvas.addEventListener("pointermove", (event) => {
    const point = eventPoint(event);
    ui.coordinates.textContent = `${Math.round(point.x)}, ${Math.round(point.y)}`;
    if (!dragStart) {
      return;
    }
    const snapped = snappedEventPoint(event);
    draft = rectFromPoints(dragStart, snapped, tool === "oneWay");
    drawEditor();
  });

  canvas.addEventListener("pointerup", (event) => {
    if (dragStart) {
      event.preventDefault();
      finishPlatform(event);
    }
  });

  canvas.addEventListener("pointercancel", () => {
    dragStart = null;
    draft = null;
    drawEditor();
  });

  function setTool(nextTool) {
    tool = nextTool;
    dragStart = null;
    draft = null;
    document.querySelectorAll("[data-tool]").forEach((button) => {
      const active = button.dataset.tool === tool;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    ui.help.textContent = TOOL_HELP[tool];
    drawEditor();
  }

  function refreshSavedLevels() {
    const levels = customLevelManager.listLevels();
    ui.savedLevels.replaceChildren();
    if (levels.length === 0) {
      const empty = document.createElement("p");
      empty.className = "saved-levels-empty";
      empty.textContent = "No saved rooms yet. Save your first level to see it here.";
      ui.savedLevels.append(empty);
    }
    for (const saved of levels) {
      const item = document.createElement("article");
      item.className = "saved-level";
      const details = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = saved.name;
      const meta = document.createElement("span");
      meta.textContent = `${saved.width} × ${saved.height} · ${saved.enemies.length} enemies`;
      details.append(name, meta);
      const actions = document.createElement("div");
      actions.className = "saved-level-actions";
      const load = document.createElement("button");
      load.type = "button";
      load.textContent = "Edit";
      load.addEventListener("click", () => loadLevel(saved.id));
      const play = document.createElement("a");
      play.href = `game.html?level=${encodeURIComponent(saved.id)}`;
      play.target = "_blank";
      play.rel = "noopener";
      play.textContent = "Play";
      actions.append(load, play);
      item.append(details, actions);
      ui.savedLevels.append(item);
    }
    ui.delete.disabled = !levels.some((saved) => saved.id === level.id);
  }

  function loadLevel(id) {
    const loaded = customLevelManager.getLevel(id);
    if (!loaded) {
      setStatus("That saved level could not be found.", true);
      return;
    }
    level = loaded;
    syncInputs();
    refreshSavedLevels();
    drawEditor();
    setStatus(`Loaded “${level.name}”.`);
  }

  function saveCurrentLevel() {
    if (!syncLevelFromInputs()) {
      return null;
    }
    try {
      level = customLevelManager.saveLevel(level);
      syncInputs();
      refreshSavedLevels();
      drawEditor();
      setStatus(`Saved “${level.name}”.`);
      return level;
    } catch (error) {
      setStatus(error.message, true);
      return null;
    }
  }

  function playtestCurrentLevel() {
    const saved = saveCurrentLevel();
    if (!saved) {
      return;
    }
    const opened = window.open(`game.html?level=${encodeURIComponent(saved.id)}`, "_blank", "noopener");
    if (!opened) {
      setStatus("Saved. If the playtest was blocked, use Play in My levels.");
    }
  }

  function exportCurrentLevel() {
    if (!syncLevelFromInputs()) {
      return;
    }
    try {
      const blob = new Blob([serializeLevel(level)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${slugify(level.name)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatus(`Exported “${level.name}”.`);
    } catch (error) {
      setStatus(`Export failed: ${error.message}`, true);
    }
  }

  function importLevels(text) {
    try {
      const imported = parseImportedLevels(text);
      const existingIds = new Set(customLevelManager.listLevels().map((saved) => saved.id));
      for (const importedLevel of imported) {
        while (existingIds.has(importedLevel.id)) {
          importedLevel.id = makeId();
        }
        existingIds.add(importedLevel.id);
      }
      const saved = imported.map((importedLevel) => customLevelManager.saveLevel(importedLevel));
      level = saved[0];
      syncInputs();
      refreshSavedLevels();
      drawEditor();
      setStatus(saved.length === 1 ? `Imported “${saved[0].name}” as a new level.` : `Imported ${saved.length} levels as new rooms.`);
    } catch (error) {
      setStatus(`Import failed: ${error.message}`, true);
    }
  }

  ui.applySize.addEventListener("click", () => {
    if (syncLevelFromInputs()) {
      syncInputs();
      drawEditor();
      setStatus("Level size updated.");
    }
  });
  ui.newLevel.addEventListener("click", () => {
    level = createDefaultLevel();
    syncInputs();
    refreshSavedLevels();
    drawEditor();
    setStatus("New level ready.");
  });
  ui.save.addEventListener("click", saveCurrentLevel);
  ui.playtest.addEventListener("click", playtestCurrentLevel);
  ui.exportLevel.addEventListener("click", exportCurrentLevel);
  ui.importLevel.addEventListener("click", () => ui.importInput.click());
  ui.importInput.addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }
    try {
      importLevels(await file.text());
    } catch (error) {
      setStatus(`Import failed: ${error.message}`, true);
    }
    event.target.value = "";
  });
  ui.delete.addEventListener("click", () => {
    if (!customLevelManager.getLevel(level.id)) {
      return;
    }
    if (!window.confirm(`Delete “${level.name}” from this browser?`)) {
      return;
    }
    try {
      customLevelManager.deleteLevel(level.id);
      level.id = makeId();
      refreshSavedLevels();
      setStatus("Saved level deleted.");
    } catch (error) {
      setStatus(error.message, true);
    }
  });
  document.querySelectorAll("[data-tool]").forEach((button) => {
    button.addEventListener("click", () => setTool(button.dataset.tool));
  });

  syncInputs();
  refreshSavedLevels();
  setTool("platform");
  setStatus("Draw a platform, place a spawn and exit, then save or playtest.");
})();
