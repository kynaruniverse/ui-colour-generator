import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { APP_CONFIG } from "./config.js";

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

const scaleKeys = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

const state = {
  paletteName: "Calm Interface Palette",
  keyword: "calm",
  mode: "Colour-led",
  source: "manual",
  exportType: "css-light",
  themeView: "light",
  palette: null,
  extractedColors: [],
  supabase: null,
  user: null,
  cloudEnabled: false,
  cloudPalettes: []
};

const els = {
  paletteName: document.getElementById("paletteName"),
  baseColor: document.getElementById("baseColor"),
  hexInput: document.getElementById("hexInput"),
  keywordInput: document.getElementById("keywordInput"),
  urlInput: document.getElementById("urlInput"),
  imageInput: document.getElementById("imageInput"),
  presetChips: document.getElementById("presetChips"),
  generateFromColor: document.getElementById("generateFromColor"),
  generateFromKeyword: document.getElementById("generateFromKeyword"),
  shufflePalette: document.getElementById("shufflePalette"),
  extractFromImage: document.getElementById("extractFromImage"),
  extractFromUrl: document.getElementById("extractFromUrl"),
  extractedColors: document.getElementById("extractedColors"),
  activeMode: document.getElementById("activeMode"),
  activeMood: document.getElementById("activeMood"),
  activeSource: document.getElementById("activeSource"),
  saveModeBadge: document.getElementById("saveModeBadge"),
  contrastBadge: document.getElementById("contrastBadge"),
  contrastSummary: document.getElementById("contrastSummary"),
  authStatus: document.getElementById("authStatus"),
  authEmail: document.getElementById("authEmail"),
  authPassword: document.getElementById("authPassword"),
  signUpBtn: document.getElementById("signUpBtn"),
  loginBtn: document.getElementById("loginBtn"),
  logoutBtn: document.getElementById("logoutBtn"),
  syncCloudBtn: document.getElementById("syncCloudBtn"),
  accountMode: document.getElementById("accountMode"),
  savePalette: document.getElementById("savePalette"),
  savedPalettes: document.getElementById("savedPalettes"),
  heroTitle: document.getElementById("heroTitle"),
  heroDescription: document.getElementById("heroDescription"),
  tokenPreviewCards: document.getElementById("tokenPreviewCards"),
  paletteGrid: document.getElementById("paletteGrid"),
  exportOutput: document.getElementById("exportOutput"),
  copyCurrentExport: document.getElementById("copyCurrentExport"),
  downloadJson: document.getElementById("downloadJson"),
  tabs: document.querySelectorAll(".tab"),
  themeBtns: document.querySelectorAll(".theme-btn"),
  toast: document.getElementById("toast"),
  sampleCanvas: document.getElementById("sampleCanvas")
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
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l: Math.round(l * 100) };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  switch (max) {
    case r:
      h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      break;
    case g:
      h = ((b - r) / d + 2) * 60;
      break;
    default:
      h = ((r - g) / d + 4) * 60;
      break;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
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
  return luminance > 0.62 ? "#0b1324" : "#ffffff";
}

function hashString(input) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = input.charCodeAt(i) + ((hash << 5) - hash);
    hash |= 0;
  }
  return Math.abs(hash);
}

