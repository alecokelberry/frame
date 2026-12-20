// The "New issue" dialog. It lives above the sidebar, so the phone drawer can close first
// and any page can open it through useNewIssue.
import { useNavigate } from "@tanstack/react-router";
import { createContext, use, useId, useState } from "react";
import type { ReactNode } from "react";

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
import type { IssuePriority } from "@/lib/issues";

const priorities = (["low", "medium", "high"] as const).map((value) => ({
	value,
	label: issuePriorities[value].label,
}));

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
	const priorityId = useId();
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
			<div className="grid gap-1.5">
				<Label htmlFor={titleId}>Title</Label>
				<Input
					id={titleId}
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					required
					maxLength={120}
					autoComplete="off"
				/>
			</div>
			<div className="grid gap-1.5">
				<Label htmlFor={descriptionId}>Description</Label>
				<Textarea
					id={descriptionId}
					value={description}
					onChange={(event) => setDescription(event.target.value)}
					maxLength={2000}
					className="max-h-48"
				/>
			</div>
			<div className="grid gap-1.5">
				<Label htmlFor={priorityId}>Priority</Label>
				<Select
					value={priority}
					onValueChange={(value) => value && setPriority(value)}
					items={priorities}
				>
					<SelectTrigger id={priorityId} className="w-full">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{priorities.map((item) => (
							<SelectItem key={item.value} value={item.value}>
								{item.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			{failed && (
				<p role="alert" className="text-sm text-destructive">
					Couldn’t create the issue. Try again in a moment.
				</p>
			)}
			<DialogFooter>
				<DialogClose render={<Button type="button" variant="outline" onClick={onCancel} />}>
					Cancel
				</DialogClose>
				<Button type="submit" disabled={!title.trim()} loading={creating}>
					Create issue
				</Button>
			</DialogFooter>
		</form>
	);
}

export function NewIssueProvider({ children }: { children: ReactNode }) {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState(0);

	return (
		<NewIssueContext value={() => setOpen(true)}>
			{children}
			<Dialog open={open} onOpenChange={setOpen}>
				{/* Anchored near the top so a phone keyboard never covers the fields. */}
				<DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto max-sm:top-4 max-sm:translate-y-0">
					<DialogHeader>
						<DialogTitle>New issue</DialogTitle>
						<DialogDescription>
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
