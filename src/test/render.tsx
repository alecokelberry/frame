import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";

import { createAppRouter } from "@/router";
import { sampleIssues } from "@/test/issues";

function testQueryClient() {
	return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

export function renderWithQuery(ui: ReactNode) {
	return render(<QueryClientProvider client={testQueryClient()}>{ui}</QueryClientProvider>);
}

const testUser = { id: "u-test", email: "dev@frame.test", name: "Test User" };

// The whole app (shell, router and pages) starting at `path`. Tests start signed in and with
// the sample issues loaded; pass { ask: true } to make the app ask /api/me, or
// { issues: false } to make it ask /api/issues, as it does in the browser.
export function renderApp(path = "/", { ask = false, issues = true } = {}) {
	const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
	const queryClient = testQueryClient();
	if (!ask) {
		queryClient.setQueryData(["me"], testUser);
	}
	if (issues) {
		queryClient.setQueryData(["issues"], sampleIssues());
	}
	return render(
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>,
	);
}

export function jsonResponse(body: unknown, status = 200) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json" },
	});
}

// The item at `index`, failing the test if there isn't one.
export function nth<T>(items: ReadonlyArray<T>, index: number): T {
	const item = items[index];
	if (item === undefined) {
		throw new Error(`Nothing at position ${index} of ${items.length}`);
	}
	return item;
}