function formatTitle(input) {
  return String(input || "")
    .split(" ")
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function keywordToSeed(keyword) {
  const key = (keyword || "").trim().toLowerCase();
  if (!key) return moodPresets.calm.seed;
  if (moodPresets[key]) return moodPresets[key].seed;

  const hash = hashString(key);
  const hue = hash % 360;
  const sat = 54 + (hash % 20);
  const light = 46 + (hash % 10);
  return hslToHex(hue, sat, light);
}

function getMoodConfig(keyword) {
  const key = (keyword || "").trim().toLowerCase();

  if (moodPresets[key]) {
    return { ...moodPresets[key], label: key };
  }

  const hash = hashString(key || "custom");
  return {
    seed: keywordToSeed(key),
    secondaryShift: (hash % 40) - 20,
    accentShift: 90 + (hash % 150),
    saturationBoost: (hash % 12) - 6,
    neutralSat: 5 + (hash % 7),
    description: "Custom keyword translated into a balanced UI colour system.",
    label: key || "custom"
  };
}

function makeScale(h, s, baseL) {
  const lightnessMap = {
    50: 98,
    100: 95,
    200: 89,
    300: 81,
    400: 69,
    500: baseL,
    600: clamp(baseL - 8, 16, 92),
    700: clamp(baseL - 16, 12, 90),
    800: clamp(baseL - 24, 10, 88),
    900: clamp(baseL - 32, 8, 86)
  };

  const satOffsets = {
    50: -28,
    100: -22,
    200: -16,
    300: -10,
    400: -4,
    500: 0,
    600: 4,
    700: 7,
    800: 9,
    900: 11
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

function makeNeutralScale(h, saturation = 8) {
  const lightness = {
    50: 98,
    100: 96,
    200: 91,
    300: 84,
    400: 69,
    500: 54,
    600: 42,
    700: 31,
    800: 20,
    900: 11
  };

  const scale = {};
  scaleKeys.forEach((key) => {
    scale[key] = hslToHex(h, clamp(saturation, 2, 18), lightness[key]);
  });
  return scale;
}

function makeSemanticScale(h, s, l) {
  return makeScale(h, s, l);
}

function makeSemantics() {
  return {
    success: makeSemanticScale(145, 58, 42),
    warning: makeSemanticScale(30, 88, 50),
    error: makeSemanticScale(5, 78, 50),
    info: makeSemanticScale(205, 78, 48)
  };
}

function buildThemeTokens(palette) {
  const light = {
    bg: palette.neutral[50],
    surface: "#ffffff",
    surfaceElevated: "#ffffff",
    text: palette.neutral[900],
    textMuted: palette.neutral[600],
    border: palette.neutral[200],
    primary: palette.primary[600],
    primaryHover: palette.primary[700],
    secondary: palette.secondary[500],
    accent: palette.accent[500],
    success: palette.semantic.success[500],
    warning: palette.semantic.warning[500],
    error: palette.semantic.error[500],
    info: palette.semantic.info[500],
    onPrimary: getTextColor(palette.primary[600]),
    onAccent: getTextColor(palette.accent[500])
  };

  const dark = {
    bg: palette.neutral[900],
    surface: palette.neutral[800],
    surfaceElevated: palette.neutral[700],
    text: palette.neutral[50],
    textMuted: palette.neutral[400],
    border: palette.neutral[700],
    primary: palette.primary[400],
    primaryHover: palette.primary[500],
    secondary: palette.secondary[400],
    accent: palette.accent[400],
    success: palette.semantic.success[400],
    warning: palette.semantic.warning[400],
    error: palette.semantic.error[400],
    info: palette.semantic.info[400],
    onPrimary: getTextColor(palette.primary[400]),
    onAccent: getTextColor(palette.accent[400])
  };

  return { light, dark };
}

function buildPalette({ baseHex, keyword, useKeywordSeed = false, source = "manual" }) {
  const mood = getMoodConfig(keyword);
  const seedHex = useKeywordSeed ? mood.seed : baseHex;
  const sourceHsl = hexToHsl(seedHex);

  const primaryHue = sourceHsl.h;
  const primarySat = clamp(sourceHsl.s + mood.saturationBoost, 18, 90);
  const primaryL = clamp(sourceHsl.l, 44, 58);

  const secondaryHue = (primaryHue + mood.secondaryShift + 360) % 360;
  const accentHue = (primaryHue + mood.accentShift + 360) % 360;
  const neutralHue = (primaryHue + 6) % 360;

  const primary = makeScale(primaryHue, primarySat, primaryL);
  const secondary = makeScale(secondaryHue, clamp(primarySat - 4, 24, 86), clamp(primaryL + 1, 44, 60));
  const accent = makeScale(accentHue, clamp(primarySat + 6, 28, 92), clamp(primaryL + 2, 44, 60));
  const neutral = makeNeutralScale(neutralHue, mood.neutralSat);
  const semantic = makeSemantics();

  const palette = {
    meta: {
      title: state.paletteName || `${formatTitle(keyword || "custom")} Interface Palette`,
      keyword: mood.label,
      description: mood.description,
      baseHex: seedHex,
      source,
      mode: useKeywordSeed ? "Keyword-led" : "Colour-led",
      createdAt: new Date().toISOString()
    },
    primary,
    secondary,
    accent,
    neutral,
    semantic
  };

  palette.tokens = buildThemeTokens(palette);
  return palette;
}

function serializeScaleObject(obj, indent = 8) {
  const pad = " ".repeat(indent);
  return "{\n" + scaleKeys.map(key => `${pad}${key}: "${obj[key]}"`).join(",\n") + `\n${" ".repeat(indent - 2)}}`;
}

function paletteToCssLight(palette) {
  const t = palette.tokens.light;
  const lines = [":root {"];

  ["primary", "secondary", "accent", "neutral"].forEach(group => {
    scaleKeys.forEach(key => lines.push(`  --${group}-${key}: ${palette[group][key]};`));
  });

  ["success", "warning", "error", "info"].forEach(group => {
    scaleKeys.forEach(key => lines.push(`  --${group}-${key}: ${palette.semantic[group][key]};`));
  });

  lines.push("");
  Object.entries(t).forEach(([key, value]) => {
    lines.push(`  --color-${toKebabCase(key)}: ${value};`);
  });

  lines.push("}");
  return lines.join("\n");
}

function paletteToCssBoth(palette) {
  const light = palette.tokens.light;
  const dark = palette.tokens.dark;
  const lines = [":root {"];

  Object.entries(light).forEach(([key, value]) => {
    lines.push(`  --color-${toKebabCase(key)}: ${value};`);
  });

  lines.push("}", "", "[data-theme=\"dark\"] {");
  Object.entries(dark).forEach(([key, value]) => {
    lines.push(`  --color-${toKebabCase(key)}: ${value};`);
  });
  lines.push("}");

  return lines.join("\n");
}

function paletteToTailwind(palette) {
  return `export default {
  theme: {
    extend: {
      colors: {
        primary: ${serializeScaleObject(palette.primary)},
        secondary: ${serializeScaleObject(palette.secondary)},
        accent: ${serializeScaleObject(palette.accent)},
        neutral: ${serializeScaleObject(palette.neutral)},
        success: ${serializeScaleObject(palette.semantic.success)},
        warning: ${serializeScaleObject(palette.semantic.warning)},
        error: ${serializeScaleObject(palette.semantic.error)},
        info: ${serializeScaleObject(palette.semantic.info)},
        ui: {
          light: {
            bg: "${palette.tokens.light.bg}",
            surface: "${palette.tokens.light.surface}",
            surfaceElevated: "${palette.tokens.light.surfaceElevated}",
            text: "${palette.tokens.light.text}",
            textMuted: "${palette.tokens.light.textMuted}",
            border: "${palette.tokens.light.border}",
            primary: "${palette.tokens.light.primary}",
            secondary: "${palette.tokens.light.secondary}",
            accent: "${palette.tokens.light.accent}"
          },
          dark: {
            bg: "${palette.tokens.dark.bg}",
            surface: "${palette.tokens.dark.surface}",
            surfaceElevated: "${palette.tokens.dark.surfaceElevated}",
            text: "${palette.tokens.dark.text}",
            textMuted: "${palette.tokens.dark.textMuted}",
            border: "${palette.tokens.dark.border}",
            primary: "${palette.tokens.dark.primary}",
            secondary: "${palette.tokens.dark.secondary}",
            accent: "${palette.tokens.dark.accent}"
          }
        }
      }
    }
  }
};`;
}

function toKebabCase(str) {
  return str.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);
}

function renderExport() {
  if (!state.palette) return;

  if (state.exportType === "css-light") {
    els.exportOutput.textContent = paletteToCssLight(state.palette);
    return;
  }

  if (state.exportType === "css-both") {
    els.exportOutput.textContent = paletteToCssBoth(state.palette);
    return;
  }

  if (state.exportType === "tailwind") {
    els.exportOutput.textContent = paletteToTailwind(state.palette);
    return;
  }

  els.exportOutput.textContent = JSON.stringify(state.palette, null, 2);
}

function setActiveTab() {
  els.tabs.forEach(tab => {
    tab.classList.toggle("active", tab.dataset.export === state.exportType);
  });
}

function setActiveThemeView() {
  els.themeBtns.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.themeView === state.themeView);
  });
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

