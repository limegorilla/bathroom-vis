# Bathroom visualiser

A dimensional 3D model of the bathroom, rendered with three.js / React Three Fiber.

The point is not to look pretty. It is to be **correct to the millimetre** so that
layout problems show up before anything is bought or built.

## Running it

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

## The one file that matters

Everything lives in [`src/scene/config.ts`](src/scene/config.ts). All values are in
millimetres, and the scene is built directly in millimetres, so the numbers you
type are the numbers in the model.

Plan coordinate system, as seen from above with the door at the bottom:

```
        y = 0   (far wall)
         ┌─────────────────────────────┐
         │                             │
         │            ROOM             │
         │                             │
         │                             ├── notch
         └──[door]─────────────────────┘
              y = DEPTH (door wall)
```

- `x` = 0 at the **left** wall, increasing right
- `y` = 0 at the **far** wall, increasing toward the **door**

The whole room is built centred on the origin internally, and camera presets are
authored in the same plan coordinates and converted once in `Viewer.tsx`
(`toWorld`). Do not mix the two.

### Making a change

Change a number in `config.ts` and the view updates. Examples:

- Bath 1700 → 1600: edit `BATH.length`
- Move the vanity 200mm south: `VANITY.y += 200`
- Wider door: `DOOR.width`
- Different room width: `ROOM.width` — the notch, bath and walls all follow,
  because they are written in terms of each other

## Camera presets

Defined in `VIEWS` at the bottom of `config.ts`. A preset can carry:

| Field     | Effect                                                     |
| --------- | ---------------------------------------------------------- |
| `position`| Camera location in plan coords                              |
| `target`  | Look-at point in plan coords                                |
| `fov`     | Field of view                                               |
| `cutaway` | Lower all walls to `CUTAWAY` height (dollhouse read)         |
| `omit`    | Walls to leave out entirely, so the camera can see in        |

## Checking the geometry

```bash
pnpm verify
```

Runs assertions against `config.ts` and prints a report. Exits non-zero on
failure, so it can gate a change.

This is the **primary** way correctness is established. Anything that is a
*matter of dimension* — an opening that does not fit, two fixtures intersecting,
a fixture outside the room polygon, a boxing over a window — is caught here by
arithmetic. It runs in well under a second.

Three severities:

| Level  | Meaning                                                                 |
| ------ | ----------------------------------------------------------------------- |
| `FAIL` | Physically impossible, or contradicts a measurement you gave me          |
| `warn` | Possible, but you should look at it deliberately                         |
| `info` | A fact worth knowing, not a judgement                                    |

Screenshots are still needed — but only for things arithmetic cannot answer:
lighting, materials, composition, and whether something *looks* wrong.

## Screenshotting

Useful for verifying a change without opening a browser:

```bash
pnpm dev                      # in one shell
pnpm shoot /tmp/view.png plan # in another
```

Valid view ids: `plan`, `door`, `corner`, `shower`, `bath`.

This drives Microsoft Edge through puppeteer-core. Change `executablePath` in
`scripts/shoot.mjs` if you are on a machine without Edge.

## The door

Click the door leaf in the 3D view, or use the **Open door** button in the header.
It is hinged on one jamb and swings inward through 90°, and the swept quadrant is
drawn on the floor so the swing can be judged against what is near it.

