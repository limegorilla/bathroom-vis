/**
 * Real product data, as measured off the retailer's spec table rather than
 * guessed. Every figure here is copied from the "Product details" panel on the
 * product page — do not round it.
 *
 * Wickes Winsford fitted furniture, reed green, matt.
 */

export type UnitKind = "vanity" | "wc" | "base";

export type Product = {
	/** Retailer product code */
	sku: string;
	kind: UnitKind;
	label: string;
	/** Along the wall */
	width: number;
	/** Out from the wall */
	depth: number;
	/** Overall height including legs */
	height: number;
	/** Carcass height, legs removed */
	carcassHeight: number;
};

const COMMON = { height: 820, carcassHeight: 811 } as const;

export const WINSFORD = {
	vanity600: {
		sku: "314732",
		kind: "vanity",
		label: "Winsford vanity unit 600",
		width: 600,
		depth: 307,
		...COMMON,
	},
	/**
	 * Standard-depth toilet unit. Chosen over the 207mm slimline version
	 * (SKU 314733) so the whole far run sits on one line.
	 */
	wc500: {
		sku: "314734",
		kind: "wc",
		label: "Winsford toilet unit 500 (standard)",
		width: 500,
		depth: 307,
		...COMMON,
	},
	wc500slim: {
		sku: "314733",
		kind: "wc",
		label: "Winsford toilet unit 500 (slimline)",
		width: 500,
		depth: 207,
		...COMMON,
	},
	base250: {
		sku: "314721",
		kind: "base",
		label: "Winsford base unit 250 (standard)",
		width: 250,
		depth: 307,
		...COMMON,
	},
	base600: {
		sku: "314727",
		kind: "base",
		label: "Winsford base unit 600 (standard)",
		width: 600,
		depth: 307,
		...COMMON,
	},
	base300slim: {
		sku: "314722",
		// Not used: the plan is all standard depth. Kept so it is easy to
		// reinstate if a slimline run is ever wanted.
		kind: "base",
		label: "Winsford base unit 300 (slimline)",
		width: 300,
		depth: 207,
		...COMMON,
	},
} as const satisfies Record<string, Product>;

export type ProductKey = keyof typeof WINSFORD;