function renderPalette(palette) {
  els.paletteGrid.innerHTML = "";

  const groups = [
    ["primary", "Primary"],
    ["secondary", "Secondary"],
    ["accent", "Accent"],
    ["neutral", "Neutral"],
    ["semantic", "Semantic"]
  ];

  groups.forEach(([group, label]) => {
    const col = document.createElement("div");
    col.className = "palette-column";

    const title = document.createElement("h4");
    title.textContent = label;
    col.appendChild(title);

    const list = document.createElement("div");
    list.className = "swatch-list";

    if (group !== "semantic") {
      scaleKeys.forEach(shade => {
        list.appendChild(createSwatch(`${group}-${shade}`, palette[group][shade], shade));
      });
    } else {
      ["success", "warning", "error", "info"].forEach(name => {
        list.appendChild(createSwatch(name, palette.semantic[name][500], "500"));
      });
    }

    col.appendChild(list);
    els.paletteGrid.appendChild(col);
  });
}

function renderTokenCards(palette) {
  const theme = state.themeView === "dark" ? palette.tokens.dark : palette.tokens.light;
  const entries = [
    ["bg", theme.bg],
    ["surface", theme.surface],
    ["text", theme.text],
    ["primary", theme.primary],
    ["secondary", theme.secondary],
    ["accent", theme.accent]
  ];

  els.tokenPreviewCards.innerHTML = "";

  entries.forEach(([name, hex]) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "token-card";
    card.style.background = hex;
    card.style.color = getTextColor(hex);
    card.innerHTML = `<span>${state.themeView}</span><strong>${name}: ${hex}</strong>`;
    card.addEventListener("click", async () => {
      await copyText(hex);
      showToast(`Copied ${hex}`);
    });
    els.tokenPreviewCards.appendChild(card);
  });
}

