# Calcite update disks

[Art direction and final checks](AGENTS.md) · [Approved 26.4.1 scene and images](../cal-2439-disk-26-4-1/)

![Opaque yellow Calcite 26.4.1 disk with rain on the shell and ink spreading into the paper](../cal-2439-disk-26-4-1/calcite-26.4.1-opaque-x.png)

## Finished artwork

| Approved | Minecraft Java | Detail from the update | Theme and seed | Files |
| --- | --- | --- | --- | --- |
| 2026-12-17 | [26.4.1](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4-1) | MC-313856, rain in caves | `opaque` / `511324760` | [X](../cal-2439-disk-26-4-1/calcite-26.4.1-opaque-x.png) · [4K](../cal-2439-disk-26-4-1/calcite-26.4.1-opaque.png) · [Source](../cal-2439-disk-26-4-1/) |

## Render

Use a writable copy of this folder from the `media` branch. Keep the fonts, textures and scripts together. Put `calx` and `blender` on PATH, including for subprocesses. Tested with Calx nightly `42083565cca2` and Blender 5.3.1. Cycles uses OptiX when available, otherwise CPU. No extra Python packages or downloads are needed.

```sh
# Run here. The first command rolls a new seed.
calx floppy.calx 26.4.1 opaque preview

# Rebuild the approved shot. For another shot, substitute its seed.txt value.
calx floppy.calx 26.4.1 opaque 4k 511324760
```

`calx floppy.calx VERSION [THEME] [preview|4k] [SEED]` accepts two or three numeric components of one or two digits each. Defaults: `classic`, `4k`, random seed. `preview` is 1440 x 810. `4k` writes the 3840 x 2160 PNG, the 2048 x 1152 `-x.png` and a packed `.blend`. Each run gets a new `calcite-VERSION-THEME-MODE` directory with a numeric suffix if needed. These directories are ignored here.

| Starting point | Themes |
| --- | --- |
| Plain blue disk, original rainbow and heart | `classic` |
| Rain | `opaque` (approved yellow), `downpour` (translucent yellow), `rain` and `drizzle` (blue), `slicker` (translucent, clean label) |
| Cold | `glacier` (studio), `snow` (loose powder), `floe` (broken ice), `freeze` (early experiment) |
| Maps | `atlas` (studio), `survey` (folded map and pencil) |
| Nether | `nether` (studio), `magma` (lava seams) |

Only the log above records finished designs. Other themes are studies, not claims of version support.

## Change a theme

- [floppy.calx](floppy.calx) fits the printed glyphs, draws the mark, version, emblem, stripes and footer, then launches Blender and downsamples the master. Add the theme to `styles` and map it to a print palette in `variant` or extend `sticker`.
- [scene.py](scene.py) runs in Blender's embedded Python for `bpy`. Map the edition to a base theme near the top. Keep shared geometry and the camera; change the material response in `finishes()`, light and surface in `tabletop()`, and group any new geometry separately. Check both the theme and edition switches.
- [wick.calx](wick.calx) handles `opaque` and `downpour`. Blender ray casts droplets against the finished mesh. The solver moves water and pigment through a 2D sheet, checks water conservation and returns moisture, color and remaining bead sizes. Rates are tuned for the artwork, not measured ink properties. Regenerate from the new label; swapping the label image alone leaves the old pigment behind.

## Archive a finished release

1. Run the [review checklist](AGENTS.md#final-review). Keep the exact PNGs that were approved. A seed reproduces the arrangement, not necessarily identical Cycles pixels across machines.
2. On `media`, add a sibling `posts/cal-<card>-disk-<version-with-hyphens>/` folder. Follow [26.4.1](../cal-2439-disk-26-4-1/) for the files and notes. Include both PNGs, the packed scene, flat print, seed, any simulation maps and inputs, and useful detail crops. Keep rejected options and preview directories out.
3. Add one row at the top of the log with approval date, version, release notes, motif, theme, seed and links. Keep previous folders intact. Publish only the release and intentional kit changes to `media`, not `main`.

## Sources

- [Bricolage Grotesque ExtraBold](OFL-BricolageGrotesque.txt) and [DM Mono Regular](OFL-DMMono.txt): SIL Open Font License 1.1. Keep both license files with the fonts.
- [Paper001](https://ambientcg.com/a/Paper001) displacement for the reverse and [Paper003](https://ambientcg.com/a/Paper003) displacement and roughness for the print: ambientCG, [CC0](https://docs.ambientcg.com/license/).
- `mark.png` is the Calcite mark. `atlas.png` samples a 640 x 640 block Calcite-generated lake, seed `1691256543523180978`.
