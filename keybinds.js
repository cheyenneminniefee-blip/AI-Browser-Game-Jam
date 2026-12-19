(() => {
  "use strict";

  const STORAGE_KEY = "shapeshift-keybinds-v1";
  const DEFAULT_KEYBINDS = Object.freeze({
    left: "KeyA",
    leftAlt: "ArrowLeft",
    right: "KeyD",
    rightAlt: "ArrowRight",
    circle: "Digit1",
    square: "Digit2",
    triangle: "Digit3",
    jump: "Space",
    attack: "KeyJ",
    block: "KeyK",
    reset: "KeyR"
  });
  const ACTION_LABELS = Object.freeze({
    left: "Move left",
    leftAlt: "Move left (alternate)",
    right: "Move right",
    rightAlt: "Move right (alternate)",
    circle: "Circle form",
    square: "Square form",
    triangle: "Triangle form",
    jump: "Square jump",
    attack: "Triangle attack",
    block: "Square block",
    reset: "Reset room"
  });
  const KEY_LABELS = Object.freeze({
    Space: "Space",
    ArrowLeft: "←",
    ArrowRight: "→",
    ArrowUp: "↑",
    ArrowDown: "↓",
    Escape: "Esc",
    Enter: "Enter",
    Tab: "Tab",
    Backspace: "Backspace",
    Delete: "Delete",
    ShiftLeft: "Shift",
    ShiftRight: "Shift",
    ControlLeft: "Ctrl",
    ControlRight: "Ctrl",
    AltLeft: "Alt",
    AltRight: "Alt",
    MetaLeft: "Meta",
    MetaRight: "Meta",
    CapsLock: "Caps Lock",
    Minus: "-",
    Equal: "=",
    BracketLeft: "[",
    BracketRight: "]",
    Semicolon: ";",
    Quote: "'",
    Comma: ",",
    Period: ".",
    Slash: "/",
    Backquote: "`"
  });

  function normalizeKeybinds(value) {
    const normalized = { ...DEFAULT_KEYBINDS };
    if (!value || typeof value !== "object") {
      return normalized;
    }
    for (const action of Object.keys(DEFAULT_KEYBINDS)) {
      if (typeof value[action] === "string" && value[action].length > 0) {
        normalized[action] = value[action];
      }
    }
    return normalized;
  }

  function getStorage(storage) {
    if (storage) {
      return storage;
    }
    if (typeof localStorage !== "undefined") {
      return localStorage;
    }
    return null;
  }

  function loadKeybinds(storage) {
    const target = getStorage(storage);
    if (!target) {
      return { ...DEFAULT_KEYBINDS };
    }
    try {
      const saved = target.getItem(STORAGE_KEY);
      return saved ? normalizeKeybinds(JSON.parse(saved)) : { ...DEFAULT_KEYBINDS };
    } catch {
      return { ...DEFAULT_KEYBINDS };
    }
  }

  function saveKeybinds(keybinds, storage) {
    const target = getStorage(storage);
    if (!target) {
      return false;
    }
    try {
      target.setItem(STORAGE_KEY, JSON.stringify(normalizeKeybinds(keybinds)));
      return true;
    } catch {
      return false;
    }
  }

  function formatKey(code) {
    if (typeof code !== "string" || code.length === 0) {
      return "Unbound";
    }
    if (KEY_LABELS[code]) {
      return KEY_LABELS[code];
    }
    if (code.startsWith("Key")) {
      return code.slice(3);
    }
    if (code.startsWith("Digit")) {
      return code.slice(5);
    }
    if (code.startsWith("Numpad")) {
      return `Num ${code.slice(6)}`;
    }
    return code.replace(/([a-z])([A-Z])/g, "$1 $2");
  }

  function findDuplicate(keybinds, action, code) {
    return (
      Object.keys(DEFAULT_KEYBINDS).find(
        (otherAction) => otherAction !== action && keybinds[otherAction] === code
      ) || null
    );
  }

  const api = {
    STORAGE_KEY,
    DEFAULT_KEYBINDS,
    ACTION_LABELS,
    normalizeKeybinds,
    loadKeybinds,
    saveKeybinds,
    formatKey,
    findDuplicate
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  window.ShapeShiftKeybinds = api;
})();
