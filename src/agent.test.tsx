import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";

import { allowStep, startAgent } from "@/agent";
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

it("marks Sign out as something only the person does", async () => {
	const user = userEvent.setup();
	renderApp("/issues");
	const started = startAgent();
	stop = started.stop;
	await user.click(await screen.findByRole("button", { name: /Account|^dev|@/ }));
	const signOut = await screen.findByRole("menuitem", { name: "Sign out" });
	expect(signOut.closest("[data-agent-confirm]")?.getAttribute("data-agent-confirm")).toBe(
		"Signs you out of Frame",
	);
});

it("runs a browser agent's steps, except those marked for a person", () => {
	expect(allowStep({})).toBe(true);
	expect(allowStep({ confirm: "Signs you out of Frame" })).toBe(false);
});

it("refuses a browser agent's request to press Sign out", async () => {
	const tools = new Map<string, Tool>();
	Object.defineProperty(document, "modelContext", {
		configurable: true,
		value: {
			registerTool: async (tool: Tool) => {
				tools.set(tool.name, tool);
			},
		},
	});
	const user = userEvent.setup();
	renderApp("/issues");
	stop = startAgent().stop;
	await user.click(await screen.findByRole("button", { name: /^dev@frame\.test|^Account/ }));
	await screen.findByRole("menuitem", { name: "Sign out" });
	const result = await tools.get("act")?.execute({
		steps: [{ ref: "dev@frame.test", action: "press", args: ["Sign out"] }],
	});
	expect(result).toMatchObject({ ok: false });
	expect(JSON.stringify(result)).toMatch(/person|refus|not allowed|declin/i);
});
