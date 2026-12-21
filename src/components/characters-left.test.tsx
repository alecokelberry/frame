import { render, screen } from "@testing-library/react";
import { expect, it } from "vite-plus/test";

import { CharactersLeft } from "@/components/characters-left";

it("stays out of the way until a field is nearly full, then counts down", () => {
	const view = render(<CharactersLeft value="short" max={120} />);
	const spoken = screen.getByRole("status");
	expect(spoken.textContent).toBe("");
	view.rerender(<CharactersLeft value={"a".repeat(100)} max={120} />);
	expect(screen.getByText("20 characters left")).toBeTruthy();
	expect(spoken.textContent).toBe("20 characters or fewer left");
	view.rerender(<CharactersLeft value={"a".repeat(119)} max={120} />);
	expect(screen.getByText("1 character left")).toBeTruthy();
	expect(spoken.textContent).toBe("10 characters or fewer left");
});
