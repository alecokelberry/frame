import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

import { startAgent } from "@/agent";
import { renderApp } from "@/test/render";

let stop: (() => void) | undefined;

beforeEach(() => {
	vi.stubGlobal(
		"fetch",
		vi.fn(() => new Promise<Response>(() => {})),
	);
});

afterEach(() => {
	stop?.();
	stop = undefined;
	Reflect.deleteProperty(document, "modelContext");
	vi.unstubAllGlobals();
});

it("lets an agent read the page and filter the issue list through the search box", async () => {
	renderApp("/issues");
	await screen.findByRole("searchbox", { name: "Search issues" });
	const started = startAgent();
	stop = started.stop;

	const search = started.agent.snapshot().find((item) => item.label === "Search issues");
	expect(search?.actions).toContain("setValue");

	const result = await started.agent.act({
		steps: [{ ref: "Search issues", action: "setValue", args: ["DESK"] }],
	});
	expect(result.ok).toBe(true);
	expect(screen.getByRole<HTMLInputElement>("searchbox", { name: "Search issues" }).value).toBe(
		"DESK",
	);
});

type Tool = { name: string; execute: (input: unknown) => Promise<{ ok: boolean }> };

it("registers its tools with the browser's WebMCP", async () => {
	const tools = new Map<string, Tool>();
	Object.defineProperty(document, "modelContext", {
		configurable: true,
		value: {
			registerTool: async (tool: Tool) => {
				tools.set(tool.name, tool);
			},
		},
	});
	stop = startAgent().stop;
	expect([...tools.keys()].toSorted()).toEqual(["act", "query", "snapshot"]);
});

it("leaves every control to the agent, Sign out included", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	const started = startAgent();
	stop = started.stop;
	await user.click(await screen.findByRole("button", { name: /Account|^dev|@/ }));
	await screen.findByRole("menuitem", { name: "Sign out" });
	const snapshot = started.agent.snapshot();
	expect(snapshot.some((item) => item.label === "dev@frame.test")).toBe(true);
	expect(snapshot.filter((item) => item.confirm)).toEqual([]);
});
