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
	WC,
	WINDOWS,
} from "../scene/config";
import { Viewer } from "../scene/Viewer";

export const Route = createFileRoute("/")({ component: BathroomPage });

type WallMode = "full" | "cutaway" | "hidden";

/** R3F cannot render during SSR, so gate the canvas behind client mount. */
function useMounted() {
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);
	return mounted;
}

type Row = { label: string; value: string; note?: string };

const SHELL_ROWS: Row[] = [
	{ label: "Room width", value: `${ROOM.width} mm` },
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
	{ label: "Opening", value: `${DOOR.width} × ${DOOR.height} mm` },
	{ label: "Hinged on", value: `${DOOR.hinge} jamb`, note: "forced" },
	{ label: "Swings", value: "inward, 90°" },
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
		note: `screen ${SHOWER.screenHeight}?`,
	},
	{ label: "Vanity", value: `${VANITY.width} × ${VANITY.depth} mm` },
	{ label: "WC", value: `${WC.width} × ${WC.depth} mm` },
];

const WALL_MODES: Array<{ id: WallMode; label: string }> = [
	{ id: "full", label: "Full height" },
	{ id: "cutaway", label: "Cut-away" },
	{ id: "hidden", label: "Hidden" },
];

function BathroomPage() {
	const mounted = useMounted();
	const [viewId, setViewId] = useState(VIEWS[0].id);
	const preset = VIEWS.find((v) => v.id === viewId) ?? VIEWS[0];

	// Each preset suggests a wall mode, but you can override it.
	const [wallMode, setWallMode] = useState<WallMode>(
		VIEWS[0].cutaway ? "cutaway" : "full",
	);

	const [doorOpen, setDoorOpen] = useState(false);

	useEffect(() => {
		setWallMode(preset.cutaway ? "cutaway" : "full");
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
					<span>Walls</span>
					<div className="flex overflow-hidden rounded border border-slate-300">
						{WALL_MODES.map((m) => (
							<button
								key={m.id}
								type="button"
								onClick={() => setWallMode(m.id)}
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
					<SpecBlock title="Fixtures (provisional)" rows={FIXTURE_ROWS} />

					<section className="mt-6">
						<h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
							Outstanding
						</h2>
						<ol className="mt-2 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-600">
							<li>
								Shower read as 900mm along the door wall × 1300mm up the left
								wall. Your planner shows a quadrant tray, so 1300 may be the
								screen height instead.
							</li>
							<li>
								Bath reads 1700mm long along the right wall (you wrote “700w
								1700h”).
							</li>
							<li>
								Fitted furniture not modelled yet — WC and vanity are still the
								standalone units, in their old positions.
							</li>
							<li>
								External wall thickness assumed 300mm, to give the 190mm reveal
								you measured.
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
