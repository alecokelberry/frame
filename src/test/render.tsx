import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";

import { createAppRouter } from "@/router";

function testQueryClient() {
	return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

export function renderWithQuery(ui: ReactNode) {
	return render(<QueryClientProvider client={testQueryClient()}>{ui}</QueryClientProvider>);
}

// The whole app (shell, router and pages) starting at `path`.
export function renderApp(path = "/") {
	const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
	return render(
		<QueryClientProvider client={testQueryClient()}>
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
