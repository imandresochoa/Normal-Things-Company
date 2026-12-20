#!/usr/bin/env python3
"""Build Tinta y papel: the product palette, in a claro and a gris theme.

Six warm neutrals, used in the proportion of the reference (mostly paper, little ink),
and orange-electric from the Root tokens as the only accent: one orange thing per screen.

    python3 foundations/build_product_palette.py          # writes product_tokens.json
    python3 foundations/build_product_palette.py --check  # fails if the file is out of date
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from build_palette import hex_to_rgb, rgb_to_oklch  # noqa: E402

OUT = ROOT / "product_tokens.json"

# name: (hex, role)
INK_PAPER = {
    "papel": ("#F6F4EE", "Paper. The canvas of every screen"),
    "arena": ("#E6E1D7", "Sand. Cards, fields, side bars, chips"),
    "piedra": ("#BEB8AD", "Stone. Hairlines, dividers, empty tracks"),
    "niebla": ("#777777", "Fog. Icons and placeholders; never small text on paper"),
    "grafito": ("#333333", "Graphite. Secondary text; the canvas of the gris theme"),
    "tinta": ("#111111", "Ink. Primary text, active icons, strong blocks"),
}

# Share of the screen each color takes, measured on the reference. Accent: at most 1%.
PROPORTION = {"papel": 54, "arena": 22, "tinta": 9, "piedra": 7, "niebla": 5, "grafito": 2, "accent": 1}

# The orange comes from the Root ramp, in the Root mode that matches each theme.
ROOT_MODE = {"claro": "light", "gris": "dark"}

# role: (claro, gris, description). A name is an ink-paper color; "orange-NNN" a Root step.
ROLES = {
    "bg-canvas": ("papel", "grafito", "Backgrounds — the window, the sheet"),
    "bg-surface": ("arena", "tinta", "Backgrounds — cards, fields, chips, side bars"),
    "bg-surface-pressed": ("piedra", "niebla", "Backgrounds — pressed surface (no text on it)"),
    "bg-accent": ("orange-700", "orange-700", "Backgrounds — the one primary action, selection or focus"),
    "text-primary": ("tinta", "papel", "Text and icons — primary"),
    "text-secondary": ("grafito", "piedra", "Text and icons — secondary, labels, metadata"),
    "text-accent": ("orange-900", "orange-900", "Text and icons — orange that can be read as text"),
    "text-on-accent": ("tinta", "tinta", "Text and icons — on bg-accent"),
    "icon-muted": ("niebla", "piedra", "Text and icons — idle icons and placeholders, 3:1"),
    "border-hairline": ("piedra", "niebla", "Borders — decorative hairline"),
}

# (foreground, background, minimum ratio), checked in both themes.
CHECKS = [
    *[(fg, bg, 4.5) for fg in ("text-primary", "text-secondary", "text-accent") for bg in ("bg-canvas", "bg-surface")],
    ("icon-muted", "bg-canvas", 3.0),
    ("icon-muted", "bg-surface", 3.0),
    ("text-on-accent", "bg-accent", 4.5),
]


def _lum(hex_value: str) -> float:
    channels = [c / 255 for c in hex_to_rgb(hex_value)]
    channels = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in channels]
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]


def ratio(fg: str, bg: str) -> float:
    a, b = _lum(fg), _lum(bg)
    return round((max(a, b) + 0.05) / (min(a, b) + 0.05), 2)


def oklch(hex_value: str) -> str:
    L, C, H = rgb_to_oklch(hex_to_rgb(hex_value))
    return f"oklch({L:.4f} {C:.4f} {H:.2f})"


def build() -> dict:
    orange = json.loads((ROOT / "tokens.json").read_text())["color"]["primitive"]["orange-electric"]

    def resolve(source: str, theme: str) -> tuple[str, str]:
        """(reference, hex) for an ink-paper name or an orange-NNN step."""
        if source.startswith("orange-"):
            step = source.split("-")[1]
            return f"{{color.primitive.orange-electric.{step}}}", orange[step]["$value"][ROOT_MODE[theme]].upper()
        return f"{{color.primitive.ink-paper.{source}}}", INK_PAPER[source][0]

    tokens = {
        "$description": "Tinta y papel. Paleta de producto: seis neutros cálidos y orange-electric como único acento. "
        "Temas claro y gris. Una sola cosa naranja por pantalla.",
        "$extensions": {"ntc.proportion": PROPORTION},
        "color": {
            "primitive": {
                "ink-paper": {
                    name: {
                        "$type": "color",
                        "$value": hex_value,
                        "$description": role,
                        "$extensions": {"ntc.oklch": oklch(hex_value), "ntc.proportion": PROPORTION[name]},
                    }
                    for name, (hex_value, role) in INK_PAPER.items()
                }
            },
            "semantic": {"claro": {}, "gris": {}},
        },
    }

    for theme_index, theme in enumerate(("claro", "gris")):
        semantic = tokens["color"]["semantic"][theme]
        for name, (*sources, description) in ROLES.items():
            reference, hex_value = resolve(sources[theme_index], theme)
            semantic[name] = {
                "$type": "color",
                "$value": reference,
                "$description": description,
                "$extensions": {"ntc.resolved": hex_value},
            }
        for fg, bg, minimum in CHECKS:
            got = ratio(semantic[fg]["$extensions"]["ntc.resolved"], semantic[bg]["$extensions"]["ntc.resolved"])
            assert got >= minimum, f"{theme}: {fg} on {bg} is {got}, needs {minimum}"
            semantic[fg]["$extensions"].setdefault("ntc.contrast", {})[bg] = got

    assert sum(PROPORTION.values()) == 100, PROPORTION
    return tokens


def render(tokens: dict) -> str:
    return json.dumps(tokens, indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    text = render(build())
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text() != text:
            sys.exit("product_tokens.json is out of date: run foundations/build_product_palette.py")
        print("product_tokens.json is up to date")
    else:
        OUT.write_text(text)
        print("wrote product_tokens.json")
