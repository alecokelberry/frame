import { render, screen } from "@testing-library/react";
import { expect, it } from "vite-plus/test";

import { CharactersLeft } from "@/components/characters-left";

it("stays out of the way until a field is nearly full, then counts down", () => {
	const view = render(<CharactersLeft value="short" max={120} />);
	expect(screen.queryByRole("status")).toBeNull();
	view.rerender(<CharactersLeft value={"a".repeat(100)} max={120} />);
	expect(screen.getByRole("status").textContent).toBe("20 characters left");
	view.rerender(<CharactersLeft value={"a".repeat(119)} max={120} />);
	expect(screen.getByRole("status").textContent).toBe("1 character left");
});
