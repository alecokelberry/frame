// Frame's routes, defined in code (two pages don't need file-based generation): the shell
// is the root layout and each page renders in its Outlet.
import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";

import { App } from "@/App";
import { HomePage } from "@/pages/home";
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

const routeTree = rootRoute.addChildren([homeRoute, projectsRoute]);

export function createAppRouter(history?: RouterHistory) {
	return createRouter({ routeTree, history, defaultPreload: "intent" });
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof createAppRouter>;
	}
}
