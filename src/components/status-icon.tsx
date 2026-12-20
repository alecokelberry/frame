// The small colored mark that shows an issue's status in lists.
import { CircleCheckIcon, CircleDotIcon, CircleIcon } from "lucide-react";

import type { IssueStatus } from "@/lib/issues";

const icons = {
	open: { icon: CircleIcon, className: "text-info" },
	in_progress: { icon: CircleDotIcon, className: "text-warning" },
	done: { icon: CircleCheckIcon, className: "text-success" },
};

export function StatusIcon({ status }: { status: IssueStatus }) {
	const { icon: Icon, className } = icons[status];
	return <Icon aria-hidden="true" className={`size-4 shrink-0 ${className}`} />;
}
