import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { startAgent } from "./agent";
import { createAppRouter } from "./router";
import { watchTheme } from "./theme/theme";

const root = document.getElementById("root");
if (!root) {
	throw new Error("index.html is missing #root");
}

watchTheme();
// Before the first render, so the bridge sees every component as it mounts.
startAgent();

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });
const router = createAppRouter();

createRoot(root).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>
	</StrictMode>,
);
