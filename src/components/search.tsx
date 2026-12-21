// The search dialog the sidebar (or Cmd/Ctrl+K) opens: issues in one list.
// Built on the Command part: typing filters, arrows move the highlight, Enter opens it.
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
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { SearchIcon } from "lucide-react";
import { createContext, use, useState } from "react";
import type { ReactNode } from "react";

import { StatusIcon } from "@/components/status-icon";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { byUpdated, useIssues } from "@/lib/issues";

const SearchContext = createContext<() => void>(() => {});

export const useSearch = () => use(SearchContext);

const itemClass =
	"flex min-h-11 cursor-default items-center gap-2.5 rounded-lg px-2.5 text-[0.9375rem] outline-none select-none data-highlighted:bg-accent md:min-h-10 md:text-sm [&_mark]:rounded-xs [&_mark]:bg-primary/30 [&_mark]:text-inherit";
const labelClass = "px-2.5 pt-1 pb-1 text-xs text-muted-foreground";

function SearchPanel({ onDone }: { onDone: () => void }) {
	const [query, setQuery] = useState("");
	const navigate = useNavigate();
	const issues = [...useIssues()].sort(byUpdated);

	// With nothing typed, only the five latest issues show; typing searches them all.
	const typing = query.trim() !== "";
	const shownIssues = typing ? issues : issues.slice(0, 5);

	function open(value: string) {
		const id = value.replace(/^issue:/, "");
		void navigate({ to: "/issues/$issueId", params: { issueId: id } });
		onDone();
	}

	return (
		<Command query={query} onQueryChange={setQuery} onAction={open} className="min-w-0">
			<div className="flex items-center gap-2.5 border-b border-border px-4">
				<SearchIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
				<CommandInput
					aria-label="Search issues"
					placeholder="Search"
					autoComplete="off"
					// Escape closes the dialog at once, instead of first clearing what was typed.
					onKeyDown={(event) => {
						if (event.key === "Escape") {
							event.preventDefault();
							event.stopPropagation();
							onDone();
						}
					}}
					className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-subtle-foreground md:text-sm"
				/>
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
								<CommandItemText className="min-w-0 flex-1 truncate" />
								<span aria-hidden="true" className="text-xs text-muted-foreground tabular-nums">
									{issue.id}
								</span>
							</CommandItem>
						))}
					</CommandGroup>
				)}
			</CommandList>
			<div
				aria-hidden="true"
				className="flex gap-4 border-t border-border px-4 py-2.5 text-xs text-muted-foreground pointer-coarse:hidden"
			>
				{[
					["↑↓", "Move"],
					["↵", "Open"],
					["esc", "Close"],
				].map(([key, does]) => (
					<span key={key} className="flex items-center gap-1.5">
						<kbd className="rounded-sm bg-muted px-1.5 py-0.5 font-sans">{key}</kbd>
						{does}
					</span>
				))}
			</div>
		</Command>
	);
}

export function SearchProvider({ children }: { children: ReactNode }) {
	const [open, setOpen] = useState(false);

	// "mod" is Command on a Mac and Control elsewhere. Search doesn't stack on another dialog
	// (New issue, a menu sheet).
	useShortcut("mod+k", () => setOpen(true), {
		description: "Search",
		when: () => !document.querySelector('[role="dialog"]'),
	});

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
