import type { ComponentProps } from "react";

export function FrameMark(props: ComponentProps<"svg">) {
	return (
		<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
			<rect
				pathLength="1"
				x="3"
				y="3"
				width="18"
				height="18"
				rx="5"
				stroke="currentColor"
				strokeWidth="2"
			/>
			<path
				pathLength="1"
				d="M8 16V9.5A1.5 1.5 0 0 1 9.5 8H16"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
			/>
		</svg>
	);
}
