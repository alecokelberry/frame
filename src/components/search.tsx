// The search dialog the sidebar (or Cmd/Ctrl+K) opens: issues and projects in one list.
// Built on the Command part: typing filters, arrows move the highlight, Enter opens it.
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandGroupLabel,
	CommandInput,
	CommandItem,
	CommandItemIcon,
	CommandItemText,
	CommandList,
} from "@ui-sdk/react/command";
import { FolderIcon, SearchIcon } from "lucide-react";
import { createContext, use, useEffect, useState } from "react";
import type { ReactNode } from "react";

import { StatusIcon } from "@/components/status-icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getProjects } from "@/lib/api";
import { byUpdated, useIssues } from "@/lib/issues";

const SearchContext = createContext<() => void>(() => {});

export const useSearch = () => use(SearchContext);

const scopes = [
	{ value: "all", label: "All" },
	{ value: "issues", label: "Issues" },
	{ value: "projects", label: "Projects" },
] as const;

const itemClass =
	"flex min-h-11 cursor-default items-center gap-2.5 rounded-lg px-2.5 text-[0.9375rem] outline-none select-none data-highlighted:bg-accent md:min-h-10 md:text-sm [&_mark]:rounded-xs [&_mark]:bg-primary/30 [&_mark]:text-inherit";
const labelClass = "px-2.5 pt-1 pb-1 text-xs text-muted-foreground";

function SearchPanel({ onDone }: { onDone: () => void }) {
	const [query, setQuery] = useState("");
	const [scope, setScope] = useState<(typeof scopes)[number]["value"]>("all");
	const navigate = useNavigate();
	const issues = [...useIssues()].sort(byUpdated);
	const projects = useQuery({ queryKey: ["projects"], queryFn: getProjects });

	// With nothing typed, "All" offers only the five latest issues; typing searches everything.
	const typing = query.trim() !== "";
	const shownIssues =
		scope === "projects" ? [] : typing || scope === "issues" ? issues : issues.slice(0, 5);
	const shownProjects =
		scope === "issues" || (scope === "all" && !typing) ? [] : (projects.data ?? []);

	function open(value: string) {
		const [kind, id] = value.split(":");
		if (kind === "issue" && id) {
			void navigate({ to: "/issues/$issueId", params: { issueId: id } });
		} else {
			void navigate({ to: "/projects" });
		}
		onDone();
	}

	return (
		<Command query={query} onQueryChange={setQuery} onAction={open}>
			<div className="flex items-center gap-2.5 border-b border-border px-4">
				<SearchIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
				<CommandInput
					aria-label="Search issues and projects"
					placeholder="Search"
					autoComplete="off"
					className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-subtle-foreground md:text-sm"
				/>
			</div>
			<div role="group" aria-label="Search in" className="flex gap-1 px-3 pt-2">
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
			<CommandEmpty className="px-5 py-6 text-sm empty:hidden text-muted-foreground">
				No results.
			</CommandEmpty>
			<CommandList className="max-h-[min(24rem,50dvh)] overflow-y-auto overscroll-contain p-2">
				{shownIssues.length > 0 && (
					<CommandGroup>
						<CommandGroupLabel className={labelClass}>
							{typing ? "Issues" : "Recents"}
						</CommandGroupLabel>
						{shownIssues.map((issue) => (
							<CommandItem
								key={issue.id}
								value={`issue:${issue.id}`}
								label={issue.title}
								keywords={[issue.id]}
								className={itemClass}
							>
								<CommandItemIcon>
									<StatusIcon status={issue.status} />
								</CommandItemIcon>
								<CommandItemText className="truncate" />
							</CommandItem>
						))}
					</CommandGroup>
				)}
				{shownProjects.length > 0 && (
					<CommandGroup>
						<CommandGroupLabel className={labelClass}>Projects</CommandGroupLabel>
						{shownProjects.map((project) => (
							<CommandItem
								key={project.id}
								value={`project:${project.id}`}
								label={project.name}
								className={itemClass}
							>
								<CommandItemIcon>
									<FolderIcon
										aria-hidden="true"
										className="size-4 shrink-0 text-muted-foreground"
									/>
								</CommandItemIcon>
								<CommandItemText className="truncate" />
							</CommandItem>
						))}
					</CommandGroup>
				)}
			</CommandList>
		</Command>
	);
}

export function SearchProvider({ children }: { children: ReactNode }) {
	const [open, setOpen] = useState(false);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				// Don't stack search on top of another dialog (New issue, a menu sheet).
				setOpen((was) => was || !document.querySelector('[role="dialog"]'));
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	return (
		<SearchContext value={() => setOpen(true)}>
			{children}
			<Dialog open={open} onOpenChange={setOpen}>
				{/* Opened from the keyboard many times a day, so no entrance animation. */}
				<DialogContent
					showCloseButton={false}
					className="top-[max(1rem,8dvh)] translate-y-0 gap-0 p-0 data-closed:animate-none data-open:animate-none sm:max-w-lg"
				>
					<DialogTitle className="sr-only">Search</DialogTitle>
					<SearchPanel onDone={() => setOpen(false)} />
				</DialogContent>
			</Dialog>
		</SearchContext>
	);
}
