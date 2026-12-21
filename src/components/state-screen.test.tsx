import { render, screen } from "@testing-library/react";
import { InboxIcon } from "lucide-react";
import { describe, expect, it } from "vite-plus/test";

import { StateScreen } from "@/components/state-screen";

describe("StateScreen", () => {
	it("shows its title, sentence and way on", () => {
		render(
			<StateScreen icon={InboxIcon} title="Nothing here" description="Add one to start.">
				<button type="button">Add</button>
			</StateScreen>,
		);

		expect(screen.getByText("Nothing here")).toBeTruthy();
		expect(screen.getByText("Add one to start.")).toBeTruthy();
		expect(screen.getByRole("button", { name: "Add" })).toBeTruthy();
	});

	it("makes the title a heading when asked", () => {
		render(<StateScreen icon={InboxIcon} heading="h1" title="Gone" description="It moved." />);

		expect(screen.getByRole("heading", { level: 1, name: "Gone" })).toBeTruthy();
	});
});
