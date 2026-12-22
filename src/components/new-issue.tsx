// The "New issue" dialog. It lives above the sidebar, so the phone drawer can close first
// and any page can open it through useNewIssue.
import { useNavigate } from "@tanstack/react-router";
import { createContext, use, useId, useState } from "react";
import type { ReactNode } from "react";

import { CharactersLeft } from "@/components/characters-left";
import { PriorityIcon } from "@/components/priority-icon";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { issuePriorities, useIssueActions } from "@/lib/issues";
import { useKey } from "@/lib/keys";
import type { IssuePriority } from "@/lib/issues";
import { cn } from "@/lib/utils";

const priorities = (["low", "medium", "high"] as const).map((value) => ({
	value,
	label: issuePriorities[value].label,
}));

// Title and description read as one page to write on; the caret shows where you are.
const bare =
	"rounded-none border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent";

const NewIssueContext = createContext<() => void>(() => {});

export const useNewIssue = () => use(NewIssueContext);

function NewIssueForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
	const { create, creating } = useIssueActions();
	const navigate = useNavigate();
	const [title, setTitle] = useState("");
	const [description, setDescription] = useState("");
	const [priority, setPriority] = useState<IssuePriority>("medium");
	const titleId = useId();
	const descriptionId = useId();
	const [failed, setFailed] = useState(false);

	async function submit(event: { preventDefault: () => void }) {
		event.preventDefault();
		if (!title.trim() || creating) {
			return;
		}
		setFailed(false);
		try {
			const issue = await create({
				title: title.trim(),
				description: description.trim(),
				priority,
			});
			onDone();
			void navigate({ to: "/issues/$issueId", params: { issueId: issue.id } });
		} catch {
			setFailed(true);
		}
	}

	return (
		<form
			onSubmit={(event) => void submit(event)}
			// Cmd/Ctrl+Enter files the issue from the description box.
			onKeyDown={(event) => {
				if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
					void submit(event);
				}
			}}
			className="grid gap-4"
		>
			<div className="grid gap-1">
				<Label htmlFor={titleId} className="sr-only">
					Title
				</Label>
				<Input
					id={titleId}
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					required
					maxLength={120}
					autoComplete="off"
					placeholder="Issue title"
					className={cn(
						bare,
						"h-auto py-1 text-lg font-medium md:text-lg md:pointer-coarse:text-lg",
					)}
				/>
				<CharactersLeft value={title} max={120} />
				<Label htmlFor={descriptionId} className="sr-only">
					Description
				</Label>
				<Textarea
					id={descriptionId}
					value={description}
					onChange={(event) => setDescription(event.target.value)}
					maxLength={2000}
					placeholder="Add a description"
					className={cn(bare, "max-h-48 min-h-24 resize-none py-1")}
				/>
			</div>
			{failed && (
				<p role="alert" className="text-sm text-destructive">
					Couldn’t create the issue. Try again in a moment.
				</p>
			)}
			<DialogFooter className="flex-row items-center justify-end">
				<Select
					value={priority}
					onValueChange={(value) => value && setPriority(value)}
					items={priorities}
				>
					<SelectTrigger size="sm" aria-label="Priority" className="mr-auto gap-2 rounded-full">
						<PriorityIcon priority={priority} labelled={false} />
						<SelectValue />
					</SelectTrigger>
					<SelectContent className="min-w-40" align="start" alignItemWithTrigger={false}>
						{priorities.map((item) => (
							<SelectItem key={item.value} value={item.value}>
								{item.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<DialogClose render={<Button type="button" variant="ghost" size="sm" onClick={onCancel} />}>
					Cancel
				</DialogClose>
				<Button type="submit" size="sm" disabled={!title.trim()} loading={creating}>
					Create issue
				</Button>
			</DialogFooter>
		</form>
	);
}

export function NewIssueProvider({ children }: { children: ReactNode }) {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState(0);
	useKey("c", () => setOpen(true));

	return (
		<NewIssueContext value={() => setOpen(true)}>
			{children}
			<Dialog open={open} onOpenChange={setOpen}>
				{/* Anchored near the top so a phone keyboard never covers the fields. */}
				<DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto max-sm:top-4 max-sm:translate-y-0 sm:max-w-lg">
					<DialogHeader>
						<DialogTitle className="text-sm font-medium text-muted-foreground">
							New issue
						</DialogTitle>
						<DialogDescription className="sr-only">
							It starts open. You can change its status afterwards.
						</DialogDescription>
					</DialogHeader>
					{/* A dismissed dialog keeps its draft; only filing or Cancel starts a fresh one. */}
					<NewIssueForm
						key={draft}
						onDone={() => {
							setOpen(false);
							setDraft((n) => n + 1);
						}}
						onCancel={() => setDraft((n) => n + 1)}
					/>
				</DialogContent>
			</Dialog>
		</NewIssueContext>
	);
}