function applyPaletteToPreview(palette) {
  const root = document.documentElement;
  const light = palette.tokens.light;
  const dark = palette.tokens.dark;

  Object.entries(light).forEach(([key, value]) => {
    root.style.setProperty(`--light-${toKebabCase(key)}`, value);
  });

  Object.entries(dark).forEach(([key, value]) => {
    root.style.setProperty(`--dark-${toKebabCase(key)}`, value);
  });
}

function updateMeta(palette) {
  els.activeMode.textContent = palette.meta.mode;
  els.activeMood.textContent = palette.meta.keyword || "custom";
  els.activeSource.textContent = palette.meta.source || "manual";
  els.heroTitle.textContent = palette.meta.title;
  els.heroDescription.textContent = `${palette.meta.description} Source colour: ${palette.meta.baseHex}.`;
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

function renderExtractedColors(colors = []) {
  els.extractedColors.innerHTML = "";
  colors.forEach(hex => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "mini-swatch";
    item.style.background = hex;
    item.title = hex;
    item.addEventListener("click", () => {
      els.baseColor.value = hex;
      els.hexInput.value = hex;
      state.source = "extracted";
      generate("color");
    });
    els.extractedColors.appendChild(item);
  });
}

function randomHex() {
  const hue = Math.floor(Math.random() * 360);
  const sat = 58 + Math.floor(Math.random() * 18);
  const light = 44 + Math.floor(Math.random() * 12);
  return hslToHex(hue, sat, light);
}

function generate(mode = "color") {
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
    useKeywordSeed: mode === "keyword",
    source: state.source
  });

  state.palette.meta.title = title;
  renderAll();
}

function renderAll() {
  if (!state.palette) return;
  renderPalette(state.palette);
  renderTokenCards(state.palette);
  applyPaletteToPreview(state.palette);
  updateMeta(state.palette);
  renderExport();
  renderContrastChecks(state.palette);
  setActiveTab();
  setActiveThemeView();
  renderSavedPalettes();
  syncPresetChipActive();
  updateSaveModeBadge();
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    els.toast.classList.remove("show");
  }, 2000);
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

