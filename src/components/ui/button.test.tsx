import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import { Button } from "@/components/ui/button";

describe("Button", () => {
	it("runs its action", async () => {
		const onClick = vi.fn();
		render(<Button onClick={onClick}>Save</Button>);
		await userEvent.click(screen.getByRole("button", { name: "Save" }));
		expect(onClick).toHaveBeenCalledOnce();
	});

	it("stays focusable but inert while loading, and says it's busy", async () => {
		const onClick = vi.fn();
		render(
			<Button loading onClick={onClick}>
				Saving
			</Button>,
		);
		const button = screen.getByRole("button", { name: "Saving" });

		expect(button.getAttribute("aria-busy")).toBe("true");
		expect(button.getAttribute("aria-disabled")).toBe("true");
		await userEvent.tab();
		expect(document.activeElement).toBe(button);
		await userEvent.click(button);
		expect(onClick).not.toHaveBeenCalled();
	});

	it("leaves the tab order when disabled", async () => {
		render(
			<>
				<Button disabled>Archive</Button>
				<Button>Next</Button>
			</>,
		);
		await userEvent.tab();
		expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
	});
});
