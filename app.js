const moodPresets = {
  calm: {
    seed: "#5b8def",
    secondaryShift: 20,
    accentShift: -32,
    saturationBoost: -4,
    neutralSat: 7,
    description: "Balanced, trustworthy, and ideal for thoughtful product interfaces."
  },
  bold: {
    seed: "#ef4444",
    secondaryShift: 28,
    accentShift: 150,
    saturationBoost: 10,
    neutralSat: 10,
    description: "High-energy contrast for products that need confidence and punch."
  },
  fintech: {
    seed: "#0f766e",
    secondaryShift: -26,
    accentShift: 32,
    saturationBoost: -2,
    neutralSat: 8,
    description: "Stable, modern, and crisp for finance, analytics, and SaaS workflows."
  },
  luxury: {
    seed: "#7c3aed",
    secondaryShift: 18,
    accentShift: 48,
    saturationBoost: -6,
    neutralSat: 6,
    description: "Premium depth with elegant contrast and restrained neutrals."
  },
  playful: {
    seed: "#f59e0b",
    secondaryShift: 140,
    accentShift: -34,
    saturationBoost: 8,
    neutralSat: 11,
    description: "Friendly, expressive, and great for creator tools and consumer products."
  },
  minimal: {
    seed: "#64748b",
    secondaryShift: 12,
    accentShift: -150,
    saturationBoost: -14,
    neutralSat: 5,
    description: "Quiet, clean, and product-first with understated colour energy."
  },
  startup: {
    seed: "#2563eb",
    secondaryShift: 24,
    accentShift: 168,
    saturationBoost: 5,
    neutralSat: 9,
    description: "Fresh and sharp for software products that want credible modern energy."
  },
  warm: {
    seed: "#ea580c",
    secondaryShift: -28,
    accentShift: 42,
    saturationBoost: 4,
    neutralSat: 8,
    description: "Approachable warmth for brands that want human, active visual tone."
  }
};

const state = {
  paletteName: "Calm Interface Palette",
  mode: "Colour-led",
  keyword: "calm",
  exportType: "css",
  palette: null
};

const scaleKeys = [50,100,200,300,400,500,600,700,800,900];

