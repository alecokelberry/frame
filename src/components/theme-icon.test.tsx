import { render } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { ThemeIcon } from "@/components/theme-icon";

describe("ThemeIcon", () => {
	it("is decorative, so the button around it carries the name", () => {
		const { container } = render(<ThemeIcon />);
		expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
	});

	it("draws eight rays and gives each icon its own mask", () => {
		const { container } = render(
			<>
				<ThemeIcon />
				<ThemeIcon />
			</>,
		);
		expect(container.querySelectorAll("line")).toHaveLength(16);
		const ids = [...container.querySelectorAll("mask")].map((mask) => mask.id);
		expect(new Set(ids).size).toBe(2);
		for (const circle of container.querySelectorAll("circle[mask]")) {
			expect(ids).toContain(circle.getAttribute("mask")?.replaceAll(/^url\(#|\)$/g, ""));
		}
	});

	it("takes its size from the class it is given", () => {
		const { container } = render(<ThemeIcon className="size-6" />);
		expect(container.querySelector("svg")?.getAttribute("class")).toBe("size-6");
	});
});
