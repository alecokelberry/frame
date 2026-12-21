// One issue: its description and a status you can change.
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeftIcon, PinIcon, PinOffIcon } from "lucide-react";
import { useId } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { issuePriorities, issueStatuses, useIssueActions, useIssuesQuery } from "@/lib/issues";
import { fullDay, relativeTime } from "@/lib/time";

const statuses = (["open", "in_progress", "done"] as const).map((value) => ({
	value,
	label: issueStatuses[value].label,
}));

export function IssuePage() {
	const { issueId } = useParams({ from: "/issues/$issueId" });
	const query = useIssuesQuery();
	const issue = query.data?.find((item) => item.id === issueId);
	const { setStatus, setPinned, failed } = useIssueActions();
	const statusId = useId();

	return (
		<div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-16 md:px-8 md:pt-10">
			<Link
				to="/issues"
				search={(previous) => previous}
				className="inline-flex min-h-8 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
			>
				<ArrowLeftIcon className="size-4" />
				All issues
			</Link>

			{issue ? (
				<article className="mt-4">
					<p className="text-xs text-muted-foreground tabular-nums">{issue.id}</p>
					<h1
						dir="auto"
						className="mt-1 font-heading text-3xl font-normal tracking-tight wrap-anywhere"
					>
						{issue.title}
					</h1>
					<div className="mt-4 flex flex-wrap items-center gap-3">
						<Label htmlFor={statusId}>Status</Label>
						<Select
							value={issue.status}
							onValueChange={(value) => value && setStatus(issue.id, value)}
							items={statuses}
						>
							<SelectTrigger id={statusId} size="sm">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{statuses.map((item) => (
									<SelectItem key={item.value} value={item.value}>
										{item.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Badge variant={issuePriorities[issue.priority].variant}>
							{issuePriorities[issue.priority].label} priority
						</Badge>
						<Button
							variant="outline"
							size="sm"
							className="sm:ml-auto"
							onClick={() => setPinned(issue.id, !issue.pinned)}
						>
							{issue.pinned ? (
								<PinOffIcon data-icon="inline-start" />
							) : (
								<PinIcon data-icon="inline-start" />
							)}
							{issue.pinned ? "Unpin" : "Pin"}
						</Button>
					</div>
					{failed && (
						<p role="alert" className="mt-2 text-sm text-destructive">
							Couldn’t save that change. It has been put back.
						</p>
					)}
					<div className="mt-6 rounded-2xl bg-card p-5 shadow-xs ring-1 ring-border">
						<p dir="auto" className="wrap-anywhere whitespace-pre-wrap">
							{issue.description || <span className="text-muted-foreground">No description.</span>}
						</p>
					</div>
					<p className="mt-3 text-xs text-muted-foreground">
						Created{" "}
						<time dateTime={issue.createdAt} title={fullDay.format(new Date(issue.createdAt))}>
							{relativeTime(issue.createdAt)}
						</time>{" "}
						· Updated{" "}
						<time dateTime={issue.updatedAt} title={fullDay.format(new Date(issue.updatedAt))}>
							{relativeTime(issue.updatedAt)}
						</time>
					</p>
				</article>
			) : query.isPending ? (
				<div aria-hidden="true" className="mt-4 grid gap-3">
					<Skeleton className="h-3 w-16" />
					<Skeleton className="h-9 w-2/3" />
					<Skeleton className="h-24 w-full rounded-2xl" />
				</div>
			) : query.isError ? (
				<div className="mt-6">
					<h1 className="font-heading text-2xl">Couldn’t load this issue</h1>
					<p className="mt-1 text-sm text-muted-foreground">Try again in a moment.</p>
					<Button
						variant="outline"
						size="sm"
						className="mt-4"
						onClick={() => void query.refetch()}
						loading={query.isFetching}
					>
						Retry
					</Button>
				</div>
			) : (
				<div className="mt-6">
					<h1 className="font-heading text-2xl">Issue not found</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						No issue has this number. It may have been mistyped.
					</p>
				</div>
			)}
		</div>
	);
}
