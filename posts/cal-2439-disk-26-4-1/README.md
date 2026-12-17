# Calcite for Minecraft Java 26.4.1

[X PNG](calcite-26.4.1-opaque-x.png) · [4K master](calcite-26.4.1-opaque.png) · [Packed Blender scene](calcite-26.4.1-opaque.blend) · [Release log and kit](../cal-2439-update-disks/)

![Yellow Calcite disk on a rain-spattered blue surface, with a pixel umbrella and a water-damaged 26.4.1 label](calcite-26.4.1-opaque-x.png)

Approved 2026-12-17. [MC-313856](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4-1) fixed rain inside caves in upgraded worlds. The opaque yellow shell, blue steel shutter and curled paper label reference that fix.

From the [template folder](../cal-2439-update-disks/):

```sh
calx floppy.calx 26.4.1 opaque 4k 511324760
```

The PNGs are the approved originals. The editable scene has six packed textures and writes to `//rerender.png`. It can be opened without the generator. To reproduce the original simulation after template changes, use the kit from the commit that added this folder.

| Detail | Files |
| --- | --- |
| Print and seed | [Flat sticker](label.png), [seed](seed.txt) |
| Water on paper | [Contact points](contacts.txt), [moisture](moisture.png), [transported ink](pigment.png), [remaining bead scales](scales.txt) |
| Full-resolution crops | [Stripes](paper-detail.png), [checks](checker-detail.png) |

![Water wicking into the printed stripes](paper-detail.png)

![Ink spreading between the printed squares](checker-detail.png)