const els = {
  paletteName: document.getElementById("paletteName"),
  baseColor: document.getElementById("baseColor"),
  hexInput: document.getElementById("hexInput"),
  keywordInput: document.getElementById("keywordInput"),
  presetChips: document.getElementById("presetChips"),
  generateFromColor: document.getElementById("generateFromColor"),
  generateFromKeyword: document.getElementById("generateFromKeyword"),
  shufflePalette: document.getElementById("shufflePalette"),
  activeMode: document.getElementById("activeMode"),
  activeMood: document.getElementById("activeMood"),
  swatchCount: document.getElementById("swatchCount"),
  savedPalettes: document.getElementById("savedPalettes"),
  savePalette: document.getElementById("savePalette"),
  heroTitle: document.getElementById("heroTitle"),
  heroDescription: document.getElementById("heroDescription"),
  paletteGrid: document.getElementById("paletteGrid"),
  exportOutput: document.getElementById("exportOutput"),
  copyCurrentExport: document.getElementById("copyCurrentExport"),
  downloadJson: document.getElementById("downloadJson"),
  toast: document.getElementById("toast"),
  tabs: document.querySelectorAll(".tab")
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeHex(hex) {
  let value = (hex || "").trim();
  if (!value.startsWith("#")) value = `#${value}`;
  const valid = /^#([0-9a-fA-F]{6})$/;
  return valid.test(value) ? value.toLowerCase() : null;
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const bigint = parseInt(clean, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255
  };
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b]
    .map((x) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0"))
    .join("")}`;
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s;
  let l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      default:
        h = ((r - g) / d + 4) * 60;
    }
  }

  return {
    h: Math.round(h || 0),
    s: Math.round((s || 0) * 100),
    l: Math.round(l * 100)
  };
}

function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function getTextColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.64 ? "#0b1324" : "#ffffff";
}

function hashString(input) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = input.charCodeAt(i) + ((hash << 5) - hash);
    hash |= 0;
  }
  return Math.abs(hash);
}

function keywordToSeed(keyword) {
  const key = (keyword || "").trim().toLowerCase();
  if (!key) return moodPresets.calm.seed;
  if (moodPresets[key]) return moodPresets[key].seed;

  const hash = hashString(key);
  const hue = hash % 360;
  const sat = 55 + (hash % 18);
  const light = 48 + (hash % 8);
  return hslToHex(hue, sat, light);
}

function getMoodConfig(keyword) {
  const key = (keyword || "").trim().toLowerCase();
  if (moodPresets[key]) return { ...moodPresets[key], label: key };

  const hash = hashString(key || "custom");
  return {
    seed: keywordToSeed(key),
    secondaryShift: (hash % 40) - 20,
    accentShift: 120 + (hash % 90),
    saturationBoost: (hash % 12) - 6,
    neutralSat: 6 + (hash % 5),
    description: "Custom keyword translated into a UI-friendly system with balanced contrast.",
    label: key || "custom"
  };
}

function makeScale(h, s, baseL) {
  const lightnessMap = {
    50: 98, 100: 95, 200: 89, 300: 81, 400: 69,
    500: baseL,
    600: clamp(baseL - 8, 16, 92),
    700: clamp(baseL - 16, 12, 90),
    800: clamp(baseL - 24, 10, 88),
    900: clamp(baseL - 32, 8, 86)
  };

  const satOffsets = {
    50: -28, 100: -22, 200: -16, 300: -10, 400: -4,
    500: 0, 600: 4, 700: 7, 800: 9, 900: 11
  };

  const scale = {};
  scaleKeys.forEach((key) => {
    scale[key] = hslToHex(
      h,
      clamp(s + satOffsets[key], 6, 95),
      lightnessMap[key]
    );
  });
  return scale;
}

function makeNeutralScale(h, neutralSat = 8) {
  const lightness = {
    50: 98, 100: 96, 200: 91, 300: 84, 400: 69,
    500: 54, 600: 42, 700: 31, 800: 20, 900: 11
  };
  const scale = {};
  scaleKeys.forEach((key) => {
    scale[key] = hslToHex(h, clamp(neutralSat, 2, 16), lightness[key]);
  });
  return scale;
}

function makeSemantic() {
  const build = (h, s, l) => makeScale(h, s, l);
  return {
    success: build(145, 58, 42),
    warning: build(30, 88, 50),
    error: build(5, 78, 50),
    info: build(205, 78, 48)
  };
}

function formatTitle(input) {
  if (!input) return "Generated Palette";
  return input
    .split(" ")
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function buildPalette({ baseHex, keyword, useKeywordSeed = false }) {
  const mood = getMoodConfig(keyword);
  const sourceHex = useKeywordSeed ? mood.seed : baseHex;
  const source = hexToHsl(sourceHex);

  const primaryHue = source.h;
  const primarySat = clamp(source.s + mood.saturationBoost, 18, 90);
  const primaryL = clamp(source.l, 44, 58);

  const secondaryHue = (primaryHue + mood.secondaryShift + 360) % 360;
  const accentHue = (primaryHue + mood.accentShift + 360) % 360;

  const secondarySat = clamp(primarySat - 4, 24, 86);
  const accentSat = clamp(primarySat + 6, 28, 92);

  const neutralHue = (primaryHue + 6) % 360;

  return {
    meta: {
      title: state.paletteName || `${formatTitle(keyword || "custom")} Interface Palette`,
      keyword: mood.label,
      description: mood.description,
      baseHex: sourceHex,
      mode: useKeywordSeed ? "Keyword-led" : "Colour-led",
      createdAt: new Date().toISOString()
    },
    primary: makeScale(primaryHue, primarySat, primaryL),
    secondary: makeScale(secondaryHue, secondarySat, clamp(primaryL + 2, 44, 60)),
    accent: makeScale(accentHue, accentSat, clamp(primaryL + 1, 44, 60)),
    neutral: makeNeutralScale(neutralHue, mood.neutralSat),
    semantic: makeSemantic()
  };
}

function paletteToCssVariables(palette) {
  const lines = [":root {"];
  ["primary", "secondary", "accent", "neutral"].forEach(group => {
    scaleKeys.forEach(key => {
      lines.push(`  --${group}-${key}: ${palette[group][key]};`);
    });
  });

  ["success", "warning", "error", "info"].forEach(group => {
    scaleKeys.forEach(key => {
      lines.push(`  --${group}-${key}: ${palette.semantic[group][key]};`);
    });
  });

  lines.push("}");
  return lines.join("\n");
}

function paletteToHexList(palette) {
  const sections = [];
  ["primary", "secondary", "accent", "neutral"].forEach(group => {
    sections.push(group.toUpperCase());
    scaleKeys.forEach(key => sections.push(`${key}: ${palette[group][key]}`));
    sections.push("");
  });

  ["success", "warning", "error", "info"].forEach(group => {
    sections.push(`SEMANTIC / ${group.toUpperCase()}`);
    scaleKeys.forEach(key => sections.push(`${key}: ${palette.semantic[group][key]}`));
    sections.push("");
  });

  return sections.join("\n");
}

function paletteToTailwind(palette) {
  const serializeScale = (obj) => {
    const lines = scaleKeys.map(key => `        ${key}: "${obj[key]}"`);
    return "{\n" + lines.join(",\n") + "\n      }";
  };

  return `export default {
  theme: {
    extend: {
      colors: {
        primary: ${serializeScale(palette.primary)},
        secondary: ${serializeScale(palette.secondary)},
        accent: ${serializeScale(palette.accent)},
        neutral: ${serializeScale(palette.neutral)},
        success: ${serializeScale(palette.semantic.success)},
        warning: ${serializeScale(palette.semantic.warning)},
        error: ${serializeScale(palette.semantic.error)},
        info: ${serializeScale(palette.semantic.info)}
      }
    }
  }
};`;
}

function renderPalette(palette) {
  const groups = [
    ["primary", "Primary"],
    ["secondary", "Secondary"],
    ["accent", "Accent"],
    ["neutral", "Neutral"],
    ["semantic", "Semantic"]
  ];

  els.paletteGrid.innerHTML = "";

  groups.forEach(([key, label]) => {
    const col = document.createElement("div");
    col.className = "palette-column";
    const title = document.createElement("h4");
    title.textContent = label;
    col.appendChild(title);

    const list = document.createElement("div");
    list.className = "swatch-list";

    if (key !== "semantic") {
      scaleKeys.forEach(shade => {
        const hex = palette[key][shade];
        list.appendChild(createSwatch(`${key}-${shade}`, hex, shade));
      });
    } else {
      ["success", "warning", "error", "info"].forEach(name => {
        const hex = palette.semantic[name][500];
        list.appendChild(createSwatch(name, hex, "500"));
      });
    }

    col.appendChild(list);
    els.paletteGrid.appendChild(col);
  });

  const count = (4 * scaleKeys.length) + 4;
  els.swatchCount.textContent = String(count);
}

function createSwatch(label, hex, shade) {
  const swatch = document.createElement("button");
  swatch.type = "button";
  swatch.className = "swatch";
  swatch.style.background = hex;
  swatch.style.color = getTextColor(hex);
  swatch.innerHTML = `<strong>${shade}</strong><span>${hex}</span>`;
  swatch.title = `Copy ${hex}`;
  swatch.addEventListener("click", async () => {
    await copyText(hex);
    showToast(`Copied ${hex}`);
  });
  return swatch;
}

function applyPaletteToPreview(palette) {
  const root = document.documentElement;

  ["primary", "secondary", "accent", "neutral"].forEach(group => {
    scaleKeys.forEach(key => {
      root.style.setProperty(`--${group}-${key}`, palette[group][key]);
    });
  });

  ["success", "warning", "error", "info"].forEach(group => {
    scaleKeys.forEach(key => {
      root.style.setProperty(`--${group}-${key}`, palette.semantic[group][key]);
    });
    root.style.setProperty(`--${group}-500`, palette.semantic[group][500]);
  });

  root.style.setProperty("--secondary-500", palette.secondary[500]);
  root.style.setProperty("--accent-500", palette.accent[500]);
}

function updateMeta(palette) {
  els.activeMode.textContent = palette.meta.mode;
  els.activeMood.textContent = palette.meta.keyword || "custom";
  els.heroTitle.textContent = palette.meta.title;
  els.heroDescription.textContent = `${palette.meta.description} Base source: ${palette.meta.baseHex}.`;
}

function renderExport() {
  const palette = state.palette;
  if (!palette) return;

  let output = "";
  if (state.exportType === "css") output = paletteToCssVariables(palette);
  if (state.exportType === "hex") output = paletteToHexList(palette);
  if (state.exportType === "tailwind") output = paletteToTailwind(palette);

  els.exportOutput.textContent = output;
}

function setActiveTab() {
  els.tabs.forEach(tab => {
    tab.classList.toggle("active", tab.dataset.export === state.exportType);
  });
}

function savePaletteToStorage() {
  if (!state.palette) return;
  const list = getSavedPalettes();
  const item = {
    id: crypto.randomUUID(),
    name: state.palette.meta.title,
    keyword: state.palette.meta.keyword,
    palette: state.palette,
    savedAt: new Date().toISOString()
  };
  list.unshift(item);
  localStorage.setItem("paletteforge_saved", JSON.stringify(list.slice(0, 30)));
  renderSavedPalettes();
  showToast("Palette saved locally");
}

function getSavedPalettes() {
  try {
    return JSON.parse(localStorage.getItem("paletteforge_saved") || "[]");
  } catch {
    return [];
  }
}

function renderSavedPalettes() {
  const list = getSavedPalettes();
  els.savedPalettes.innerHTML = "";

  if (!list.length) {
    els.savedPalettes.innerHTML = `<div class="saved-empty">No saved palettes yet.</div>`;
    return;
  }

  list.forEach(item => {
    const wrapper = document.createElement("div");
    wrapper.className = "saved-item";

    const info = document.createElement("div");
    info.className = "saved-item-info";
    info.innerHTML = `
      <strong>${escapeHtml(item.name)}</strong>
      <span>${escapeHtml(item.keyword || "custom")} • ${new Date(item.savedAt).toLocaleDateString()}</span>
    `;

    const actions = document.createElement("div");
    actions.className = "saved-item-actions";

    const loadBtn = document.createElement("button");
    loadBtn.className = "icon-btn";
    loadBtn.innerHTML = "↺";
    loadBtn.title = "Load";
    loadBtn.addEventListener("click", () => {
      state.palette = item.palette;
      state.paletteName = item.palette.meta.title;
      state.keyword = item.palette.meta.keyword;
      els.paletteName.value = item.palette.meta.title;
      els.keywordInput.value = item.palette.meta.keyword;
      els.baseColor.value = item.palette.meta.baseHex;
      els.hexInput.value = item.palette.meta.baseHex;
      renderAll();
      showToast("Palette loaded");
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "icon-btn";
    deleteBtn.innerHTML = "✕";
    deleteBtn.title = "Delete";
    deleteBtn.addEventListener("click", () => {
      const next = getSavedPalettes().filter(entry => entry.id !== item.id);
      localStorage.setItem("paletteforge_saved", JSON.stringify(next));
      renderSavedPalettes();
      showToast("Palette removed");
    });

    actions.appendChild(loadBtn);
    actions.appendChild(deleteBtn);
    wrapper.appendChild(info);
    wrapper.appendChild(actions);
    els.savedPalettes.appendChild(wrapper);
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => {
    els.toast.classList.remove("show");
  }, 2000);
}

function generate(mode) {
  const validHex = normalizeHex(els.hexInput.value) || normalizeHex(els.baseColor.value) || "#4f46e5";
  const keyword = (els.keywordInput.value || "calm").trim().toLowerCase();
  const title = (els.paletteName.value || `${formatTitle(keyword)} Interface Palette`).trim();

  state.paletteName = title;
  state.keyword = keyword;
  state.mode = mode === "keyword" ? "Keyword-led" : "Colour-led";

  els.baseColor.value = validHex;
  els.hexInput.value = validHex;

  state.palette = buildPalette({
    baseHex: validHex,
    keyword,
    useKeywordSeed: mode === "keyword"
  });

  state.palette.meta.title = title;
  renderAll();
}

function randomHex() {
  const hue = Math.floor(Math.random() * 360);
  const sat = 58 + Math.floor(Math.random() * 18);
  const light = 44 + Math.floor(Math.random() * 12);
  return hslToHex(hue, sat, light);
}

function renderAll() {
  if (!state.palette) return;
  renderPalette(state.palette);
  applyPaletteToPreview(state.palette);
  updateMeta(state.palette);
  renderExport();
  setActiveTab();
  renderSavedPalettes();
  syncPresetChipActive();
}

function syncPresetChipActive() {
  const current = (state.keyword || "").trim().toLowerCase();
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.keyword === current);
  });
}

function initPresetChips() {
  els.presetChips.innerHTML = "";
  Object.keys(moodPresets).forEach((keyword) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.dataset.keyword = keyword;
    chip.textContent = keyword;
    chip.addEventListener("click", () => {
      els.keywordInput.value = keyword;
      if (!els.paletteName.value.trim()) {
        els.paletteName.value = `${formatTitle(keyword)} Interface Palette`;
      }
      generate("keyword");
    });
    els.presetChips.appendChild(chip);
  });
}

function downloadPaletteJson() {
  if (!state.palette) return;
  const blob = new Blob([JSON.stringify(state.palette, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeName = (state.palette.meta.title || "palette")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  a.href = url;
  a.download = `${safeName || "palette"}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("JSON downloaded");
}

