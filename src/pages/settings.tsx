// Settings, laid out like claude.ai's. Desktop: a section list on the left and the chosen section
// on the right. Phone: /settings is the list on its own, and each section opens as a page with a
// back arrow. Sections come in groups, divided by a hairline.
import { useQuery } from "@tanstack/react-query";
import { Link, Navigate, Outlet, useRouterState } from "@tanstack/react-router";
import {
	CheckIcon,
	ChevronLeftIcon,
	CopyIcon,
	MonitorIcon,
	MoonIcon,
	PaletteIcon,
	PlugIcon,
	SunIcon,
	UserIcon,
} from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import { Radio, RadioGroup } from "@ui-sdk/react/radio";

import { ProfileName } from "@/components/profile-name";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Passkeys } from "@/components/passkeys";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import { meQuery } from "@/lib/api";
import { initials } from "@/lib/initials";
import { useSignOut } from "@/lib/sign-out";
import { setPreference, useThemePreference } from "@/theme/theme";
import type { ThemePreference } from "@/theme/theme";

const groups = [
	[{ label: "Account", to: "/settings/account", icon: UserIcon }],
	[{ label: "Appearance", to: "/settings/appearance", icon: PaletteIcon }],
	[{ label: "Connect", to: "/settings/connect", icon: PlugIcon }],
] as const;

// The section list: icon rows on a phone, a quieter list beside the page on desktop.
function SectionList({ phone }: { phone: boolean }) {
	return (
		<nav aria-label="Settings sections">
			{groups.map((group, index) => (
				<ul
					key={group[0].to}
					className={`flex flex-col gap-0.5 py-2 ${index > 0 ? "border-t border-border" : ""}`}
				>
					{group.map((section) => (
						<li key={section.to}>
							<Link
								to={section.to}
								activeProps={phone ? undefined : { "aria-current": "page", "data-active": "" }}
								className={`flex items-center gap-3 rounded-lg px-3 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-active:bg-accent ${
									phone ? "h-12 text-base" : "h-9 text-sm font-medium text-muted-foreground"
								} data-active:text-foreground`}
							>
								<section.icon aria-hidden="true" className="size-4.5 text-muted-foreground" />
								{section.label}
							</Link>
						</li>
					))}
				</ul>
			))}
		</nav>
	);
}

const titles: Record<string, string | undefined> = {
	"/settings/account": "Account",
	"/settings/appearance": "Appearance",
	"/settings/connect": "Connect",
};

export function SettingsLayout() {
	const isMobile = useIsMobile();
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const title = titles[pathname];

	if (isMobile) {
		return (
			<div className="mx-auto w-full max-w-xl px-4 pb-16">
				{title ? (
					<div className="relative flex h-14 items-center justify-center">
						<Link
							to="/settings"
							aria-label="Back to Settings"
							className="absolute left-0 flex size-10 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
						>
							<ChevronLeftIcon aria-hidden="true" />
						</Link>
						<h1 className="font-heading text-xl font-normal">{title}</h1>
					</div>
				) : (
					<h1 className="pt-4 pb-2 text-center font-heading text-xl font-normal">Settings</h1>
				)}
				<Outlet />
			</div>
		);
	}

	return (
		<div className="mx-auto w-full max-w-4xl px-8 pt-10 pb-16">
			<h1 className="font-heading text-title font-normal tracking-tight">Settings</h1>
			<div className="mt-8 flex gap-10">
				<div className="w-48 shrink-0">
					<SectionList phone={false} />
				</div>
				<div className="min-w-0 flex-1">
					<Outlet />
				</div>
			</div>
		</div>
	);
}

// /settings itself: the list on a phone, and on desktop the first section.
export function SettingsIndex() {
	return useIsMobile() ? <SectionList phone /> : <Navigate to="/settings/account" replace />;
}

// A titled group of rows, divided by hairlines.
function Section({ title, children }: { title: string; children: ReactNode }) {
	const headingId = useId();
	return (
		<section aria-labelledby={headingId} className="mb-8 last:mb-0">
			<h2 id={headingId} className="pb-2 text-base font-medium">
				{title}
			</h2>
			<div className="divide-y divide-border">{children}</div>
		</section>
	);
}

