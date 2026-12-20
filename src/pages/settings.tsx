// Settings, laid out like claude.ai's: a list of sections on the left (a row of links on a phone)
// and the chosen section's rows on the right. Each row is a label with its control or value.
import { useQuery } from "@tanstack/react-query";
import { Link, Outlet } from "@tanstack/react-router";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";
import { Radio, RadioGroup } from "@ui-sdk/react/radio";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getMe } from "@/lib/api";
import { signOutUrl } from "@/lib/sign-out";
import { setPreference, useThemePreference } from "@/theme/theme";
import type { ThemePreference } from "@/theme/theme";

const sections = [
	{ label: "General", to: "/settings/general" },
	{ label: "Account", to: "/settings/account" },
] as const;

export function SettingsLayout() {
	return (
		<div className="mx-auto w-full max-w-4xl px-4 pt-6 pb-16 md:px-8 md:pt-10">
			<h1 className="font-heading text-3xl font-normal tracking-tight md:text-title">Settings</h1>
			<div className="mt-6 flex flex-col gap-6 md:mt-8 md:flex-row md:gap-10">
				<nav aria-label="Settings sections" className="md:w-48 md:shrink-0">
					<ul className="-mx-1 -my-1 flex gap-1 overflow-x-auto p-1 md:flex-col">
						{sections.map((section) => (
							<li key={section.to}>
								<Link
									to={section.to}
									activeProps={{ "aria-current": "page", "data-active": "" }}
									className="flex h-9 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-active:bg-accent data-active:text-foreground"
								>
									{section.label}
								</Link>
							</li>
						))}
					</ul>
				</nav>
				<div className="min-w-0 flex-1">
					<Outlet />
				</div>
			</div>
		</div>
	);
}

// A titled group of rows, divided by hairlines.
function Section({ title, children }: { title: string; children: ReactNode }) {
	const headingId = useId();
	return (
		<section aria-labelledby={headingId} className="mb-10 last:mb-0">
			<h2 id={headingId} className="border-b border-border pb-3 text-base font-medium">
				{title}
			</h2>
			<div className="divide-y divide-border">{children}</div>
		</section>
	);
}

function Row({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
			<p className="text-sm font-medium">{label}</p>
			{children}
		</div>
	);
}

const modes = [
	{ value: "light", label: "Light", icon: SunIcon },
	{ value: "system", label: "Auto", icon: MonitorIcon },
	{ value: "dark", label: "Dark", icon: MoonIcon },
] as const satisfies ReadonlyArray<{ value: ThemePreference; label: string; icon: unknown }>;

function isPreference(value: unknown): value is ThemePreference {
	return modes.some((mode) => mode.value === value);
}

export function GeneralSettings() {
	const preference = useThemePreference();
	return (
		<Section title="Appearance">
			<Row label="Color mode">
				<RadioGroup
					aria-label="Color mode"
					value={preference}
					onValueChange={(value) => {
						if (isPreference(value)) {
							setPreference(value);
						}
					}}
					className="flex gap-2"
				>
					{modes.map((mode) => (
						<Radio
							key={mode.value}
							value={mode.value}
							className="flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-checked:border-primary data-checked:bg-accent"
						>
							<mode.icon className="size-4 text-muted-foreground" aria-hidden="true" />
							{mode.label}
						</Radio>
					))}
				</RadioGroup>
			</Row>
		</Section>
	);
}

export function AccountSettings() {
	const me = useQuery({ queryKey: ["me"], queryFn: getMe, staleTime: Infinity });
	return (
		<Section title="Account">
			<Row label="Email">
				{me.data ? (
					<p className="text-sm text-muted-foreground">{me.data.email}</p>
				) : me.isError ? (
					<p className="text-sm text-muted-foreground">Not signed in</p>
				) : (
					<Skeleton className="h-4 w-40" />
				)}
			</Row>
			<Row label="Sign out of Frame">
				<Button variant="outline" render={<a href={signOutUrl} />}>
					Sign out
				</Button>
			</Row>
		</Section>
	);
}
