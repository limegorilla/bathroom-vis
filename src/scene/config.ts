/**
 * Single source of truth for the bathroom.
 *
 * ALL DIMENSIONS IN MILLIMETRES. The three.js scene works in mm directly,
 * so every number you read here is the number you typed.
 *
 * Coordinate system (plan / top-down):
 *
 *        y=0  (far wall, away from door)
 *         ┌─────────────────────────────┐
 *         │                             │
 *         │            ROOM             │
 *         │                             │
 *         │                             ├── notch (inset)
 *         └──[door]─────────────────────┘
 *              y=DEPTH (door wall)
 *
 *   x: 0 at the LEFT wall, increasing to the right.
 *   y: 0 at the FAR wall, increasing toward the DOOR.
 *
 * In three.js this maps to world (x, height, z) with z = y.
 */

export type Vec2 = { x: number; y: number };

// ---------------------------------------------------------------------------
// ROOM SHELL
// ---------------------------------------------------------------------------

export const ROOM = {
	/** Left wall -> right wall */
	width: 2570,
	/** Far wall -> door wall */
	depth: 2640,
	ceiling: 2400,
	/** Internal partition — the new left and door walls. */
	wallThickness: 120,
	/** External wall, i.e. the window wall. Must exceed WINDOW_DETAIL.reveal. */
	externalWallThickness: 300,

	/**
	 * Service build-up on the left wall.
	 *
	 * This is a new stud wall built off the structural wall, carrying the shower
	 * pipework, a concealed valve body, tile backer and tile. The finished, tiled
	 * face is at x = `serviceVoid` — so the room loses this much usable width and
	 * everything hung on the left wall moves right by the same amount.
	 *
	 * 100mm is the smallest depth that takes a concealed thermostatic valve body
	 * (typically 70-90mm) plus vertical 15mm runs and a 22mm supply:
	 *
	 *   75mm CLS stud + 12.5mm tile backer + ~12mm adhesive and tile = ~100mm
	 *
	 * Below that you are limited to surface-mounted or bar valves, which is a
	 * different design decision, not a saving. Above it you lose room width for
	 * nothing. See the sensitivity table in `pnpm verify` for what it costs.
	 */
	serviceVoid: 100,

	/** Usable width between finished surfaces. */
	get finishedWidth() {
		return this.width - this.serviceVoid;
	},
};

/**
 * Nuie "Linton" square single ended bath — 1700 x 700mm (SKU LSE1770FE).
 *
 * Change BATH_LENGTH and the notch follows automatically, so the bath foot
 * always butts the notch wall.
 */
const BATH_LENGTH = 1700;
const BATH_WIDTH = 700;

/**
 * Inset in the bottom-right corner.
 * "700mm wide by 940mm high" on the plan, read as x-width / y-depth.
 * This is what makes the room L-shaped.
 */
export const NOTCH = {
	/** Width is set by the bath: this wall continues the bath's outer face. */
	get width() {
		return BATH_WIDTH;
	},
	/** Depth is whatever is left once the bath has run along the right wall. */
	get depth() {
		return ROOM.depth - BATH_LENGTH;
	},
	/** Derived: sits flush to the right wall, ends flush to the door wall */
	get x() {
		return ROOM.width - this.width;
	},
	get y() {
		return ROOM.depth - this.depth;
	},
};

/**
 * Boxed-in soil stack, top-left corner.
 * Width is 180 so it finishes flush with the left window's frame.
 */
export const STACK = {
	width: 180,
	depth: 200,
	x: 0,
	y: 0,
};

/**
 * Doorway in the door wall (y = ROOM.depth).
 *
 * Sized for a 1981 x 610 x 35mm leaf — the restricted-space size, deliberately
 * chosen over the 762mm (2'6") default to buy back wall on both sides.
 *
 * A 610 leaf takes a 686mm lining kit, which is the "610/686" pairing the door
 * merchants list: 610 leaf + 2 x (35 lining + 3 gap) = 686.
 */
