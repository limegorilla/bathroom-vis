import { ROOM, SHOWER } from "./config.ts";
import { type Product, type ProductKey, WINSFORD } from "./products.ts";

/**
 * How the Winsford units are arranged.
 *
 * Two runs meeting in the top-left corner:
 *
 *   - the LEFT run is against the finished left wall, measured along +y from
 *     the far wall, and carries the vanity next to the shower
 *   - the FAR run is against the far wall, measured along +x, and carries the
 *     wall-hung WC at its far end, next to the bath
 *
 * Every unit is standard depth (307mm), so both runs sit on one line and meet
 * flush in the corner with no step. Change an order below and everything
 * downstream reflows — the filler absorbs the difference.
 */

export type Orientation = "left" | "far";

export type PlacedUnit = {
	/** Unique per instance, so the same product can appear more than once */
	id: string;
	key: ProductKey;
	product: Product;
	orientation: Orientation;
	/** Plan position of the unit's near-left corner */
	x: number;
	y: number;
	/** Extent along the wall */
	length: number;
	/** Extent out from the wall */
	depth: number;
};

export const FURNITURE = {
	/** Clear gap between the vanity and the shower enclosure. */
	gapToShower: 100,
	/**
	 * Wall-hung pan, hung off the WC unit's front face. No cistern, no pedestal.
	 */
	pan: {
		projection: 540,
		width: 360,
		/** Top of the seat */
		seatHeight: 400,
		/** Underside of the bowl, i.e. how far it floats off the floor */
		underBowl: 180,
	},
} as const;

type RunEntry = { id: string; product: ProductKey };

/** Order along the left wall, starting at the far wall. */
const LEFT_ORDER: RunEntry[] = [
	{ id: "left-base600", product: "base600" },
	{ id: "left-vanity600", product: "vanity600" },
];

/**
 * Order along the far wall, starting where the left run ends. The toilet unit
 * goes last so the WC ends up at the far right of the run, nearest the bath.
 */
const FAR_ORDER: RunEntry[] = [
	{ id: "far-base600", product: "base600" },
	{ id: "far-base250", product: "base250" },
	{ id: "far-wc500", product: "wc500" },
];

const sum = (run: RunEntry[]) =>
	run.reduce((total, e) => total + WINSFORD[e.product].width, 0);

/** Every unit in a run must agree on depth, or the front line steps. */
const runDepth = (run: RunEntry[]) =>
	run.reduce((d, e) => Math.max(d, WINSFORD[e.product].depth), 0);

export const LEFT_RUN_DEPTH = runDepth(LEFT_ORDER);
export const LEFT_RUN_LENGTH = sum(LEFT_ORDER);

/**
 * The left run has to stop `gapToShower` short of the shower, so whatever is
 * left over becomes a filler at the far end. Recomputed, never hard-coded.
 */
export const LEFT_RUN_FILLER =
	SHOWER.y - FURNITURE.gapToShower - LEFT_RUN_LENGTH;

export function buildRuns(): PlacedUnit[] {
	const placed: PlacedUnit[] = [];

	// Left run: width measures along +y, depth along +x.
	let cursorY = LEFT_RUN_FILLER;
	for (const entry of LEFT_ORDER) {
		const product = WINSFORD[entry.product];
		placed.push({
			id: entry.id,
			key: entry.product,
			product,
			orientation: "left",
			x: ROOM.serviceVoid,
			y: cursorY,
			length: product.width,
			depth: product.depth,
		});
		cursorY += product.width;
	}

	// Far run: width measures along +x, depth along +y.
	let cursorX = ROOM.serviceVoid + LEFT_RUN_DEPTH;
	for (const entry of FAR_ORDER) {
		const product = WINSFORD[entry.product];
		placed.push({
			id: entry.id,
			key: entry.product,
			product,
			orientation: "far",
			x: cursorX,
			y: 0,
			length: product.width,
			depth: product.depth,
		});
		cursorX += product.width;
	}

	return placed;
}

export const RUNS = buildRuns();

/** Plan rect of a placed unit. */
export function unitRect(u: PlacedUnit) {
	return u.orientation === "left"
		? { x: u.x, y: u.y, w: u.depth, h: u.length }
		: { x: u.x, y: u.y, w: u.length, h: u.depth };
}

const VANITY_UNIT = RUNS.find((u) => u.product.kind === "vanity");
const WC_UNIT = RUNS.find((u) => u.product.kind === "wc");

/**
 * Where you actually stand to use the basin — clear of the cabinet front.
 * Used by the verification script to judge circulation.
 */
export const BASIN_STAND: [number, number] = VANITY_UNIT
	? [
			VANITY_UNIT.x + VANITY_UNIT.depth + 380,
			VANITY_UNIT.y + VANITY_UNIT.length / 2,
		]
	: [800, 650];

/** Plan rect of the wall-hung pan, projected off the WC unit's front face. */
export const PAN_RECT = WC_UNIT
	? {
			x: WC_UNIT.x + WC_UNIT.length / 2 - FURNITURE.pan.width / 2,
			y: WC_UNIT.depth,
			w: FURNITURE.pan.width,
			h: FURNITURE.pan.projection,
		}
	: { x: 0, y: 0, w: 0, h: 0 };

/** Plan rect of the vanity's basin, for the mirror and tap positions. */
export const VANITY_RECT = VANITY_UNIT
	? unitRect(VANITY_UNIT)
	: { x: 100, y: 640, w: 307, h: 600 };
