# Design

The site is light only. The layout rules are adapted from the Apple analysis in
[VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (MIT licence).
The palette of objects, the typeface, the 3D scenes and the components are our own.

## Principles

1. **The objects carry the colour.** Page chrome is white, pale grey and ink. Yellow, green, lilac and red belong to the suitcase, passport, globe, stamps and charts.
2. **One blue means "you can act on this".** `#0066cc` is for links, main buttons and sliders only.
3. **Scroll moves things, and scrolling back undoes it.** The suitcase and the globe follow the scroll position. Nothing blocks the page. Only the object on show moves by itself, gently, and it stops when it leaves.
4. **Every toy shows real data.** The passport, stickers and boarding pass use the visitor's own choices. Counts and dates come from `knowledge/`.
5. **No shadows on interface elements.** Only 3D objects cast shadows.

## Tokens (`src/app/globals.css`)

| Token | Value | Use |
| --- | --- | --- |
| `paper` / `surface` / `sunk` | `#f5f5f7` / `#ffffff` / `#e8e8ed` | Alternating bands, wells |
| `ink` / `muted` / `line` | `#1d1d1f` / `#5f6066` / `#d9d9de` | Text, secondary text, dividers |
| `accent` | `#0066cc` | Actions only |
| `pin` | `#c2352b` | Your choices on the map, urgent dates |
| `rose` `butter` `leaf` `lilac` `apricot` | soft tints | Status labels, charts, stamps |

Type is Mona Sans. Headings are wide and tight (`.display`), body text is normal width.
Buttons, tabs and the floating switcher are pills. Panels use a 20 px radius, fields 13 px.

## Scroll story

The story: unzip an empty case, prepare five things and pack each one, close and zip the case,
then load it on a plane that takes off.

- `src/components/home/case-poses.ts` holds the timing and positions of all ten stops, as pure functions of the scroll position.
- `CaseScene.tsx` draws the objects. `case-art.ts` paints the passport, stamps, documents and ticket.
- To add an item, add a stop, an entry in `ITEMS` and a panel in `Story.tsx`.
- The tests check the order: nothing is packed before the case opens, the lid waits for the last item, and the plane waits for the case.

## Always keep

- With reduced motion on, the scenes change stop to stop without travel, and the globe stays whole.
- Without WebGL, the story becomes plain sections and the globe becomes a flat map.
- Every 3D choice can also be made with a normal button or link.
