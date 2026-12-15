#!/usr/bin/env python3
"""Regenerate the bot-avatar catalog from the pixel matrices.

From the repo root: yarn avatars:generate

Writes:
  plugins/ui-kit-react/src/bot-avatar/presets.generated.ts
  plugins/platform-bots-common/src/avatarPresetIds.generated.ts

Does not write SVG tiles, contact sheets, or preview gif/mp4.
Logo homages (Grafana, Datadog, Kubernetes, Argo CD, Tekton) are not in
avatar_data.py; the five generic stand-ins are grafico, farol, nodo, ramo
and trilho.
"""
import json
import sys
from pathlib import Path

from anim_data import ANIM
from avatar_data import AVATARS

ROOT = Path(__file__).resolve().parents[3]
PRESETS_OUT = ROOT / "plugins/ui-kit-react/src/bot-avatar/presets.generated.ts"
IDS_OUT = (
    ROOT / "plugins/platform-bots-common/src/avatarPresetIds.generated.ts"
)

BASE = {"k": "#1d2133", "w": "#ffffff"}
CHARS = set(".kbseagw")
BANNED = ("grafana", "datadog", "kubernetes", "kube", "tekton", "argo")
GRID = 16
MAX_FRAMES = 6

PALETTES = {
    "cyan": {"tile": ("#cdeef7", "#15394a"), "b": "#dfe6f0", "s": "#9aa8bd", "e": "#15202e", "g": "#3fd8f0", "a": "#12a8c8"},
    "orange": {"tile": ("#fbe3c9", "#4a2d16"), "b": "#f1e3d2", "s": "#c2a88e", "e": "#1f1a17", "g": "#ffb347", "a": "#f07c1e"},
    "green": {"tile": ("#d8f0d2", "#1d3d22"), "b": "#cfd8c8", "s": "#93a18c", "e": "#0e1a10", "g": "#7dff7a", "a": "#3fae4a"},
    "violet": {"tile": ("#e6dcfb", "#2f2454"), "b": "#e3ddf2", "s": "#a59cc0", "e": "#1b1630", "g": "#c3a6ff", "a": "#7c5cd6"},
    "pink": {"tile": ("#fbdcec", "#4a1f36"), "b": "#f4e6ee", "s": "#c7a6b8", "e": "#2a1622", "g": "#ff8fc7", "a": "#e04f97"},
    "amber": {"tile": ("#f8ecc2", "#473a12"), "b": "#e6e1d3", "s": "#a9a28e", "e": "#1d1b12", "g": "#ffd23f", "a": "#d9a400"},
    "blue": {"tile": ("#d6e2fb", "#1b2c52"), "b": "#d8dfec", "s": "#93a0b8", "e": "#10182b", "g": "#6fb1ff", "a": "#2f6fe0"},
    "red": {"tile": ("#f9d9d6", "#4d1d1d"), "b": "#ece0de", "s": "#b59a97", "e": "#241414", "g": "#ff6b6b", "a": "#d93a3a"},
    "lime": {"tile": ("#e9f4c6", "#34421a"), "b": "#dfe3cf", "s": "#a3a98c", "e": "#171b0f", "g": "#c6f24e", "a": "#86b81a"},
    "teal": {"tile": ("#cdeee8", "#123d38"), "b": "#d6e4e1", "s": "#8fa8a3", "e": "#0f201d", "g": "#3ee0c4", "a": "#159c86"},
    "indigo": {"tile": ("#dcdcf8", "#23234f"), "b": "#c9ccdf", "s": "#8b8fad", "e": "#0e1026", "g": "#8f9bff", "a": "#4b55c9"},
    "gold": {"tile": ("#f6e6c0", "#453313"), "b": "#f0cf7a", "s": "#c29a3f", "e": "#221a0c", "g": "#fff1b0", "a": "#e0a526"},
    "sky": {"tile": ("#d9eefb", "#17364b"), "b": "#e6edf3", "s": "#9fb1c0", "e": "#11202b", "g": "#7fd4ff", "a": "#2f9ad6"},
    "coral": {"tile": ("#fbe0d8", "#4c261d"), "b": "#f2e4de", "s": "#c3a59a", "e": "#261613", "g": "#ff9a7a", "a": "#e8674a"},
    "magenta": {"tile": ("#f4d9f6", "#451a4a"), "b": "#e8dcec", "s": "#ad97b3", "e": "#21112a", "g": "#f07cf5", "a": "#b83fc0"},
    "slate": {"tile": ("#e2e6ec", "#2a303b"), "b": "#c7ced9", "s": "#8a93a3", "e": "#141820", "g": "#b9f26b", "a": "#6f7a8c"},
    "chart": {"tile": ("#d7f3ea", "#12382f"), "b": "#e7f2ec", "s": "#9bb5ab", "e": "#10241e", "g": "#7dffe0", "a": "#1aa88a"},
    "beacon": {"tile": ("#fff1c9", "#3d3210"), "b": "#f7f1dc", "s": "#c4b88a", "e": "#241e10", "g": "#ffe27a", "a": "#e2b434"},
    "node": {"tile": ("#e4e7f2", "#1c2438"), "b": "#e6ebf4", "s": "#9aa6be", "e": "#121826", "g": "#d5def2", "a": "#5d7194"},
    "copper": {"tile": ("#fde8d8", "#3f2418"), "b": "#f6ebe3", "s": "#c9b0a2", "e": "#261910", "g": "#ffb088", "a": "#d46a3a"},
    "olive": {"tile": ("#e5f0d8", "#243216"), "b": "#eef3e4", "s": "#b4c0a4", "e": "#1a2214", "g": "#d6f08a", "a": "#7ea83a"},
}


