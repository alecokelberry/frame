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
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });
const router = createAppRouter();

// Ask for who is signed in and for their issues at the same moment, so the list doesn't wait
// for the sign-in check. If nobody is signed in the issues answer 401 and are asked again
// once someone is.
void queryClient.prefetchQuery(meQuery);
const issues = queryClient.prefetchQuery({ ...issuesQuery, retry: false });

// The agent bridge is only for AI agents, so it downloads after the first screen has its data,
// where it can't slow that down. ui-sdk hands a late bridge the components already on screen.
void issues.then(() =>
	setTimeout(() => void import("./agent").then(({ startAgent }) => startAgent()), 1000),
);

createRoot(root).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>
	</StrictMode>,
);
