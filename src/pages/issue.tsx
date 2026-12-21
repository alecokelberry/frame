// One issue: its title, status and priority, the description, and an Edit form that takes their place.
import { Link, useParams } from "@tanstack/react-router";
import {
	ArrowLeftIcon,
	CloudOffIcon,
	FileQuestionIcon,
	PencilIcon,
	PinIcon,
	PinOffIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { IssueEditor } from "@/components/issue-editor";
import { PriorityIcon } from "@/components/priority-icon";
import { StateScreen } from "@/components/state-screen";
import { StatusIcon } from "@/components/status-icon";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { issuePriorities, issueStatuses, useIssueActions, useIssuesQuery } from "@/lib/issues";
import { useKey } from "@/lib/keys";
import { fullDay, relativeTime } from "@/lib/time";
import { headingMorph, rememberOpened } from "@/lib/title-morph";

const statuses = (["open", "in_progress", "done"] as const).map((value) => ({
	value,
	label: issueStatuses[value].label,
}));

export function IssuePage() {
	const { issueId } = useParams({ from: "/issues/$issueId" });
	// Keyed, so an edit in progress never carries over to the next issue.
	return <IssueView key={issueId} issueId={issueId} />;
}

function IssueView({ issueId }: { issueId: string }) {
	const query = useIssuesQuery();
	const issue = query.data?.find((item) => item.id === issueId);
	const { setStatus, setPinned, edit, failed } = useIssueActions();
	const [editing, setEditing] = useState(false);
	const editButton = useRef<HTMLButtonElement>(null);
	useKey("e", () => setEditing(Boolean(issue)));
	useEffect(() => rememberOpened(issueId), [issueId]);
	const stopEditing = () => {
		setEditing(false);
		// The form is gone, so put the keyboard back where it started.
		requestAnimationFrame(() => editButton.current?.focus());
	};

	return (
		<div className="mx-auto w-full max-w-3xl px-4 pt-2 pb-16 md:px-8 md:pt-8">
			<div className="flex min-h-(--control) items-center gap-2">
				<Link
					to="/issues"
					search={(previous) => previous}
					viewTransition
					className="group/back -ml-2 inline-flex h-(--control-sm) items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
				>
					<ArrowLeftIcon className="size-4 transition-transform duration-(--duration-base) ease-out group-hover/back:-translate-x-0.5" />
					All issues
				</Link>
				{issue && (
					<div className="ml-auto flex gap-1">
						<Button
							ref={editButton}
							variant="ghost"
							size="sm"
							disabled={editing}
							onClick={() => setEditing(true)}
						>
							<PencilIcon data-icon="inline-start" />
							Edit
						</Button>
						<Button variant="ghost" size="sm" onClick={() => setPinned(issue.id, !issue.pinned)}>
							{issue.pinned ? (
								<PinOffIcon data-icon="inline-start" />
							) : (
								<PinIcon data-icon="inline-start" />
							)}
							{issue.pinned ? "Unpin" : "Pin"}
						</Button>
					</div>
				)}
			</div>

			{issue ? (
				<article className="mt-6">
					<p className="text-xs text-muted-foreground tabular-nums">{issue.id}</p>
					{failed && (
						<p role="alert" className="mt-2 text-sm text-destructive">
							Couldn’t save that change. It has been put back.
						</p>
					)}
					{editing ? (
						<IssueEditor
							issue={issue}
							onSave={(change) => {
								edit(issue.id, change);
								stopEditing();
							}}
							onCancel={stopEditing}
						/>
					) : (
						<>
							<h1
								dir="auto"
								style={headingMorph()}
								className="mt-2 font-heading text-3xl font-normal tracking-tight text-balance wrap-anywhere"
							>
								{issue.title}
							</h1>
							<div className="mt-4 flex flex-wrap items-center gap-2">
								<Select
									value={issue.status}
									onValueChange={(value) => value && setStatus(issue.id, value)}
									items={statuses}
								>
									<SelectTrigger size="sm" aria-label="Status" className="gap-2 rounded-full">
										<StatusIcon status={issue.status} />
										<SelectValue />
									</SelectTrigger>
									<SelectContent className="min-w-40" align="start" alignItemWithTrigger={false}>
										{statuses.map((item) => (
											<SelectItem key={item.value} value={item.value}>
												<StatusIcon status={item.value} />
												{item.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<span className="inline-flex h-(--control-sm) items-center gap-2 px-2 text-[0.8125rem] text-muted-foreground">
									<PriorityIcon priority={issue.priority} labelled={false} />
									{issuePriorities[issue.priority].label} priority
								</span>
							</div>
							<p
								dir="auto"
								className="mt-6 border-t border-border pt-6 text-[0.9375rem] leading-7 wrap-anywhere whitespace-pre-wrap"
							>
								{issue.description || (
									<span className="text-muted-foreground">No description.</span>
								)}
							</p>
						</>
					)}
					<p className="mt-8 text-xs text-muted-foreground">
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
				<div
					aria-hidden="true"
					className="mt-6 grid animate-in gap-4 delay-150 fill-mode-both fade-in-0"
				>
					<Skeleton className="h-3 w-14 rounded-full" />
					<Skeleton className="h-9 w-2/3" />
					<Skeleton className="h-(--control-sm) w-56 rounded-full" />
					<Skeleton className="mt-4 h-4 w-full rounded-full" />
					<Skeleton className="h-4 w-4/5 rounded-full" />
				</div>
			) : query.isError ? (
				<StateScreen
					icon={CloudOffIcon}
					heading="h1"
					title="Couldn’t load this issue"
					description="Try again in a moment."
				>
					<Button variant="outline" onClick={() => void query.refetch()} loading={query.isFetching}>
						Retry
					</Button>
				</StateScreen>
			) : (
				<StateScreen
					icon={FileQuestionIcon}
					heading="h1"
					title="Issue not found"
					description="No issue has this number. It may have been mistyped."
				/>
			)}
		</div>
	);
}
