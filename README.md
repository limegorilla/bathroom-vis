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

The hinge side is `DOOR.hinge` in `config.ts`. It is currently forced to `right`:
a left hinge would swing straight into the shower enclosure, which sits flush with
that jamb. Flip it and `pnpm verify` will tell you what it collides with.

The door is also drawn clamped to `CUTAWAY` height in cut-away mode, and the
leaf gets a floor-projected line — a 40mm leaf viewed from directly above is
otherwise almost invisible against a pale floor.

## Wall modes

The `Walls` control in the header has three settings, because "full height" and
"can actually see the room" are in tension:

- **Full height** — accurate. Stand in it, check sight lines and headroom.
- **Cut-away** — everything vertical cut to `CUTAWAY` (1150mm). How a dollhouse
  model reads from above. Default for the plan view.
- **Hidden** — fastest way to reason about plan relationships.

Presets suggest a mode; the control overrides it.

## Current state

**Pass 1 — dimensional blockout.** Geometry is right, materials are not. Fixtures
are parametric stand-ins with the correct footprint and height, not models of the
actual products. No tiling, no skirting, no fitted furniture.

Windows are modelled with their real openings, 190mm reveals and window boards.
