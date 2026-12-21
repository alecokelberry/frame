// An issue's priority as three bars (one, two or three lit), with the words for screen readers.
import type { IssuePriority } from "@/lib/issues";
import { cn } from "@/lib/utils";

// Words kept here so the icon doesn't pull the data layer into pages that only draw it.
const labels = { low: "Low", medium: "Medium", high: "High" };
const levels = { low: 1, medium: 2, high: 3 };
const bars = [
	{ x: 2, y: 9, height: 5 },
	{ x: 6.5, y: 6, height: 8 },
	{ x: 11, y: 2.5, height: 11.5 },
];

// Pass `labelled={false}` where the words are already on screen.
export function PriorityIcon({
	priority,
	labelled = true,
}: {
	priority: IssuePriority;
	labelled?: boolean;
}) {
	const label = labels[priority];
	return (
		<span title={labelled ? `${label} priority` : undefined} className="inline-flex shrink-0">
			<svg
				aria-hidden="true"
				viewBox="0 0 16 16"
				fill="currentColor"
				className={cn(
					"size-3.5",
					priority === "high" ? "text-destructive" : "text-muted-foreground",
				)}
			>
				{bars.map((bar, index) => (
					<rect
						key={bar.x}
						x={bar.x}
						y={bar.y}
						width="3"
						height={bar.height}
						rx="1"
						className={index < levels[priority] ? undefined : "opacity-25"}
					/>
				))}
			</svg>
			{labelled && <span className="sr-only">{label} priority</span>}
		</span>
	);
}