The leaf is a **1981 × 610 × 35mm** (2'0") door in a 686mm lining, which is the
"610/686" pairing the merchants list:

```
610 leaf + 2 x (35 lining + 3 gap) = 686 opening
```

`DOOR.returnToNotch` is the clear wall left between the opening and the notch
return wall, to land the architrave on. The opening is pushed as far right as
that allows, which is the whole reason for going down to a 610 leaf.

The hinge side is `DOOR.hinge` in `config.ts`. `pnpm verify` prints the numbers
for **both** hinge sides every run, so the choice can be made on evidence:

```
info  hinge option — right   opens toward the notch: 101mm clear when open...
info  hinge option — left    opens toward the shower: 225mm clear when open...
```

The door is also drawn clamped to `CUTAWAY` height in cut-away mode, and the
leaf gets a floor-projected line — a 40mm leaf viewed from directly above is
otherwise almost invisible against a pale floor.

## Fitted furniture

The plan uses the Wickes **Winsford** fitted range. Real specs live in
`src/scene/products.ts`, copied from the retailers' own spec tables — not
estimated:

| Unit | SKU | W | D | H |
| --- | --- | --- | --- | --- |
| Vanity 600 | 314732 | 600 | 307 | 820 |
| Toilet unit 500 (standard) | 314734 | 500 | 307 | 820 |
| Base 250 (standard) | 314721 | 250 | 307 | 820 |
| Base 600 (standard) | 314727 | 600 | 307 | 820 |

**Standard depth is 307mm, slimline is 207mm.** The plan is entirely standard
depth, so both runs sit on one line and meet flush in the corner with no step.
The 207mm slimline units (SKUs 314733 toilet, 314722 base) are still in
`products.ts` but unused — easy to reinstate if a slimline run is ever wanted.

`src/scene/furniture.ts` builds the runs. The filler is **computed, not typed**:
the left run is whatever it is, and `LEFT_RUN_FILLER` absorbs the remainder so
the vanity always lands exactly `FURNITURE.gapToShower` short of the shower.
Change a unit and everything reflows.

Current layout, all 307mm deep:

```
left  base600      y 40..640
left  vanity600    y 640..1240    -> 100mm to the shower
far   base600      x 407..1007
far   base250      x 1007..1257
far   wc500        x 1257..1757   -> 113mm to the bath
```

The toilet unit is deliberately last in the far run, so the WC sits at the far
right, nearest the bath. Runs are declared as ordered lists of `{ id, product }`
entries, so the same product can appear more than once (there are two base 600s).

## Swapping furniture sets

`Furniture: Fitted / Provisional` in the header. Both arrangements coexist —
the provisional standalone WC and vanity are still there, sharing the bath,
shower and towel rail with the fitted run. Nothing was deleted.

The wall-hung pan has no cistern and no pedestal, and projects 540mm off the
WC unit's face.

## The left-wall service void

`ROOM.serviceVoid` is a new stud wall built off the structural left wall,
carrying the shower pipework, a concealed valve body, tile backer and tile. The
finished face is at `x = serviceVoid`, so:

- everything hung on the left wall (shower, vanity, mirror) moves right by it
- the room loses that much usable width (`ROOM.finishedWidth`)
- the shower is pushed toward the door opening

It is set to **100mm**, and that number is doubly constrained rather than
picked:

```
75mm CLS stud + 12.5mm tile backer + ~12mm adhesive and tile = ~100mm
```

and

```
100mm  >= 90mm   minimum for a concealed thermostatic valve body
100mm  <= 104mm  cap imposed by the wall return beside the door
```

So the valve sets the floor and the door sets the ceiling, and they meet with
4mm to spare. `pnpm verify` prints the trade-off either side of it:

```
info  service void trade-off    0mm: return 204  walk 211
                               50mm: return 154  walk 164
                               75mm: return 129  walk 140
                              100mm: return 104  walk 116 <-
                              125mm: return  79! walk  92
                              150mm: return  54! walk  68
```

Note what the void does to the walk: it costs 95mm of clearance on the
door-to-basin route, which is more than the chamfer ever bought.

## Specified products

Real products, real published dimensions — same treatment as the fitted
furniture. `src/scene/config.ts` holds the figures.

| Product | Spec |
| --- | --- |
| Bath — Nuie Linton square single ended, `LSE1770FE` | **1700 × 700mm**, rim assumed 520 installed |
| Tray — Elle Right Hand Slimline quadrant | **1200 × 900 × 25mm** |
| Enclosure — Fabio gunmetal sliding quadrant | **1200 × 900 × 1950mm**, 8mm glass, universal hand |

`BATH_LENGTH` in `config.ts` drives the bath, and **the notch is derived from
it** — `NOTCH.depth = ROOM.depth - BATH_LENGTH` — so the bath foot always butts
the notch wall and the two can never drift apart. At 1700 the notch is
700 × 940; a 1600 bath (`LSE1670FE`) would give 700 × 1040.

## The shower

A 1200 × 900 quadrant in the bottom-left corner: the long side (1200) runs up
the **left wall**, the short side (900) along the **door wall**. That way round
is forced — 1200 along the door wall would reach x 1300 and collide with the
door opening at x 1104.

The front is a **true quarter circle**, not an ellipse, and it is **tangent to
the two free edges** — the construction taken off the manufacturer's setting-out
diagram. That makes the straight leads fall out of the radius:

```
width  − radius = 260mm  across the door wall
length − radius = 560mm  up the left wall
```

`exposedPerimeter()` produces that outline once and is shared by the tray, the
glass ribbon and the top rail, so they cannot disagree. `SHOWER.radius` is the
only knob: change it and the leads follow.

Radius uncertainty, stated plainly: tracing the diagram's straight leads gives
300mm and 550mm, implying R600–650; fitting the arc alone implies ~720. The
drawing is not perfectly to scale, so 640 is the compromise. This is the one
number worth confirming against the product drawing, and it moves the
door-to-basin clearance appreciably.

The glass is a genuine 8mm ribbon extruded along the same curve, with a second
leaf at a larger radius to represent the sliding panel — which is what a
quadrant slider physically is.

`pnpm verify` checks the curved front against a square tray to prove it earns
its keep:

```
ok  door-to-basin walk does not pass through the shower   121mm
ok  quadrant front is no worse than a square tray         0mm square -> 121mm curved
```

Worth noting: an earlier ellipse approximation scored 296mm on this same
measure. The real quarter-circle-with-leads is fuller near the door wall, so it
gives back 175mm. The approximation was flattering the layout, which is exactly
why deriving it from the diagram mattered.

That is the clearest signal yet that the chamfer was the wrong tool: a curved
front was always going to be better, and no chamfer size got close.

## Wall modes

Three settings in the header:

- **Full height** — every wall, all the way up. Accurate. Stand in it.
- **See-through** — same full-height geometry, but any wall the camera is
  looking at *from outside* is culled. From inside the room every wall is
  visible, so you see proper interior faces looking out; from outside the near
  walls vanish and you can see in. Works from any angle, no fixed cut-away.
- **Hidden** — no walls at all.

See-through is a per-plane side test, not a fixed dollhouse cut. Each wall group
knows its outward plan normal, and `useXRayCull` hides the group when

```
dot(cameraPlanPosition - pointOnWallPlane, outwardNormal) > 1
```

i.e. when the camera is on the far side of that wall. A 1mm epsilon stops a
wall flickering as the camera crosses its own plane, where it is edge-on and
contributes nothing anyway. Because it culls whole groups, the far wall's
windows and boards disappear with it rather than floating.

Presets suggest a mode via `VIEWS[].wallMode`; the control overrides it.

## Current state

**Pass 1 — dimensional blockout.** Geometry is right, materials are not. Fixtures
are parametric stand-ins with the correct footprint and height, not models of the
actual products. No tiling, no skirting, no fitted furniture.

Windows are modelled with their real openings, 190mm reveals and window boards.
