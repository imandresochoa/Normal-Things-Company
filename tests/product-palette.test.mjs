import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

// Tinta y papel: the palette every product uses from now on.
// Six warm neutrals in the proportion of the reference, and orange-electric as the only accent.

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const productTokensPath = path.join(root, "foundations", "product_tokens.json");
const rootTokensPath = path.join(root, "foundations", "tokens.json");
const buildScriptPath = path.join(root, "foundations", "build_product_palette.py");
const productsPath = path.join(root, "lib", "products.ts");
const cssPath = path.join(root, "app", "globals.css");

const INK_PAPER = {
  papel: "#F6F4EE",
  arena: "#E6E1D7",
  piedra: "#BEB8AD",
  niebla: "#777777",
  grafito: "#333333",
  tinta: "#111111",
};

const THEMES = {
  claro: {
    "bg-canvas": INK_PAPER.papel,
    "bg-surface": INK_PAPER.arena,
    "bg-surface-pressed": INK_PAPER.piedra,
    "border-hairline": INK_PAPER.piedra,
    "icon-muted": INK_PAPER.niebla,
    "text-primary": INK_PAPER.tinta,
    "text-secondary": INK_PAPER.grafito,
    "text-on-accent": INK_PAPER.tinta,
  },
  gris: {
    "bg-canvas": INK_PAPER.grafito,
    "bg-surface": INK_PAPER.tinta,
    "bg-surface-pressed": INK_PAPER.niebla,
    "border-hairline": INK_PAPER.niebla,
    "icon-muted": INK_PAPER.piedra,
    "text-primary": INK_PAPER.papel,
    "text-secondary": INK_PAPER.piedra,
    "text-on-accent": INK_PAPER.tinta,
  },
};

// Root mode each product theme takes the orange from.
const ROOT_MODE = { claro: "light", gris: "dark" };

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function resolved(tokens, theme, name) {
  const value = tokens?.color?.semantic?.[theme]?.[name]?.$extensions?.["ntc.resolved"];
  return value ? String(value).toUpperCase() : undefined;
}

function rootOrange(step, mode) {
  return readJson(rootTokensPath).color.primitive["orange-electric"][String(step)].$value[mode].toUpperCase();
}

function luminance(hex) {
  const v = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(v.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("foundations/product_tokens.json exists", () => {
  assert.ok(fs.existsSync(productTokensPath), "run foundations/build_product_palette.py");
});

test("the ink-paper primitives are the six colors of the reference, exactly", () => {
  const tokens = readJson(productTokensPath);
  const family = tokens.color.primitive["ink-paper"];
  assert.deepEqual(Object.keys(family).sort(), Object.keys(INK_PAPER).sort());
  for (const [name, hex] of Object.entries(INK_PAPER)) {
    assert.equal(family[name].$value.toUpperCase(), hex, name);
  }
});

test("the proportions add up to 100 and the accent stays at 1 or less", () => {
  const tokens = readJson(productTokensPath);
  const share = tokens.$extensions["ntc.proportion"];
  const total = Object.values(share).reduce((sum, value) => sum + value, 0);
  assert.equal(total, 100);
  assert.ok(share.accent <= 1, `accent is ${share.accent}%`);
  assert.ok(share.papel > share.arena && share.arena > share.tinta, "paper dominates, ink is scarce");
});

for (const [theme, roles] of Object.entries(THEMES)) {
  test(`${theme}: each role resolves to its ink-paper color`, () => {
    const tokens = readJson(productTokensPath);
    for (const [name, hex] of Object.entries(roles)) {
      assert.equal(resolved(tokens, theme, name), hex, `${theme}/${name}`);
    }
  });

  test(`${theme}: the accent is orange-electric from the Root tokens`, () => {
    const tokens = readJson(productTokensPath);
    const mode = ROOT_MODE[theme];
    assert.equal(resolved(tokens, theme, "bg-accent"), rootOrange(700, mode));
    assert.equal(resolved(tokens, theme, "text-accent"), rootOrange(900, mode));
  });

  test(`${theme}: text and icons pass contrast on canvas and surface`, () => {
    const tokens = readJson(productTokensPath);
    const get = (name) => resolved(tokens, theme, name);
    for (const bg of ["bg-canvas", "bg-surface"]) {
      for (const fg of ["text-primary", "text-secondary", "text-accent"]) {
        const ratio = contrast(get(fg), get(bg));
        assert.ok(ratio >= 4.5, `${theme}: ${fg} on ${bg} is ${ratio.toFixed(2)}`);
      }
      const icon = contrast(get("icon-muted"), get(bg));
      assert.ok(icon >= 3, `${theme}: icon-muted on ${bg} is ${icon.toFixed(2)}`);
    }
    const onAccent = contrast(get("text-on-accent"), get("bg-accent"));
    assert.ok(onAccent >= 4.5, `${theme}: text-on-accent on bg-accent is ${onAccent.toFixed(2)}`);
  });
}

test("product_tokens.json is what build_product_palette.py writes", () => {
  const result = spawnSync("python3", ["-I", buildScriptPath, "--check"], { encoding: "utf8", cwd: root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test("Musgo's landing uses the orange accent", () => {
  const source = fs.readFileSync(productsPath, "utf8");
  const musgo = source.slice(source.indexOf('slug: "musgo"'));
  const accent = musgo.match(/accent:\s*"(#[0-9a-fA-F]{6})"/);
  assert.ok(accent, "musgo has an accent");
  assert.equal(accent[1].toUpperCase(), rootOrange(700, "light"));
});

test("Musgo's scenes draw the claro theme", () => {
  const css = fs.readFileSync(cssPath, "utf8");
  const stage = css.slice(css.indexOf(".mg-stage {"), css.indexOf("}", css.indexOf(".mg-stage {")));
  const value = (name) => stage.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1]?.toUpperCase();
  assert.equal(value("mg-bg"), INK_PAPER.papel);
  assert.equal(value("mg-surface"), INK_PAPER.arena);
  assert.equal(value("mg-text"), INK_PAPER.tinta);
  assert.equal(value("mg-accent"), rootOrange(700, "light"));
});

test("nothing of Musgo's old dark theme is left in its scenes", () => {
  const css = fs.readFileSync(cssPath, "utf8");
  const scenes = css.slice(css.indexOf("/* Musgo's interface inside each scene"));
  const musgoDir = path.join(root, "components", "musgo");
  const sources = fs
    .readdirSync(musgoDir)
    .filter((name) => name.endsWith(".tsx"))
    .map((name) => [name, fs.readFileSync(path.join(musgoDir, name), "utf8")]);
  const old = /0e0f13|1a1c23|252833|30343f|23262f|4cc38a|76 195 138|230 232 238|139 144 163|255 255 255/i;
  for (const [name, text] of [["globals.css (Musgo scenes)", scenes], ...sources]) {
    assert.doesNotMatch(text, old, `${name} still has a color of the old dark theme`);
  }
});
