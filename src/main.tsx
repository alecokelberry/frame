import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { meQuery } from "./lib/api";
import { issuesQuery } from "./lib/issues";
import { createAppRouter } from "./router";
import { watchTheme } from "./theme/theme";

const root = document.getElementById("root");
if (!root) {
	throw new Error("index.html is missing #root");
}

watchTheme();
// The agent bridge is only for AI agents, so it loads after the page has. ui-sdk hands a late
// bridge the components that are already on screen.
addEventListener("load", () => void import("./agent").then(({ startAgent }) => startAgent()), {
	once: true,
});

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });
const router = createAppRouter();

// Ask for who is signed in and for their issues at the same moment, so the list doesn't wait
// for the sign-in check. If nobody is signed in the issues answer 401 and are asked again
// once someone is.
void queryClient.prefetchQuery(meQuery);
void queryClient.prefetchQuery({ ...issuesQuery, retry: false });

createRoot(root).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>
	</StrictMode>,
);