// The label sits above its control on a phone and beside it on desktop.
function Row({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex min-h-14 flex-col justify-center gap-2 py-3 md:flex-row md:items-center md:justify-between md:gap-6">
			<p className="text-base md:text-sm md:font-medium">{label}</p>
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

export function AppearanceSettings() {
	const preference = useThemePreference();
	return (
		<div className="divide-y divide-border">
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
							className="flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-checked:border-primary data-checked:bg-accent md:h-9"
						>
							<mode.icon className="size-4 text-muted-foreground" aria-hidden="true" />
							{mode.label}
						</Radio>
					))}
				</RadioGroup>
			</Row>
		</div>
	);
}

export function AccountSettings() {
	const me = useQuery(meQuery);
	const signOut = useSignOut();
	return (
		<>
			<Section title="Profile">
				<Row label="Avatar">
					<Avatar size="lg">
						<AvatarFallback>
							{me.data ? initials(me.data.name || me.data.email) : null}
						</AvatarFallback>
					</Avatar>
				</Row>
				{me.data && <ProfileName name={me.data.name} />}
				<Row label="Email">
					{me.data ? (
						<p className="text-base text-muted-foreground md:text-sm">{me.data.email}</p>
					) : me.isError ? (
						<p className="text-base text-muted-foreground md:text-sm">Not signed in</p>
					) : (
						<Skeleton className="h-4 w-40" />
					)}
				</Row>
			</Section>
			<Section title="Passkeys">
				<Passkeys />
			</Section>
			<Section title="Where you’re logged in">
				<div className="py-3">
					<Button variant="secondary" onClick={() => void signOut()}>
						Log out
					</Button>
				</div>
			</Section>
		</>
	);
}

// Frame's MCP server (worker/mcp.ts), for AI clients such as Claude. The address is this page's
// own origin, so it is right on localhost and in production alike.
const mcpTools = [
	{ name: "list_issues", about: "Lists your issues, filtered and sorted as you ask." },
	{ name: "create_issue", about: "Files a new open issue." },
] as const;

function CopyUrl({ url }: { url: string }) {
	const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
	useEffect(() => {
		if (state === "idle") {
			return;
		}
		const timeout = setTimeout(() => setState("idle"), 2000);
		return () => clearTimeout(timeout);
	}, [state]);
	const copy = () => {
		// navigator.clipboard is missing on plain-http origins, so check before calling it.
		if (!navigator.clipboard) {
			setState("failed");
			return;
		}
		navigator.clipboard.writeText(url).then(
			() => setState("copied"),
			() => setState("failed"),
		);
	};
	return (
		<div className="flex min-w-0 items-center gap-2">
			<code className="min-w-0 flex-1 rounded-lg border border-border px-3 py-2 text-sm break-all md:flex-none">
				{url}
			</code>
			<Button variant="secondary" onClick={copy}>
				{state === "copied" ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
				{state === "copied" ? "Copied" : "Copy"}
			</Button>
			<span role="status" className="sr-only">
				{state === "copied"
					? "Copied to clipboard"
					: state === "failed"
						? "Couldn’t copy. Select the address and copy it."
						: ""}
			</span>
		</div>
	);
}

export function ConnectSettings() {
	const url = `${window.location.origin}/mcp`;
	return (
		<>
			<Section title="MCP server">
				<Row label="Server URL">
					<CopyUrl url={url} />
				</Row>
				<div className="py-3 text-base text-muted-foreground md:text-sm">
					<p>
						To add Frame to Claude, open Settings, then Connectors, and add a custom connector with
						this URL.
					</p>
					<p className="mt-2">
						Cloudflare Access signs you in the first time, separately from your passkey, and only
						people it lets through can connect.
					</p>
				</div>
			</Section>
			<Section title="Tools">
				{mcpTools.map((tool) => (
					<Row key={tool.name} label={tool.name}>
						<p className="text-base text-muted-foreground md:text-sm">{tool.about}</p>
					</Row>
				))}
			</Section>
		</>
	);
}