export const DOOR = {
	/** Standard lining kit to suit a 610mm leaf. */
	openingWidth: 686,
	/** Standard lining kit height, i.e. the structural opening. */
	openingHeight: 2032,

	/** 1981 x 610 x 35 */
	leaf: { width: 610, height: 1981, thickness: 35 },

	/** Gap between the leaf and the lining, each side and at the head. */
	gap: 3,
	/** Height of the leaf off the finished floor. */
	floorGap: 10,

	/**
	 * Clear wall left between the opening and the notch return wall, so the
	 * architrave has something to land on. The opening is pushed as far right
	 * as this allows — which is the whole point of going down to a 610 leaf.
	 */
	returnToNotch: 80,

	/** Derived: opening pushed right until only `returnToNotch` is left. */
	get x() {
		return NOTCH.x - this.returnToNotch - this.openingWidth;
	},

	/**
	 * Which jamb the leaf is hinged on, looking in from outside the room:
	 * 'left' is the shower side, 'right' is the notch side.
	 *
	 * With an 800mm door and no wall return this was forced to 'right'. At 610
	 * wide and shifted right, a left hinge is viable again — see `pnpm verify`.
	 */
	hinge: "right" as "left" | "right",
	/** Hangs inward, into the room. */
	opensInward: true,
};

/** Lining thickness implied by the opening and the leaf. */
export const DOOR_LINING =
	(DOOR.openingWidth - DOOR.leaf.width - 2 * DOOR.gap) / 2;

/**
 * Windows are all on the far wall (y = 0), opposite the door.
 *
 * Measured to the outside of the frame. Both share the same sill and height.
 * "x" is measured from the left wall.
 */
export type WindowOpening = {
	id: string;
	x: number;
	width: number;
	sill: number;
	height: number;
};

export const WINDOWS: WindowOpening[] = [
	{ id: "left", x: 180, width: 630, sill: 1090, height: 950 },
	{
		id: "right",
		x: ROOM.width - 450 - 1200,
		width: 1200,
		sill: 1090,
		height: 950,
	},
];

export const WINDOW_DETAIL = {
	/** Depth of the reveal: how far the glazing sits back from the room face. */
	reveal: 190,
	/** Frame member width. */
	frame: 50,
	/** How far the window board projects past the room face. */
	boardNosing: 40,
	boardThickness: 30,
};

// ---------------------------------------------------------------------------
// FIXTURES
// ---------------------------------------------------------------------------
// Positions are taken from the top-down screenshot and should be treated as
// provisional until confirmed against real measurements.

export const BATH = {
	/** Along the right wall, from the far wall toward the door */
	x: ROOM.width - BATH_WIDTH,
	y: 0,
	/** Across the room (x) */
	width: BATH_WIDTH,
	/** Along the room (y) */
	length: BATH_LENGTH,
	/**
	 * Rim height above finished floor. The product's own height is 400mm; an
	 * installed rim sits higher on its frame. ASSUMED.
	 */
	rim: 520,
	/** Interior depth of the tub below the rim */
	innerDepth: 340,
	/** Tub inner wall thickness */
	innerInset: 60,
};

const TRAY_SHORT = 900;
const TRAY_LONG = 1200;

export const SHOWER = {
	/** Bottom-left corner: against the finished left wall and the door wall */
	x: ROOM.serviceVoid,
	y: ROOM.depth - TRAY_LONG,
	/** Along the door wall (x) — the short side, so it clears the doorway */
	width: TRAY_SHORT,
	/** Up the left wall (y) — the long side */
	length: TRAY_LONG,

	/**
	 * Radius of the curved front, taken off the manufacturer's setting-out
	 * diagram rather than assumed.
	 *
	 * The front is a TRUE QUARTER CIRCLE, not an ellipse, and it is tangent to
	 * the two free edges. That makes the straight leads fall out of the radius:
	 *
	 *   width  - radius = 260mm  across the door wall
	 *   length - radius = 560mm  up the left wall
	 *
	 * Traced from the diagram, the straight leads read as 300mm and 550mm,
	 * implying a radius of 600-650; fitting the arc alone implies ~720. The
	 * drawing is not perfectly to scale, so 640 is the compromise and the one
	 * number here worth confirming against the product drawing.
	 */
	radius: 640,
	/**
	 * Elle Right Hand Slimline quadrant tray, 1200 x 900 x 25mm.
	 * The front is a quarter ellipse: 900mm across the door wall, 1200mm up
	 * the left wall. An elliptical front is an approximation — the real tray
	 * may use a circular arc with a straight section, which sits a little
	 * differently mid-span.
	 */
	trayHeight: 25,

	/** Fabio gunmetal sliding quadrant enclosure, 1200 x 900 x 1950mm. */
	screenHeight: 1950,
	/** 8mm glass, per the enclosure spec. */
	glassThickness: 8,
};

