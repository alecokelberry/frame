// Frame's routes, defined in code (two pages don't need file-based generation): the shell
// is the root layout and each page renders in its Outlet.
import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";

import { App } from "@/App";
import { HomePage } from "@/pages/home";
import { IssuePage } from "@/pages/issue";
import { IssuesPage } from "@/pages/issues";
import { ProjectsPage } from "@/pages/projects";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		title?: string;
	}
}

const rootRoute = createRootRoute({ component: App });

const homeRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/",
	component: HomePage,
	staticData: { title: "Home" },
});

const projectsRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/projects",
	component: ProjectsPage,
	staticData: { title: "Projects" },
});

const issuesRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/issues",
	component: IssuesPage,
	staticData: { title: "Issues" },
});

const issueRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/issues/$issueId",
	component: IssuePage,
	staticData: { title: "Issues" },
});

const routeTree = rootRoute.addChildren([homeRoute, issuesRoute, issueRoute, projectsRoute]);

export function createAppRouter(history?: RouterHistory) {
	return createRouter({ routeTree, history, defaultPreload: "intent" });
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof createAppRouter>;
	}
}
