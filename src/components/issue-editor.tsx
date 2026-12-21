// The form that edits an issue's title, description and priority in place on its page.
// Save closes it at once: the change shows straight away and is put back if the server refuses.
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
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
import { issuePriorities } from "@/lib/issues";
import type { Issue, IssueEdit } from "@/lib/issues";

const priorities = (["low", "medium", "high"] as const).map((value) => ({
	value,
	label: issuePriorities[value].label,
}));

export function IssueEditor({
	issue,
	onSave,
	onCancel,
}: {
	issue: Issue;
	onSave: (edit: IssueEdit) => void;
	onCancel: () => void;
}) {
	const [title, setTitle] = useState(issue.title);
	const [description, setDescription] = useState(issue.description);
	const [priority, setPriority] = useState(issue.priority);
	const titleId = useId();
	const descriptionId = useId();
	const priorityId = useId();
	const titleField = useRef<HTMLInputElement>(null);

	useEffect(() => titleField.current?.focus(), []);

	function save(event: { preventDefault: () => void }) {
		event.preventDefault();
		if (!title.trim()) {
			return;
		}
		// Only what changed goes to the server.
		const edit: IssueEdit = {
			...(title.trim() === issue.title ? null : { title: title.trim() }),
			...(description.trim() === issue.description ? null : { description: description.trim() }),
			...(priority === issue.priority ? null : { priority }),
		};
		if (Object.keys(edit).length === 0) {
			onCancel();
			return;
		}
		onSave(edit);
	}

	// Escape cancels and Cmd/Ctrl+Enter saves, from the two text boxes. (Not from the whole form:
	// Escape in the priority menu should only close the menu.)
	const keys = (event: KeyboardEvent<HTMLElement>) => {
		if (event.key === "Escape") {
			onCancel();
		} else if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
			save(event);
		}
	};

	return (
		<form aria-label="Edit issue" onSubmit={save} className="mt-4 grid gap-4">
			<div className="grid gap-1.5">
				<Label htmlFor={titleId}>Title</Label>
				<Input
					ref={titleField}
					id={titleId}
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					onKeyDown={keys}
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
					onKeyDown={keys}
					maxLength={2000}
					className="max-h-64"
				/>
			</div>
			<div className="grid gap-1.5">
				<Label htmlFor={priorityId}>Priority</Label>
				<Select
					value={priority}
					onValueChange={(value) => value && setPriority(value)}
					items={priorities}
				>
					<SelectTrigger id={priorityId} className="w-full sm:w-48">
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
			<div className="flex justify-end gap-2">
				<Button type="button" variant="outline" onClick={onCancel}>
					Cancel
				</Button>
				<Button type="submit" disabled={!title.trim()}>
					Save
				</Button>
			</div>
		</form>
	);
}
