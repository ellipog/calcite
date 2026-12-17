# Art direction for Calcite release disks

Open the [approved reference](../cal-2439-disk-26-4-1/calcite-26.4.1-opaque-x.png) and its [paper close-up](../cal-2439-disk-26-4-1/paper-detail.png) before designing a new release. Match the photographic quality and composition, not the rain or the damage.

## Choose the idea

- Read the official Java Edition notes for the exact version. Pick one change a player could recognize. For a patch, look for a visual bug fix before reusing the parent update's theme. For 26.4.1, rain in caves suggested a yellow raincoat, an umbrella and wet paper.
- Keep the angled 3.5-inch disk, tight camera crop, Calcite mark, dominant version number, small Java Edition lockup, pixel emblem, stripes, checker transition and footer. Keep the sticker readable at phone size. Change the shell, shutter, ink palette, icon and light to suit the release.
- Aim for a real object photographed on a tabletop. The theme should read from the disk alone. Start with a quiet surface, directional light and contact shadows. Add a restrained clue at the edge only if it improves the shot. No orange backdrop, floating ornaments, busy scenery or unexplained props. If an effect distracts from the label, remove it.

## Make the materials believable

- Use real scale: a 90 x 94 mm shell, molded grips, shallow recesses, brushed metal, a density opening and a write-protect slider. Default to opaque plastic. An unexplained dark circle behind the label is distracting. Inspect bevels and shadows for clipping, hovering or surfaces fighting each other.
- The sticker is printed paper, not vinyl. Give it visible fibers, fine ink texture, a thin cut edge and a matte uncoated underside. The reference uses 0.08 mm stock. If it lifts, bend the actual sheet without stretching the print. Check the underside in close-up.
- Damage needs a cause. A pristine sticker is often right. Vary the seed for new artwork, use the local material and contact geometry to drive wear, and keep the chosen seed for final rendering. Do not reuse an identical distressed border or stamp the same clump around every edge.
- Rain beads on metal and plastic. On absorbent stock, smaller drops soak in, larger ones shrink and the ink feathers unevenly across nearby colors. Use the transport solver rather than painted circular stains. No ripples without a pool.
- Frost should collect differently on the silver shutter, textured shell and porous paper. Settle snow on real surfaces and vary grain size, clumps and coverage. Avoid fern silhouettes, repeated crystal bouquets and uniformly frosted type. For other themes, ask what actually touches the object and how the materials would respond.
- Prefer measured or photographed texture assets with redistribution rights. Record the source and license. Use physical simulation where interactions matter, and describe approximations honestly.

## Final review

1. Render a preview, then re-render the chosen seed at 4K. Check the exact version, logo, small lettering, URL and print margins. No effects over the version or accidental old text in the pigment map.
2. Inspect the master at 100%: curled corner and backing, metal grain, shell edges and holes, drop contact, ink edges, shadows and any prop. Look for repeated patterns, intersections, hard halos, jagged masks, plastic-looking paper and denoising smears. Fix the material or geometry and render again.
3. Open the X PNG at feed size. The number should read immediately, then the theme. If a prop or effect gets noticed first, simplify it. Show the actual PNG and a detail crop when the change is subtle.
4. Reopen the packed scene away from the source folder. Verify embedded textures and a relative output path that cannot overwrite the master. Confirm 3840 x 2160 and 2048 x 1152. Archive only after approval using the [release log](README.md). Artwork approval does not establish that a public server build is available.
