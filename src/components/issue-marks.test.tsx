import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { PriorityIcon } from "@/components/priority-icon";
import { StatusIcon } from "@/components/status-icon";

describe("StatusIcon", () => {
	it.each(["open", "in_progress", "done"] as const)("draws %s, hidden from readers", (status) => {
		const { container } = render(<StatusIcon status={status} />);
		const icon = container.querySelector("svg");

		expect(icon?.getAttribute("data-status")).toBe(status);
		expect(icon?.getAttribute("aria-hidden")).toBe("true");
	});
});

describe("PriorityIcon", () => {
	it.each([
		["low", "Low priority", 2],
		["medium", "Medium priority", 1],
		["high", "High priority", 0],
	] as const)("says %s in words and dims the unused bars", (priority, words, dimmed) => {
		const { container } = render(<PriorityIcon priority={priority} />);

		expect(screen.getByText(words)).toBeTruthy();
		expect(container.querySelectorAll("rect.opacity-25")).toHaveLength(dimmed);
	});
});
