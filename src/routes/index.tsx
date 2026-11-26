import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
	BATH,
	DOOR,
	NOTCH,
	ROOM,
	SHOWER,
	STACK,
	VANITY,
	VIEWS,
	type WallMode,
	WC,
	WINDOWS,
} from "../scene/config";
import type { FurnitureSet } from "../scene/Fixtures";
import { LEFT_RUN_FILLER, RUNS } from "../scene/furniture";
import { Viewer } from "../scene/Viewer";

export const Route = createFileRoute("/")({ component: BathroomPage });

/** R3F cannot render during SSR, so gate the canvas behind client mount. */
function useMounted() {
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);
	return mounted;
}

type Row = { label: string; value: string; note?: string };

const SHELL_ROWS: Row[] = [
	{ label: "Structural width", value: `${ROOM.width} mm` },
	{
		label: "Left service void",
		value: `${ROOM.serviceVoid} mm`,
	},
	{
		label: "Finished width",
		value: `${ROOM.finishedWidth} mm`,
		note: `-${ROOM.serviceVoid}`,
	},
	{ label: "Room depth", value: `${ROOM.depth} mm` },
	{ label: "Ceiling", value: `${ROOM.ceiling} mm` },
	{
		label: "Notch (bottom-right)",
		value: `${NOTCH.width} × ${NOTCH.depth} mm`,
	},
	{ label: "Soil stack boxing", value: `${STACK.width} × ${STACK.depth} mm` },
];

const WINDOW_ROWS: Row[] = WINDOWS.map((w) => ({
	label: `Window ${w.id}`,
	value: `${w.width} × ${w.height} mm`,
	note: `x ${w.x}, sill ${w.sill}`,
}));

const DOOR_ROWS: Row[] = [
	{
		label: "Leaf",
		value: `${DOOR.leaf.width} × ${DOOR.leaf.height} × ${DOOR.leaf.thickness}`,
	},
	{
		label: "Opening",
		value: `${DOOR.openingWidth} × ${DOOR.openingHeight} mm`,
	},
	{ label: "Opening starts at", value: `x ${DOOR.x} mm` },
	{ label: "Hinged on", value: `${DOOR.hinge} jamb` },
	{ label: "Swings", value: "inward, 90°" },
];

const PRODUCT_ROWS: Row[] = [
	{ label: "Bath", value: `${BATH.length} × ${BATH.width}`, note: "LSE1670FE" },
	{
		label: "Shower tray",
		value: `${SHOWER.length} × ${SHOWER.width} × ${SHOWER.trayHeight}`,
		note: "Elle RH quadrant",
	},
	{
		label: "Enclosure",
		value: `${SHOWER.screenHeight} high`,
		note: `Fabio, ${SHOWER.glassThickness}mm glass`,
	},
];

const FIXTURE_ROWS: Row[] = [
	{
		label: "Bath",
		value: `${BATH.length} × ${BATH.width} mm`,
		note: `rim ${BATH.rim}`,
	},
	{
		label: "Shower",
		value: `${SHOWER.width} × ${SHOWER.length} mm`,
		note: "quadrant",
	},
	{ label: "Vanity", value: `${VANITY.width} × ${VANITY.depth} mm` },
	{ label: "WC", value: `${WC.width} × ${WC.depth} mm` },
];

const FURNITURE_ROWS: Row[] = [
	...RUNS.map((u) => ({
		label: u.product.label.replace("Winsford ", ""),
		value: `${u.length} × ${u.depth}`,
		note: u.product.sku,
	})),
	{
		label: "Left run filler",
		value: `${LEFT_RUN_FILLER} mm`,
		note: LEFT_RUN_FILLER < 0 ? "over" : undefined,
	},
];

const WALL_MODES: Array<{ id: WallMode; label: string; title: string }> = [
	{
		id: "full",
		label: "Full height",
		title: "Every wall, all the way up",
	},
	{
		id: "xray",
		label: "See-through",
		title:
			"Full height, but any wall you are looking at from outside is culled, so you can see in",
	},
	{
		id: "hidden",
		label: "Hidden",
		title: "No walls at all",
	},
];

