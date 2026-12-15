# Cal, the Calcite mascot

![Cal with the key light on the left, near center and on the right](Lighting.png)

## Lighting

Open `source/Cal.blend` in Blender 5.3.1 with EEVEE and Rendered view. Keep the Standard color transform. Shader to RGB requires EEVEE, not Cycles.

Select `Key` in `04 Studio` and rotate it to change the light direction. It is a Sun, so moving it without rotating it has no effect. `Fill` softens the dark side. `Facet gleam` controls the narrow reflection on the two crystals. The key casts shadows under the crystals and headphones.

The constant ramps convert light intensity to four tones. The side goes from navy `#10226D` through cobalt `#1838D0` and blue `#3861EE` to periwinkle `#7094FF`. Keep the linework `#101947` independent of light. Keep the face warm white `#F8F8F5` in the light, cheeks `#FF94A4` and tongue `#FF6081`.

## Animation and expressions

`Cal / turn` rotates the whole character under fixed lights. Frame 1 is the portrait, 42 the back and 90 the front. Render frames 1 to 96 at 24 fps. Frame 97 repeats the first pose. Set your output folder before rendering.

![Smile, Laugh and Please](Expressions.png)

Use the Outliner filter to expose the monitor and camera columns. Enable both for just one `03 Face` collection. The eye icon alone does not affect renders. `source/Cal-Reactions.blend` also includes Chill, Sleep, Blank, Love and Suspicious. Enable `05 Headphones` with Chill.

## Portable model

`source/Cal.glb` contains the smiling pose. Use a key light and some environment light. The body uses standard glTF metallic-roughness materials, not baked colors. Outlines and facial features stay unlit. Respect backface culling on the outline. Shadow quality depends on the viewer. Standard glTF does not carry the EEVEE color ramps. For exact bands, use Blender or the transparent renders.

## Drawing Cal

Keep the body about five units wide, four high and four deep. The taller crystal leans left from the viewer's perspective, reaching about a third of the block height above the top. Leave a notch between the two flat tips. Keep the eyes a quarter of the face width in from either side. Use square flecks at opposite corners and the Calcite mark on the back.

Use the original 2D art in `reference/` for Discord emoji and the model for stickers. The `renders/` folder contains ten 1600 px transparent PNGs and a four-second transparent WebP.