export const WC = {
	/** Against the far wall, between vanity and bath */
	x: 1120,
	y: 0,
	width: 380,
	/** Projection from the wall */
	depth: 640,
	seatHeight: 400,
	cisternTop: 780,
};

export const VANITY = {
	/** Against the finished left wall, north of the shower */
	x: ROOM.serviceVoid,
	y: 250,
	/** Projection from the left wall */
	depth: 450,
	/** Along the left wall (y) */
	width: 800,
	height: 850,
};

/** Mirror cabinet above the vanity. */
export const MIRROR = {
	width: 600,
	height: 700,
	/** Bottom edge above finished floor */
	sill: 1100,
};

/** Wall-mounted towel radiator, on the notch wall (the return wall). */
export const TOWEL_RAIL = {
	width: 500,
	height: 1200,
	/** Bottom edge above finished floor */
	sill: 400,
	/** Projection from wall */
	depth: 80,
};

// ---------------------------------------------------------------------------
// PRESENTATION
// ---------------------------------------------------------------------------

export type WallId =
	| "far"
	| "left"
	| "right"
	| "door"
	| "notchReturn"
	| "notchFace";

/**
 * How the shell is drawn.
 *
 * - `full`    every wall, all the way up
 * - `hidden`  no walls at all
 * - `xray`    full height, but any wall the camera is looking at from outside
 *             is culled, so you can always see in. From inside the room the
 *             walls are visible as normal.
 */
export type WallMode = "full" | "hidden" | "xray";

export type ViewPreset = {
	id: string;
	label: string;
	/** Camera position in mm */
	position: [number, number, number];
	target: [number, number, number];
	fov?: number;
	/** Wall mode this view starts in. The header control overrides it. */
	wallMode?: WallMode;
};

/** Eye height used for all standing viewpoints. */
export const EYE = 1600;

export const VIEWS: ViewPreset[] = [
	{
		id: "plan",
		label: "Plan (top-down)",
		// Slightly off-axis so it reads as 3D like your planner screenshot, and
		// walls are cut away in this view so you can see into the room.
		position: [ROOM.width / 2, 7800, ROOM.depth / 2 + 2400],
		target: [ROOM.width / 2, 200, ROOM.depth / 2],
		fov: 30,
		wallMode: "xray",
	},
	{
		id: "door",
		label: "Standing in the doorway",
		position: [DOOR.x + DOOR.openingWidth / 2, EYE, ROOM.depth - 150],
		target: [ROOM.width * 0.3, 850, 250],
		fov: 62,
	},
	{
		id: "corner",
		label: "Corner overview",
		// Standing outside, front-left: the door wall and left wall are removed so
		// you can see into the room.
		position: [-2700, 4000, ROOM.depth + 3000],
		target: [ROOM.width * 0.5, 900, ROOM.depth * 0.45],
		wallMode: "xray",
	},
	{
		id: "shower",
		label: "In the shower",
		position: [SHOWER.width / 2, EYE, SHOWER.y + SHOWER.length / 2],
		target: [ROOM.width, 900, 300],
	},
	{
		id: "bath",
		label: "In the bath",
		position: [
			BATH.x + BATH.width / 2,
			BATH.rim + 900,
			BATH.y + BATH.length * 0.7,
		],
		target: [300, 800, 900],
	},
];
