// An issue's status as one small ring that fills: empty (open), half (in progress), then a
// solid disc with a check (done). Changing status animates from one to the next.
import type { IssueStatus } from "@/lib/issues";
import { cn } from "@/lib/utils";

const tones = { open: "text-info", in_progress: "text-warning", done: "text-success" };
// How much of the ring's inside is filled, out of 100.
const fills = { open: 0, in_progress: 50, done: 0 };

export function StatusIcon({ status, className }: { status: IssueStatus; className?: string }) {
	const done = status === "done";
	const move = "transition-all duration-(--duration-slow) ease-out";
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 16 16"
			fill="none"
			data-status={status}
			className={cn("size-4 shrink-0 transition-colors", tones[status], className)}
		>
			<circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
			<circle
				cx="8"
				cy="8"
				r="2"
				pathLength="100"
				stroke="currentColor"
				strokeWidth="4"
				strokeDasharray={`${fills[status]} 100`}
				transform="rotate(-90 8 8)"
				className={move}
			/>
			<circle
				cx="8"
				cy="8"
				r="7"
				fill="currentColor"
				className={cn("origin-center", move, !done && "scale-50 opacity-0")}
			/>
			<path
				d="M5 8.25 7.1 10.25 11 6"
				pathLength="1"
				strokeWidth="1.75"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeDasharray="1"
				strokeDashoffset={done ? 0 : 1}
				className={cn("stroke-background", move, !done && "opacity-0")}
			/>
		</svg>
	);
}