function downloadPaletteJson() {
  if (!state.palette) return;
  const blob = new Blob([JSON.stringify(state.palette, null, 2)], { type: "application/json" });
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

function getSavedPalettes() {
  try {
    return JSON.parse(localStorage.getItem("paletteforge_v2_saved") || "[]");
  } catch {
    return [];
  }
}

function setSavedPalettes(list) {
  localStorage.setItem("paletteforge_v2_saved", JSON.stringify(list));
}

function savePaletteLocal() {
  if (!state.palette) return;

  const list = getSavedPalettes();
  const item = {
    id: crypto.randomUUID(),
    name: state.palette.meta.title,
    keyword: state.palette.meta.keyword,
    source: state.palette.meta.source,
    palette: state.palette,
    savedAt: new Date().toISOString(),
    saveMode: "local"
  };

  list.unshift(item);
  setSavedPalettes(list.slice(0, 50));
  renderSavedPalettes();
}

async function savePaletteCloud() {
  if (!state.cloudEnabled || !state.user || !state.palette) return false;

  const payload = {
    name: state.palette.meta.title,
    keyword: state.palette.meta.keyword,
    source: state.palette.meta.source,
    base_hex: state.palette.meta.baseHex,
    palette_json: state.palette
  };

  const { error } = await state.supabase.from("palettes").insert(payload);
  if (error) {
    showToast("Cloud save failed");
    return false;
  }

  return true;
}

async function saveCurrentPalette() {
  savePaletteLocal();

  if (state.cloudEnabled && state.user) {
    const ok = await savePaletteCloud();
    showToast(ok ? "Saved locally + to cloud" : "Saved locally");
    if (ok) {
      await loadCloudPalettes();
      renderSavedPalettes();
    }
    return;
  }

  showToast("Saved locally");
}

function updateSaveModeBadge() {
  if (state.cloudEnabled && state.user) {
    els.saveModeBadge.textContent = "cloud+local";
    return;
  }
  els.saveModeBadge.textContent = "local";
}

function mergeSavedPalettes() {
  const local = getSavedPalettes();
  const cloud = state.cloudPalettes.map(item => ({
    id: `cloud-${item.id}`,
    name: item.name,
    keyword: item.keyword,
    source: item.source || "cloud",
    palette: item.palette_json,
    savedAt: item.created_at,
    saveMode: "cloud"
  }));

  const all = [...cloud, ...local];
  all.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
  return all;
}

function renderSavedPalettes() {
  const list = mergeSavedPalettes();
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
      <span>${escapeHtml(item.keyword || "custom")} • ${escapeHtml(item.saveMode)} • ${new Date(item.savedAt).toLocaleDateString()}</span>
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
      state.source = item.palette.meta.source || item.source || "manual";
      els.paletteName.value = item.palette.meta.title;
      els.keywordInput.value = item.palette.meta.keyword || "";
      els.baseColor.value = item.palette.meta.baseHex || "#4f46e5";
      els.hexInput.value = item.palette.meta.baseHex || "#4f46e5";
      renderAll();
      showToast("Palette loaded");
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "icon-btn";
    deleteBtn.innerHTML = "✕";
    deleteBtn.title = "Delete";
    deleteBtn.addEventListener("click", async () => {
      if (item.saveMode === "cloud" && state.cloudEnabled && state.user) {
        const rawId = item.id.replace("cloud-", "");
        const { error } = await state.supabase.from("palettes").delete().eq("id", rawId);
        if (!error) {
          await loadCloudPalettes();
        }
      } else {
        const next = getSavedPalettes().filter(entry => entry.id !== item.id);
        setSavedPalettes(next);
      }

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

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map(v => v / 255).map(v => (
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  ));
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function assessContrast(ratio) {
  if (ratio >= 7) return { label: "AAA", className: "contrast-pass" };
  if (ratio >= 4.5) return { label: "AA", className: "contrast-pass" };
  if (ratio >= 3) return { label: "Large Only", className: "contrast-warn" };
  return { label: "Fail", className: "contrast-fail" };
}

function renderContrastChecks(palette) {
  const checks = [
    ["Light / Primary CTA", palette.tokens.light.primary, palette.tokens.light.onPrimary],
    ["Light / Body text", palette.tokens.light.text, palette.tokens.light.bg],
    ["Light / Accent CTA", palette.tokens.light.accent, palette.tokens.light.onAccent],
    ["Dark / Primary CTA", palette.tokens.dark.primary, palette.tokens.dark.onPrimary],
    ["Dark / Body text", palette.tokens.dark.text, palette.tokens.dark.bg],
    ["Dark / Accent CTA", palette.tokens.dark.accent, palette.tokens.dark.onAccent]
  ];

  els.contrastSummary.innerHTML = "";

  let passCount = 0;

  checks.forEach(([label, fg, bg]) => {
    const ratio = contrastRatio(fg, bg);
    const result = assessContrast(ratio);
    if (ratio >= 4.5) passCount += 1;

    const item = document.createElement("div");
    item.className = "contrast-item";
    item.innerHTML = `
      <strong>${label}</strong>
      <span>${ratio.toFixed(2)}:1</span>
      <span class="contrast-badge ${result.className}">${result.label}</span>
    `;
    els.contrastSummary.appendChild(item);
  });

  if (passCount === checks.length) {
    els.contrastBadge.textContent = "Strong";
    els.contrastBadge.className = "pill good-pill";
  } else if (passCount >= 4) {
    els.contrastBadge.textContent = "Mixed";
    els.contrastBadge.className = "pill warn-pill";
  } else {
    els.contrastBadge.textContent = "Needs work";
    els.contrastBadge.className = "pill bad-pill";
  }
}

function quantizeChannel(value, step = 32) {
  return Math.round(value / step) * step;
}

function extractPaletteFromImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No image selected"));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = els.sampleCanvas;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        const maxSize = 180;
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = Math.max(1, Math.floor(img.width * ratio));
        canvas.height = Math.max(1, Math.floor(img.height * ratio));

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

        const buckets = new Map();

        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 180) continue;

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const hsl = rgbToHsl(r, g, b);
          if (hsl.l < 8 || hsl.l > 96) continue;

          const qr = quantizeChannel(r);
          const qg = quantizeChannel(g);
          const qb = quantizeChannel(b);
          const key = `${qr},${qg},${qb}`;
          buckets.set(key, (buckets.get(key) || 0) + 1);
        }

        const top = [...buckets.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([key]) => {
            const [r, g, b] = key.split(",").map(Number);
            return rgbToHex(r, g, b);
          });

        const unique = [...new Set(top)].slice(0, 5);
        resolve(unique.length ? unique : ["#4f46e5"]);
      };

      img.onerror = reject;
      img.src = reader.result;
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function extractFromImage() {
  const file = els.imageInput.files?.[0];
  if (!file) {
    showToast("Choose an image first");
    return;
  }

  try {
    const colors = await extractPaletteFromImageFile(file);
    state.extractedColors = colors;
    renderExtractedColors(colors);
    const primary = colors[0];
    els.baseColor.value = primary;
    els.hexInput.value = primary;
    state.source = "image";
    if (!els.paletteName.value.trim()) {
      els.paletteName.value = "Image Derived Interface Palette";
    }
    generate("color");
    showToast("Palette extracted from image");
  } catch {
    showToast("Image extraction failed");
  }
}

function normalizeUrl(url) {
  const value = String(url || "").trim();
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  return `https://${value}`;
}

async function extractFromUrl() {
  const url = normalizeUrl(els.urlInput.value);
  if (!url) {
    showToast("Enter a website URL");
    return;
  }

  if (!APP_CONFIG.paletteProxyUrl) {
    showToast("Set paletteProxyUrl in config.js first");
    return;
  }

  try {
    const res = await fetch(`${APP_CONFIG.paletteProxyUrl}?url=${encodeURIComponent(url)}`);
    const json = await res.json();

    if (!res.ok || !json.colors?.length) {
      throw new Error("No colours returned");
    }

    state.extractedColors = json.colors;
    renderExtractedColors(json.colors);

    const primary = json.colors[0];
    els.baseColor.value = primary;
    els.hexInput.value = primary;
    state.source = "url";
    if (!els.paletteName.value.trim()) {
      const host = new URL(url).hostname.replace("www.", "");
      els.paletteName.value = `${formatTitle(host.replace(/\./g, " "))} Interface Palette`;
    }
    generate("color");
    showToast("Website colours extracted");
  } catch {
    showToast("Website extraction failed");
  }
}

function updateAuthUi() {
  if (!state.cloudEnabled) {
    els.accountMode.textContent = "Local mode";
    els.authStatus.textContent = "Supabase not configured. App runs fully in local mode.";
    return;
  }

  if (state.user) {
    els.accountMode.textContent = "Cloud connected";
    els.authStatus.textContent = `Signed in as ${state.user.email}`;
  } else {
    els.accountMode.textContent = "Cloud available";
    els.authStatus.textContent = "Sign in to sync saved palettes across devices.";
  }
}

async function initSupabase() {
  if (!APP_CONFIG.supabaseUrl || !APP_CONFIG.supabaseAnonKey) {
    state.cloudEnabled = false;
    updateAuthUi();
    return;
  }

  state.supabase = createClient(APP_CONFIG.supabaseUrl, APP_CONFIG.supabaseAnonKey);
  state.cloudEnabled = true;

  const { data } = await state.supabase.auth.getSession();
  state.user = data?.session?.user || null;

  state.supabase.auth.onAuthStateChange((_event, session) => {
    state.user = session?.user || null;
    updateAuthUi();
    updateSaveModeBadge();
    loadCloudPalettes().then(renderSavedPalettes);
  });

  updateAuthUi();
  if (state.user) {
    await loadCloudPalettes();
  }
}

async function signUp() {
  if (!state.cloudEnabled) {
    showToast("Supabase not configured");
    return;
  }

  const email = els.authEmail.value.trim();
  const password = els.authPassword.value.trim();

  if (!email || !password) {
    showToast("Enter email and password");
    return;
  }

  const { error } = await state.supabase.auth.signUp({ email, password });
  if (error) {
    showToast(error.message);
    return;
  }

  showToast("Sign-up complete. Check email if confirmation is enabled.");
}

async function login() {
  if (!state.cloudEnabled) {
    showToast("Supabase not configured");
    return;
  }

  const email = els.authEmail.value.trim();
  const password = els.authPassword.value.trim();

  if (!email || !password) {
    showToast("Enter email and password");
    return;
  }

  const { error } = await state.supabase.auth.signInWithPassword({ email, password });
  if (error) {
    showToast(error.message);
    return;
  }

  await loadCloudPalettes();
  renderSavedPalettes();
  showToast("Logged in");
}

async function logout() {
  if (!state.cloudEnabled) {
    showToast("Already local mode");
    return;
  }

  await state.supabase.auth.signOut();
  state.user = null;
  state.cloudPalettes = [];
  renderSavedPalettes();
  updateAuthUi();
  showToast("Logged out");
}

async function loadCloudPalettes() {
  if (!state.cloudEnabled || !state.user) {
    state.cloudPalettes = [];
    return;
  }

  const { data, error } = await state.supabase
    .from("palettes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    state.cloudPalettes = [];
    return;
  }

  state.cloudPalettes = data || [];
}

async function syncCloudPalettes() {
  if (!state.cloudEnabled || !state.user) {
    showToast("Log in first");
    return;
  }

  await loadCloudPalettes();
  renderSavedPalettes();
  showToast("Cloud palettes synced");
}

function bindEvents() {
  els.baseColor.addEventListener("input", (e) => {
    els.hexInput.value = e.target.value.toLowerCase();
    state.source = "manual";
  });

  els.hexInput.addEventListener("input", (e) => {
    const normalized = normalizeHex(e.target.value);
    if (normalized) {
      els.baseColor.value = normalized;
    }
    state.source = "manual";
  });

  els.generateFromColor.addEventListener("click", () => {
    state.source = state.source || "manual";
    generate("color");
  });

  els.generateFromKeyword.addEventListener("click", () => {
    state.source = "keyword";
    generate("keyword");
  });

  els.shufflePalette.addEventListener("click", () => {
    const keys = Object.keys(moodPresets);
    const randomMood = keys[Math.floor(Math.random() * keys.length)];
    const hex = randomHex();

    els.baseColor.value = hex;
    els.hexInput.value = hex;
    els.keywordInput.value = randomMood;
    els.paletteName.value = `${formatTitle(randomMood)} Interface Palette`;
    state.source = "random";
    generate(Math.random() > 0.5 ? "keyword" : "color");
    showToast("New palette generated");
  });

  els.extractFromImage.addEventListener("click", extractFromImage);
  els.extractFromUrl.addEventListener("click", extractFromUrl);

  els.savePalette.addEventListener("click", saveCurrentPalette);
  els.copyCurrentExport.addEventListener("click", async () => {
    await copyText(els.exportOutput.textContent);
    showToast("Export copied");
  });
  els.downloadJson.addEventListener("click", downloadPaletteJson);

  els.tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      state.exportType = tab.dataset.export;
      setActiveTab();
      renderExport();
    });
  });

  els.themeBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      state.themeView = btn.dataset.themeView;
      setActiveThemeView();
      renderTokenCards(state.palette);
    });
  });

  els.signUpBtn.addEventListener("click", signUp);
  els.loginBtn.addEventListener("click", login);
  els.logoutBtn.addEventListener("click", logout);
  els.syncCloudBtn.addEventListener("click", syncCloudPalettes);

  els.keywordInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      state.source = "keyword";
      generate("keyword");
    }
  });

  els.hexInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      state.source = "manual";
      generate("color");
    }
  });

  els.urlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      extractFromUrl();
    }
  });
}

async function init() {
  els.paletteName.value = state.paletteName;
  els.keywordInput.value = state.keyword;
  els.baseColor.value = "#4f46e5";
  els.hexInput.value = "#4f46e5";

  initPresetChips();
  bindEvents();
  await initSupabase();
  state.source = "manual";
  generate("color");
}

init();
