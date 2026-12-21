# Cal in Blockbench

![Cal idling](idle.gif) ![Cal dancing](dance.gif)

A vanilla-style version of [Cal](../cal-2230-cal-mascot/Guide.md), the Calcite mascot. The body is 10 by 8 by 8 pixels, with one 64 by 64 texture and one texture pixel to a model unit.

## Files

- `cal.bbmodel`: the model and its animations. It's a Generic Model, saved with Blockbench 5.2.4.
- `cal.glb`: the same model and animations as glTF.
- `cal.png`: the texture.
- `Viewer.html`: turns the model and plays each animation in a browser. Download it to open it.
- `skin.calx` and `cal.calx`: paint the texture and write the model. `calx cal.calx <folder>` writes `cal.png` and `raw.bbmodel`, which Blockbench opens. Keep the two files in one folder.

## Animations

All of them loop, at 20 frames a second: `idle`, `hop`, `laugh`, `dance`, `love`, `sleep`, `suspicious` and `spin`. There's a transparent GIF of each.

The other faces, the headphones and what floats up are tucked inside the block. An animation moves the ones it uses out, so keep the body opaque.

## Texture

Keep each material to a few close tones, in soft clumps, lighter at the top and darker at the foot. The white fades into the blue through the pale tones in between, down the sides and around the front corners.

The GIFs and the viewer use the light vanilla gives an entity in the inventory. Blockbench's own light makes the sides a little darker.
