// The search dialog the sidebar (or Cmd/Ctrl+K) opens: issues and projects in one list.
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { FolderIcon } from "lucide-react";
import { createContext, use, useEffect, useState } from "react";
import type { ReactNode, SubmitEvent } from "react";

import { StatusIcon } from "@/components/status-icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getProjects } from "@/lib/api";
import { byUpdated, useIssues } from "@/lib/issues";

const SearchContext = createContext<() => void>(() => {});

export const useSearch = () => use(SearchContext);

const scopes = [
	{ value: "all", label: "All" },
	{ value: "issues", label: "Issues" },
	{ value: "projects", label: "Projects" },
] as const;

const rowClass =
	"flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring";

function SearchPanel({ onDone }: { onDone: () => void }) {
	const [query, setQuery] = useState("");
	const [scope, setScope] = useState<(typeof scopes)[number]["value"]>("all");
	const navigate = useNavigate();
	const issues = useIssues();
	const projects = useQuery({ queryKey: ["projects"], queryFn: getProjects });

	const needle = query.trim().toLowerCase();
	const matches = (text: string) => text.toLowerCase().includes(needle);
	const foundIssues =
		scope === "projects"
			? []
			: [...issues].sort(byUpdated).filter((issue) => matches(`${issue.id} ${issue.title}`));
	// With nothing typed, "All" shows only recent issues.
	const foundProjects =
		scope === "issues" || (scope === "all" && !needle)
			? []
			: (projects.data ?? []).filter((project) => matches(project.name));
	const shownIssues = needle ? foundIssues : foundIssues.slice(0, 5);

	function openFirst(event: SubmitEvent) {
		event.preventDefault();
		if (shownIssues.length > 0) {
			void navigate({ to: "/issues/$issueId", params: { issueId: shownIssues[0].id } });
		} else if (foundProjects.length > 0) {
			void navigate({ to: "/projects" });
		} else {
			return;
		}
		onDone();
	}

	return (
		<>
			<form onSubmit={openFirst}>
				<Input
					type="search"
					aria-label="Search everything"
					placeholder="Search"
					autoComplete="off"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
			</form>
			<div role="group" aria-label="Search in" className="flex gap-1">
				{scopes.map((item) => (
					<Button
						key={item.value}
						size="sm"
						variant={scope === item.value ? "secondary" : "ghost"}
						aria-pressed={scope === item.value}
						onClick={() => setScope(item.value)}
					>
						{item.label}
					</Button>
				))}
			</div>
			<div className="-mx-2 max-h-[50dvh] overflow-y-auto border-t border-border px-2 pt-2">
				{!needle && shownIssues.length > 0 && (
					<p className="px-2.5 pb-1 text-xs text-muted-foreground">Recents</p>
				)}
				<ul aria-label="Results">
					{shownIssues.map((issue) => (
						<li key={issue.id}>
							<Link
								to="/issues/$issueId"
								params={{ issueId: issue.id }}
								onClick={onDone}
								className={rowClass}
							>
								<StatusIcon status={issue.status} />
								<span className="truncate">{issue.title}</span>
							</Link>
						</li>
					))}
					{foundProjects.map((project) => (
						<li key={project.id}>
							<Link to="/projects" onClick={onDone} className={rowClass}>
								<FolderIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
								<span className="truncate">{project.name}</span>
							</Link>
						</li>
					))}
				</ul>
				{shownIssues.length + foundProjects.length === 0 && (
					<p className="px-2.5 py-4 text-sm text-muted-foreground">No results.</p>
				)}
			</div>
		</>
	);
}

export function SearchProvider({ children }: { children: ReactNode }) {
	const [open, setOpen] = useState(false);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				setOpen((was) => !was);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	return (
		<SearchContext value={() => setOpen(true)}>
			{children}
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent
					showCloseButton={false}
					className="top-[8dvh] translate-y-0 gap-2 p-3 sm:max-w-lg"
				>
					<DialogTitle className="sr-only">Search</DialogTitle>
					<SearchPanel onDone={() => setOpen(false)} />
				</DialogContent>
			</Dialog>
		</SearchContext>
	);
}