def fail(message):
    print(message, file=sys.stderr)
    raise SystemExit(1)


def changed_pixels(rows, patches):
    count = 0
    for x, y, char in patches:
        if rows[y][x] != char:
            count += 1
    return count


def patches_of(frame):
    out = []
    for x, y, char in frame:
        if not (0 <= x < GRID and 0 <= y < GRID):
            fail(f"patch out of range {(x, y)}")
        if char not in CHARS:
            fail(f"bad patch char {char}")
        out.append({"x": x, "y": y, "c": char})
    return out


def validate(avatar):
    blob = " ".join(
        str(avatar[key]) for key in ("id", "name", "role", "vibe", "palette")
    ).lower()
    for token in BANNED:
        if token in blob:
            fail(f"{avatar['id']} contains banned token {token}")
    rows = avatar["rows"]
    if len(rows) != GRID:
        fail(f"{avatar['id']} has {len(rows)} rows")
    for index, row in enumerate(rows):
        if len(row) != GRID:
            fail(f"{avatar['id']} row {index} has length {len(row)}")
        if row != row[::-1]:
            fail(f"{avatar['id']} row {index} is not symmetric")
        bad = set(row) - CHARS
        if bad:
            fail(f"{avatar['id']} row {index} has {bad}")
    if avatar["palette"] not in PALETTES:
        fail(f"{avatar['id']} palette {avatar['palette']}")
    anim = ANIM.get(avatar["id"])
    if not anim:
        fail(f"{avatar['id']} has no animation")
    for state in ("thinking", "responding"):
        frames = anim[state]
        if not isinstance(frames, list) or not (2 <= len(frames) <= MAX_FRAMES):
            fail(f"{avatar['id']} {state} frame count {len(frames)}")
        for frame in frames:
            patches_of(frame)
        reduced = anim["rm"][state]
        if not isinstance(reduced, int) or not (0 <= reduced < len(frames)):
            fail(f"{avatar['id']} {state} reduced frame {reduced}")
        if changed_pixels(rows, frames[reduced]) < 1:
            fail(f"{avatar['id']} {state} reduced frame matches idle")


def palette_json():
    out = {}
    for name, palette in PALETTES.items():
        light, dark = palette["tile"]
        out[name] = {
            "tileLight": light,
            "tileDark": dark,
            "b": palette["b"],
            "s": palette["s"],
            "e": palette["e"],
            "g": palette["g"],
            "a": palette["a"],
        }
    return out


def preset_json(avatar):
    anim = ANIM[avatar["id"]]
    return {
        "id": avatar["id"],
        "name": avatar["name"],
        "role": avatar["role"],
        "vibe": avatar["vibe"],
        "palette": avatar["palette"],
        "rows": avatar["rows"],
        "thinking": [patches_of(frame) for frame in anim["thinking"]],
        "responding": [patches_of(frame) for frame in anim["responding"]],
        "reduced": {
            "thinking": anim["rm"]["thinking"],
            "responding": anim["rm"]["responding"],
        },
    }


HEADER = """/* Generated by `yarn avatars:generate`. Do not edit. */
"""


def main():
    ids = []
    presets = []
    for avatar in AVATARS:
        validate(avatar)
        if avatar["id"] in ids:
            fail(f"duplicate id {avatar['id']}")
        ids.append(avatar["id"])
        presets.append(preset_json(avatar))
    data = {
        "grid": GRID,
        "base": BASE,
        "palettes": palette_json(),
        "presets": presets,
    }
    PRESETS_OUT.parent.mkdir(parents=True, exist_ok=True)
    PRESETS_OUT.write_text(
        HEADER
        + "export interface BotAvatarPatch {\n"
        + "  x: number;\n  y: number;\n  c: string;\n}\n\n"
        + "export interface BotAvatarPreset {\n"
        + "  id: string;\n  name: string;\n  role: string;\n  vibe: string;\n"
        + "  palette: string;\n  rows: string[];\n"
        + "  thinking: BotAvatarPatch[][];\n  responding: BotAvatarPatch[][];\n"
        + "  reduced: { thinking: number; responding: number };\n}\n\n"
        + "export interface BotAvatarPalette {\n"
        + "  tileLight: string;\n  tileDark: string;\n"
        + "  b: string;\n  s: string;\n  e: string;\n  g: string;\n  a: string;\n}\n\n"
        + "export const BOT_AVATAR_GRID = 16;\n\n"
        + "export const BOT_AVATAR_BASE: { k: string; w: string } = "
        + json.dumps(BASE)
        + ";\n\n"
        + "export const BOT_AVATAR_PALETTES: Record<string, BotAvatarPalette> = "
        + json.dumps(palette_json(), indent=2)
        + ";\n\n"
        + "export const BOT_AVATAR_PRESETS: BotAvatarPreset[] = "
        + json.dumps(presets, indent=2, ensure_ascii=False)
        + ";\n"
    )
    quoted = ", ".join(json.dumps(item) for item in ids)
    IDS_OUT.write_text(
        HEADER
        + "export const BOT_AVATAR_PRESET_IDS = ["
        + quoted
        + "] as const;\n\n"
        + "export type BotAvatarPresetId = (typeof BOT_AVATAR_PRESET_IDS)[number];\n\n"
        + "export const isBotAvatarPresetId = (\n"
        + "  value: unknown,\n"
        + "): value is BotAvatarPresetId =>\n"
        + "  typeof value === 'string' &&\n"
        + "  (BOT_AVATAR_PRESET_IDS as readonly string[]).includes(value);\n"
    )
    print(f"{len(ids)} presets -> {PRESETS_OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
