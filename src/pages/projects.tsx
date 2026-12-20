// The projects list: GET /api/projects through TanStack Query, with loading, error,
// empty and list states. Each row shows status, owner and when it last changed.
import { useQuery } from "@tanstack/react-query";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getProjects } from "@/lib/api";
import type { Project } from "../../worker/db/schema";

const statusBadge: Record<
	Project["status"],
	{ label: string; variant: "success" | "warning" | "destructive" | "secondary" }
> = {
	on_track: { label: "On track", variant: "success" },
	at_risk: { label: "At risk", variant: "warning" },
	blocked: { label: "Blocked", variant: "destructive" },
	done: { label: "Done", variant: "secondary" },
};

const day = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

function initials(name: string) {
	return name
		.split(" ")
		.map((part) => part[0])
		.join("")
		.slice(0, 2)
		.toUpperCase();
}

function ProjectRow({ project }: { project: Project }) {
	const status = statusBadge[project.status];
	return (
		<li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3.5 md:grid-cols-[1fr_8rem_11rem_6rem] md:px-5">
			<p className="truncate font-medium">{project.name}</p>
			<div>
				<Badge variant={status.variant}>{status.label}</Badge>
			</div>
			<p className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
				<Avatar size="sm">
					<AvatarFallback>{initials(project.owner)}</AvatarFallback>
				</Avatar>
				<span className="truncate">{project.owner}</span>
			</p>
			<p className="text-right text-sm text-muted-foreground tabular-nums">
				<time dateTime={project.updatedAt}>{day.format(new Date(project.updatedAt))}</time>
			</p>
		</li>
	);
}

export function ProjectsPage() {
	const projects = useQuery({ queryKey: ["projects"], queryFn: getProjects });

	return (
		<div className="mx-auto w-full max-w-4xl px-4 pt-6 pb-16 md:px-8 md:pt-10">
			<p className="text-eyebrow font-semibold text-link uppercase">Acme Workspace</p>
			<h1 className="mt-2 font-heading text-3xl font-normal tracking-tight md:text-title">
				Projects
			</h1>
			<p className="mt-1 text-sm text-muted-foreground" role="status">
				{projects.isSuccess &&
					`${projects.data.length} ${projects.data.length === 1 ? "project" : "projects"}`}
				{projects.isPending && "Loading projects…"}
			</p>

			<section
				aria-label="Project list"
				aria-busy={projects.isPending}
				className="mt-6 overflow-hidden rounded-2xl bg-card shadow-xs ring-1 ring-border"
			>
				<div
					aria-hidden="true"
					className="hidden grid-cols-[1fr_8rem_11rem_6rem] gap-x-4 border-b border-border bg-muted/50 px-5 py-2 text-xs font-medium text-muted-foreground md:grid"
				>
					<span>Name</span>
					<span>Status</span>
					<span>Owner</span>
					<span className="text-right">Updated</span>
				</div>

				{projects.isPending && (
					<ul aria-hidden="true" className="divide-y divide-border">
						{["s1", "s2", "s3", "s4"].map((key) => (
							<li key={key} className="flex items-center gap-4 px-4 py-4 md:px-5">
								<Skeleton className="h-4 w-2/5" />
								<Skeleton className="ml-auto h-5 w-16 rounded-full" />
							</li>
						))}
					</ul>
				)}

				{projects.isError && (
					<div className="flex flex-col items-start gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<p className="font-medium">Couldn’t load projects</p>
							<p className="mt-0.5 text-sm text-muted-foreground">Try again in a moment.</p>
						</div>
						<Button
							variant="outline"
							size="sm"
							onClick={() => projects.refetch()}
							loading={projects.isFetching}
						>
							Retry
						</Button>
					</div>
				)}

				{projects.isSuccess && projects.data.length === 0 && (
					<div className="px-5 py-12 text-center">
						<p className="font-heading text-lg">No projects yet</p>
						<p className="mt-1 text-sm text-muted-foreground">New projects will show up here.</p>
					</div>
				)}

				{projects.isSuccess && projects.data.length > 0 && (
					<ul className="divide-y divide-border">
						{projects.data.map((project) => (
							<ProjectRow key={project.id} project={project} />
						))}
					</ul>
				)}
			</section>
		</div>
	);
}
