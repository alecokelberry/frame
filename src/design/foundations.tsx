// The token half of /design: color ramps, semantic tokens, the live contrast table, type,
// shape, elevation and motion. Values are read from the page's own CSS, so this can't drift.
import { useState, useSyncExternalStore } from "react";
import { CheckIcon, XIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { contrast, pairs, toHex } from "./contrast";
import { breakpoints, layers, tokenDocs } from "./token-docs";

const ramps = {
	Gold: ["50", "100", "200", "300", "400", "500", "600", "700", "750", "800", "900", "950"],
	Stone: [
		"0",
		"25",
		"50",
		"100",
		"150",
		"200",
		"300",
		"400",
		"450",
		"500",
		"550",
		"600",
		"700",
		"750",
		"800",
		"850",
		"900",
		"925",
		"950",
		"975",
	],
} as const;

const statusHues = ["red", "green", "amber", "blue"] as const;

function subscribeTheme(callback: () => void) {
	const observer = new MutationObserver(callback);
	observer.observe(document.documentElement, {
		attributeFilter: ["data-theme"],
	});
	return () => observer.disconnect();
}

export function useTheme() {
	return useSyncExternalStore(
		subscribeTheme,
		() => document.documentElement.dataset.theme ?? "light",
		() => "light",
	);
}

function token(name: string) {
	return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

function safeHex(value: string) {
	try {
		return toHex(value);
	} catch {
		return value;
	}
}

export function Section({
	id,
	eyebrow,
	title,
	children,
	description,
}: {
	id: string;
	eyebrow: string;
	title: string;
	description?: string;
	children: React.ReactNode;
}) {
	return (
		<section aria-labelledby={`${id}-title`} id={id} className="scroll-mt-20 py-12 md:py-16">
			<p className="text-eyebrow text-link font-semibold uppercase">{eyebrow}</p>
			<h2 id={`${id}-title`} className="text-title mt-2 font-heading font-normal">
				{title}
			</h2>
			{description && (
				<p className="mt-2 max-w-2xl text-pretty text-muted-foreground">{description}</p>
			)}
			<div className="mt-8">{children}</div>
		</section>
	);
}

function Ramp({ name, steps }: { name: string; steps: ReadonlyArray<string> }) {
	const prefix = name.toLowerCase();
	return (
		<div>
			<h3 className="mb-2 text-sm font-medium">{name}</h3>
			<ul className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-12">
				{steps.map((step) => {
					const value = token(`${prefix}-${step}`);
					return (
						<li key={step} className="min-w-0">
							<div
								className="h-12 rounded-md ring-1 ring-foreground/10 ring-inset"
								style={{ background: `var(--${prefix}-${step})` }}
							/>
							<p className="mt-1 text-xs font-medium">{step}</p>
							<p className="font-mono text-[0.6875rem] text-muted-foreground">{safeHex(value)}</p>
						</li>
					);
				})}
			</ul>
		</div>
	);
}

export function Colors() {
	useTheme();
	return (
		<div className="grid gap-10">
			<Ramp name="Gold" steps={ramps.Gold} />
			<Ramp name="Stone" steps={ramps.Stone} />
			<div>
				<h3 className="mb-2 text-sm font-medium">Status hues</h3>
				<ul className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
					{statusHues.flatMap((hue) =>
						["600", "400"].map((step) => (
							<li key={`${hue}-${step}`}>
								<div
									className="h-12 rounded-md ring-1 ring-foreground/10 ring-inset"
									style={{ background: `var(--${hue}-${step})` }}
								/>
								<p className="mt-1 text-xs font-medium">
									{hue} {step}
								</p>
							</li>
						)),
					)}
				</ul>
			</div>
		</div>
	);
}

export function ContrastTable() {
	const theme = useTheme();
	const rows = pairs.map((pair) => {
		const ratio = contrast(token(pair.fg), token(pair.bg));
		return { ...pair, ratio, pass: ratio >= pair.min };
	});
	const failing = rows.filter((row) => !row.pass).length;

	return (
		<div>
			<p className="mb-4 text-sm text-muted-foreground" role="status">
				{failing === 0
					? `All ${rows.length} pairs pass WCAG AA in the ${theme} theme.`
					: `${failing} of ${rows.length} pairs fail in the ${theme} theme.`}
			</p>
			<div
				className="overflow-x-auto rounded-xl ring-1 ring-border"
				tabIndex={0}
				role="region"
				aria-label="Contrast pairs"
			>
				<table className="w-full min-w-[34rem] text-left text-sm">
					<thead className="bg-muted text-xs text-muted-foreground">
						<tr>
							<th scope="col" className="px-3 py-2 font-medium">
								Sample
							</th>
							<th scope="col" className="px-3 py-2 font-medium">
								Pair
							</th>
							<th scope="col" className="px-3 py-2 font-medium">
								Use
							</th>
							<th scope="col" className="px-3 py-2 text-right font-medium">
								Ratio
							</th>
							<th scope="col" className="px-3 py-2 text-right font-medium">
								Needs
							</th>
						</tr>
					</thead>
					<tbody className="bg-card divide-y divide-border">
						{rows.map((row) => (
							<tr key={`${row.fg}-${row.bg}`}>
								<td className="px-3 py-1.5">
									<span
										className="inline-flex h-7 w-12 items-center justify-center rounded-md text-xs font-semibold ring-1 ring-foreground/10 ring-inset"
										style={{
											background: `var(--${row.bg})`,
											color: `var(--${row.fg})`,
										}}
										aria-hidden="true"
									>
										{row.min === 3 ? "■" : "Aa"}
									</span>
								</td>
								<td className="px-3 py-1.5 font-mono text-xs">
									{row.fg} <span className="text-muted-foreground">on</span> {row.bg}
								</td>
								<td className="px-3 py-1.5 text-muted-foreground">{row.use}</td>
								<td className="px-3 py-1.5 text-right font-mono text-xs tabular-nums">
									{row.ratio.toFixed(2)}
								</td>
								<td className="px-3 py-1.5 text-right">
									<Badge variant={row.pass ? "success" : "destructive"}>
										{row.pass ? (
											<CheckIcon data-icon="inline-start" />
										) : (
											<XIcon data-icon="inline-start" />
										)}
										{row.min}:1
									</Badge>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
}

const typeScale = [
	{
		name: "Display",
		className: "font-heading text-4xl md:text-display",
		spec: "Serif · 44/48 · −2.2%",
	},
	{
		name: "Title",
		className: "font-heading text-title",
		spec: "Serif · 24/29 · −1.2%",
	},
	{
		name: "Heading",
		className: "font-heading text-lg font-medium",
		spec: "Serif · 18/28 · 500",
	},
	{ name: "Body", className: "text-base", spec: "Geist · 16/24" },
	{ name: "UI", className: "text-sm", spec: "Geist · 14/20" },
	{
		name: "Caption",
		className: "text-xs text-muted-foreground",
		spec: "Geist · 12/16",
	},
	{
		name: "Eyebrow",
		className: "text-eyebrow font-semibold text-link uppercase",
		spec: "Geist · 11 · +14% · 600",
	},
];

export function Typography() {
	return (
		<ul className="divide-y divide-border">
			{typeScale.map((row) => (
				<li key={row.name} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:items-baseline">
					<div>
						<p className="text-sm font-medium">{row.name}</p>
						<p className="text-xs text-muted-foreground">{row.spec}</p>
					</div>
					<p className={`min-w-0 text-balance ${row.className}`}>Gold on warm neutrals</p>
				</li>
			))}
		</ul>
	);
}

const radii = ["sm", "md", "lg", "xl", "2xl", "4xl"] as const;
const radiusClass: Record<(typeof radii)[number], string> = {
	sm: "rounded-sm",
	md: "rounded-md",
	lg: "rounded-lg",
	xl: "rounded-xl",
	"2xl": "rounded-2xl",
	"4xl": "rounded-4xl",
};
const elevations = [
	{ name: "Flat", className: "ring-1 ring-border", use: "Inline content" },
	{
		name: "Raised",
		className: "shadow-xs ring-1 ring-border",
		use: "Cards, fields",
	},
	{
		name: "Overlay",
		className: "shadow-md ring-1 ring-border",
		use: "Tooltips, toasts",
	},
	{
		name: "Floating",
		className: "shadow-lg ring-1 ring-border",
		use: "Menus, dialogs",
	},
];

export function Shape() {
	return (
		<div className="grid gap-10 lg:grid-cols-2">
			<div>
				<h3 className="mb-3 text-sm font-medium">Radius</h3>
				<ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
					{radii.map((radius) => (
						<li key={radius} className="text-center">
							<div
								className={`mx-auto size-14 border-2 border-primary-active bg-muted ${radiusClass[radius]}`}
							/>
							<p className="mt-1.5 font-mono text-xs">{radius}</p>
						</li>
					))}
				</ul>
				<h3 className="mt-8 mb-3 text-sm font-medium">Spacing</h3>
				<p className="mb-3 text-sm text-muted-foreground">
					A 4px grid. Controls are 36px tall with a mouse and at least 40px on touch screens.
				</p>
				<ul className="flex flex-wrap items-end gap-3">
					{[1, 2, 3, 4, 6, 8, 12, 16].map((step) => (
						<li key={step} className="text-center">
							<div className="bg-primary" style={{ width: step * 4, height: step * 4 }} />
							<p className="mt-1 font-mono text-[0.6875rem] text-muted-foreground">{step * 4}</p>
						</li>
					))}
				</ul>
			</div>
			<div>
				<h3 className="mb-3 text-sm font-medium">Elevation</h3>
				<ul className="grid grid-cols-2 gap-4">
					{elevations.map((level) => (
						<li key={level.name} className={`bg-card rounded-xl p-4 ${level.className}`}>
							<p className="text-sm font-medium">{level.name}</p>
							<p className="text-xs text-muted-foreground">{level.use}</p>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
}

const motion = [
	{
		name: "Fast",
		token: "--duration-fast",
		ms: 120,
		use: "Hover, press, color",
	},
	{
		name: "Base",
		token: "--duration-base",
		ms: 180,
		use: "Switches, overlays",
	},
	{ name: "Slow", token: "--duration-slow", ms: 280, use: "Panels, sheets" },
];

export function Motion() {
	const [moved, setMoved] = useState(false);
	return (
		<div>
			<p className="mb-4 max-w-2xl text-sm text-muted-foreground">
				Ease out (cubic-bezier 0.22, 1, 0.36, 1) for things entering; ease in-out for things moving.
				With Reduce Motion on, every transition is instant.
			</p>
			<ul className="grid gap-3">
				{motion.map((row) => (
					<li key={row.name} className="grid grid-cols-[6rem_1fr] items-center gap-4">
						<div>
							<p className="text-sm font-medium">
								{row.name} · {row.ms}ms
							</p>
							<p className="text-xs text-muted-foreground">{row.use}</p>
						</div>
						<div className="relative h-8 rounded-full bg-muted">
							<span
								className="absolute top-1 left-1 size-6 rounded-full bg-primary shadow-sm transition-[left] ease-out"
								style={{
									transitionDuration: `var(${row.token})`,
									left: moved ? "calc(100% - 1.75rem)" : "0.25rem",
								}}
							/>
						</div>
					</li>
				))}
			</ul>
			<Button variant="outline" size="sm" className="mt-4" onClick={() => setMoved((m) => !m)}>
				Play motion
			</Button>
		</div>
	);
}

// Every semantic token with what it is for and what it resolves to in the current theme.
export function TokenReference() {
	useTheme();
	const groups = new Map<string, Array<{ name: string; use: string }>>();
	for (const [name, doc] of Object.entries(tokenDocs)) {
		groups.set(doc.group, [...(groups.get(doc.group) ?? []), { name, use: doc.use }]);
	}
	return (
		<div className="grid gap-10">
			{[...groups].map(([group, tokens]) => (
				<div key={group} className="min-w-0">
					<h3 className="mb-2 text-sm font-medium">{group}</h3>
					<div
						className="overflow-x-auto rounded-xl ring-1 ring-border"
						tabIndex={0}
						role="region"
						aria-label={`${group} tokens`}
					>
						<table className="w-full min-w-[34rem] text-left text-sm">
							<thead className="bg-muted text-xs text-muted-foreground">
								<tr>
									<th scope="col" className="w-12 px-3 py-2 font-medium">
										<span className="sr-only">Swatch</span>
									</th>
									<th scope="col" className="px-3 py-2 font-medium">
										Token
									</th>
									<th scope="col" className="px-3 py-2 font-medium">
										Value
									</th>
									<th scope="col" className="px-3 py-2 font-medium">
										Use
									</th>
								</tr>
							</thead>
							<tbody>
								{tokens.map(({ name, use }) => (
									<tr key={name} className="border-t border-border">
										<td className="px-3 py-2">
											<span
												className="block size-6 rounded-md ring-1 ring-foreground/10 ring-inset"
												style={{ background: `var(--${name})` }}
											/>
										</td>
										<td className="px-3 py-2 font-mono text-xs">--{name}</td>
										<td className="px-3 py-2 font-mono text-xs text-muted-foreground">
											{safeHex(token(name))}
										</td>
										<td className="px-3 py-2 text-muted-foreground">{use}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
			))}
		</div>
	);
}

// z-index layers and responsive breakpoints, from token-docs.ts.
export function LayersAndBreakpoints() {
	return (
		<div className="grid gap-8 md:grid-cols-2">
			<div>
				<h3 className="mb-2 text-sm font-medium">Layers</h3>
				<dl className="grid gap-3 text-sm">
					{layers.map((layer) => (
						<div key={layer.name}>
							<dt className="font-mono text-xs">{layer.name}</dt>
							<dd className="text-muted-foreground">{layer.use}</dd>
						</div>
					))}
				</dl>
			</div>
			<div>
				<h3 className="mb-2 text-sm font-medium">Breakpoints</h3>
				<dl className="grid gap-3 text-sm">
					{breakpoints.map((point) => (
						<div key={point.name}>
							<dt className="font-mono text-xs">
								{point.name} · {point.width}
							</dt>
							<dd className="text-muted-foreground">{point.use}</dd>
						</div>
					))}
				</dl>
			</div>
		</div>
	);
}
