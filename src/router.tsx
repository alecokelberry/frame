// Frame's routes, defined in code (two pages don't need file-based generation): the shell
// is the root layout and each page renders in its Outlet. Projects has no nav link; it is
// reached by URL, like /design.
import {
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	redirect,
} from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";

import { App } from "@/App";
import { AuthGate } from "@/components/auth-gate";
import { z } from "zod";

import { IssuePage } from "@/pages/issue";
import { IssuesPage } from "@/pages/issues";
import { ProjectsPage } from "@/pages/projects";
import {
	AccountSettings,
	AppearanceSettings,
	ConnectSettings,
	SettingsIndex,
	SettingsLayout,
} from "@/pages/settings";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		title?: string;
	}
}

// Nothing but the sign-in screen renders until /api/me says who is signed in.
const rootRoute = createRootRoute({
	component: () => (
		<AuthGate>
			<App />
		</AuthGate>
	),
});

// Frame opens on Issues.
const homeRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/",
	beforeLoad: () => {
		// TanStack Router redirects by throwing a `redirect` (it is not an Error).
		// oxlint-disable-next-line typescript/only-throw-error
		throw redirect({ to: "/issues", replace: true });
	},
});

const projectsRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/projects",
	component: ProjectsPage,
	staticData: { title: "Projects" },
});

// The list's search, status filter and sort live in the URL, so Back and shared links keep them.
// A bad value in the URL falls back to "not set" instead of an error page.
const issuesSearch = z.object({
	q: z.string().optional().catch(undefined),
	status: z.enum(["open", "in_progress", "done"]).optional().catch(undefined),
	sort: z.enum(["updated", "created", "priority"]).optional().catch(undefined),
});

const issuesRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/issues",
	component: Outlet,
	validateSearch: issuesSearch,
	staticData: { title: "Issues" },
});

const issuesIndexRoute = createRoute({
	getParentRoute: () => issuesRoute,
	path: "/",
	component: IssuesPage,
});

const issueRoute = createRoute({
	getParentRoute: () => issuesRoute,
	path: "$issueId",
	component: IssuePage,
});

const settingsRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/settings",
	component: SettingsLayout,
	staticData: { title: "Settings" },
});

// /settings is the list of sections on a phone and opens the first one on desktop.
const settingsIndexRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/",
	component: SettingsIndex,
});

const settingsAppearanceRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "appearance",
	component: AppearanceSettings,
});

const settingsAccountRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "account",
	component: AccountSettings,
});

const settingsConnectRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "connect",
	component: ConnectSettings,
});

const routeTree = rootRoute.addChildren([
	homeRoute,
	issuesRoute.addChildren([issuesIndexRoute, issueRoute]),
	projectsRoute,
	settingsRoute.addChildren([
		settingsIndexRoute,
		settingsAppearanceRoute,
		settingsAccountRoute,
		settingsConnectRoute,
	]),
]);

export function createAppRouter(history?: RouterHistory) {
	return createRouter({ routeTree, history, defaultPreload: "intent", scrollRestoration: true });
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof createAppRouter>;
	}
}
