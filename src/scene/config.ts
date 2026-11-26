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
};

/**
 * Inset in the bottom-right corner.
 * "700mm wide by 940mm high" on the plan, read as x-width / y-depth.
 * This is what makes the room L-shaped.
 */
export const NOTCH = {
	width: 700,
	depth: 940,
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

/** Doorway in the door wall (y = ROOM.depth). */
export const DOOR = {
	/** Distance from the left wall to the near edge of the opening */
	x: 900,
	width: 800,
	/** Opening height. ASSUMED standard UK internal door. */
	height: 1980,
	/**
	 * Which jamb the door is hinged on. Looking in from outside the room:
	 * 'left' is the shower side, 'right' is the notch side.
	 *
	 * Forced to 'right' by geometry — a left hinge would swing straight into
	 * the shower enclosure, which sits flush with that jamb.
	 */
	hinge: "right" as "left" | "right",
	/** Hangs inward, into the room. */
	opensInward: true,
	leafThickness: 40,
};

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
	x: ROOM.width - 700,
	y: 0,
	/** Across the room (x) */
	width: 700,
	/** Along the room (y) — Travis: you wrote "700w 1700h"; read as 1700 long */
	length: 1700,
	/** Rim height above finished floor */
	rim: 550,
	/** Interior depth of the tub below the rim */
	innerDepth: 400,
	/** Tub inner wall thickness */
	innerInset: 60,
};

export const SHOWER = {
	/** Bottom-left corner: against the left wall and the door wall */
	x: 0,
	y: ROOM.depth - 1300,
	/** Along the door wall (x) */
	width: 900,
	/** Up the left wall (y) */
	length: 1300,
	trayHeight: 45,
	/** ASSUMED — "1300" may have been this. Flagged for confirmation. */
	screenHeight: 1900,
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
	/** Against the left wall, north of the shower */
	x: 0,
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

export type ViewPreset = {
	id: string;
	label: string;
	/** Camera position in mm */
	position: [number, number, number];
	target: [number, number, number];
	fov?: number;
	/** Walls left out of this view so the camera can see in. */
	omit?: WallId[];
	/** Lower the walls to CUTAWAY height for a dollhouse read. */
	cutaway?: boolean;
};

/** Eye height used for all standing viewpoints. */
export const EYE = 1600;

/** Wall height used for the cut-away plan view. */
export const CUTAWAY = 1150;

export const VIEWS: ViewPreset[] = [
	{
		id: "plan",
		label: "Plan (top-down)",
		// Slightly off-axis so it reads as 3D like your planner screenshot, and
		// walls are cut away in this view so you can see into the room.
		position: [ROOM.width / 2, 7800, ROOM.depth / 2 + 2400],
		target: [ROOM.width / 2, 200, ROOM.depth / 2],
		fov: 30,
		cutaway: true,
	},
	{
		id: "door",
		label: "Standing in the doorway",
		position: [DOOR.x + DOOR.width / 2, EYE, ROOM.depth - 150],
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
		omit: ["door", "left"],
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