function BathroomPage() {
	const mounted = useMounted();
	const [viewId, setViewId] = useState(VIEWS[0].id);
	const preset = VIEWS.find((v) => v.id === viewId) ?? VIEWS[0];

	// Each preset suggests a wall mode, but you can override it.
	const [wallMode, setWallMode] = useState<WallMode>(
		VIEWS[0].wallMode ?? "full",
	);

	const [doorOpen, setDoorOpen] = useState(false);
	const [furnitureSet, setFurnitureSet] = useState<FurnitureSet>("fitted");

	useEffect(() => {
		setWallMode(preset.wallMode ?? "full");
	}, [preset]);

	return (
		<div className="flex h-dvh flex-col bg-slate-100 text-slate-900">
			<header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-300 bg-white px-5 py-3">
				<h1 className="text-sm font-semibold tracking-tight">
					Bathroom — Pass 1, dimensional blockout
				</h1>

				<div className="flex flex-wrap items-center gap-1">
					{VIEWS.map((v) => (
						<button
							key={v.id}
							type="button"
							onClick={() => setViewId(v.id)}
							className={`rounded px-2.5 py-1 text-xs font-medium transition ${
								v.id === viewId
									? "bg-slate-900 text-white"
									: "bg-slate-100 text-slate-700 hover:bg-slate-200"
							}`}
						>
							{v.label}
						</button>
					))}
				</div>

				<button
					type="button"
					data-door-toggle
					onClick={() => setDoorOpen((v) => !v)}
					className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
						doorOpen
							? "border-slate-900 bg-slate-900 text-white"
							: "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
					}`}
				>
					{doorOpen ? "Close door" : "Open door"}
				</button>

				<div className="flex items-center gap-1.5 text-xs text-slate-600">
					<span>Furniture</span>
					<div className="flex overflow-hidden rounded border border-slate-300">
						{(["fitted", "provisional"] as const).map((m) => (
							<button
								key={m}
								type="button"
								onClick={() => setFurnitureSet(m)}
								className={`px-2 py-0.5 text-[11px] font-medium capitalize transition ${
									furnitureSet === m
										? "bg-slate-700 text-white"
										: "bg-white text-slate-600 hover:bg-slate-100"
								}`}
							>
								{m}
							</button>
						))}
					</div>
				</div>

				<div className="flex items-center gap-1.5 text-xs text-slate-600">
					<span>Walls</span>
					<div className="flex overflow-hidden rounded border border-slate-300">
						{WALL_MODES.map((m) => (
							<button
								key={m.id}
								type="button"
								onClick={() => setWallMode(m.id)}
								title={m.title}
								className={`px-2 py-0.5 text-[11px] font-medium transition ${
									wallMode === m.id
										? "bg-slate-700 text-white"
										: "bg-white text-slate-600 hover:bg-slate-100"
								}`}
							>
								{m.label}
							</button>
						))}
					</div>
				</div>
			</header>

			<div className="flex min-h-0 flex-1">
				<div className="relative min-h-0 flex-1">
					{mounted ? (
						<Viewer
							preset={preset}
							wallMode={wallMode}
							doorOpen={doorOpen}
							onToggleDoor={() => setDoorOpen((v) => !v)}
							furnitureSet={furnitureSet}
						/>
					) : (
						<div className="absolute inset-0 grid place-items-center text-sm text-slate-500">
							Building scene…
						</div>
					)}
				</div>

				<aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-slate-300 bg-white p-4 lg:block">
					<SpecBlock title="Room shell" rows={SHELL_ROWS} />
					<SpecBlock title="Windows (far wall)" rows={WINDOW_ROWS} />
					<SpecBlock title="Door" rows={DOOR_ROWS} />
					<SpecBlock title="Specified products" rows={PRODUCT_ROWS} />
					<SpecBlock title="Fitted furniture" rows={FURNITURE_ROWS} />
					<SpecBlock title="Fixtures (provisional)" rows={FIXTURE_ROWS} />

					<section className="mt-6">
						<h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
							Outstanding
						</h2>
						<ol className="mt-2 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-600">
							<li>
								The 100mm service void costs 100mm of finished width and leaves
								only ~116mm on the door-to-basin walk. Fixing that needs the
								basin to move, not a bigger chamfer.
							</li>
							<li>
								Fitted furniture not modelled yet — WC and vanity are still the
								standalone units, in their old positions.
							</li>
							<li>
								Bath reads 1700mm long along the right wall (you wrote “700w
								1700h”).
							</li>
							<li>
								External wall thickness assumed 300mm, to give the 190mm reveal
								you measured.
							</li>
							<li>
								Door hinged right, so the open leaf parks 101mm off the radiator
								wall. Hinging left frees it.
							</li>
						</ol>
					</section>
				</aside>
			</div>
		</div>
	);
}

function SpecBlock({ title, rows }: { title: string; rows: Row[] }) {
	return (
		<section className="mb-5">
			<h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
				{title}
			</h2>
			<dl className="mt-2 space-y-1">
				{rows.map((r) => (
					<div
						key={r.label}
						className="flex items-baseline justify-between gap-3 text-xs"
					>
						<dt className="text-slate-600">{r.label}</dt>
						<dd className="text-right font-mono text-[11px] text-slate-900">
							{r.value}
							{r.note && <span className="ml-1 text-amber-600">{r.note}</span>}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