function bindEvents() {
  els.baseColor.addEventListener("input", (e) => {
    els.hexInput.value = e.target.value.toLowerCase();
  });

  els.hexInput.addEventListener("input", (e) => {
    const normalized = normalizeHex(e.target.value);
    if (normalized) {
      els.baseColor.value = normalized;
    }
  });

  els.paletteName.addEventListener("input", (e) => {
    state.paletteName = e.target.value.trim();
  });

  els.generateFromColor.addEventListener("click", () => generate("color"));
  els.generateFromKeyword.addEventListener("click", () => generate("keyword"));

  els.shufflePalette.addEventListener("click", () => {
    const keys = Object.keys(moodPresets);
    const randomMood = keys[Math.floor(Math.random() * keys.length)];
    const hex = randomHex();

    els.baseColor.value = hex;
    els.hexInput.value = hex;
    els.keywordInput.value = randomMood;
    els.paletteName.value = `${formatTitle(randomMood)} Interface Palette`;

    generate(Math.random() > 0.5 ? "keyword" : "color");
    showToast("New palette generated");
  });

  els.savePalette.addEventListener("click", savePaletteToStorage);

  els.copyCurrentExport.addEventListener("click", async () => {
    if (!state.palette) return;
    await copyText(els.exportOutput.textContent);
    showToast("Export copied");
  });

  els.downloadJson.addEventListener("click", downloadPaletteJson);

  els.tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      state.exportType = tab.dataset.export;
      renderExport();
      setActiveTab();
    });
  });

  els.keywordInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") generate("keyword");
  });

  els.hexInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") generate("color");
  });
}

function init() {
  els.paletteName.value = state.paletteName;
  els.keywordInput.value = state.keyword;
  els.baseColor.value = "#4f46e5";
  els.hexInput.value = "#4f46e5";

  initPresetChips();
  bindEvents();
  generate("color");
}

init();
