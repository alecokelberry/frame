// The form that edits an issue's title, description and priority in place on its page.
// Save closes it at once: the change shows straight away and is put back if the server refuses.
import { useShortcutHint } from "@ui-sdk/react/shortcuts";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { CharactersLeft } from "@/components/characters-left";
import { PriorityIcon } from "@/components/priority-icon";
import { Button } from "@/components/ui/button";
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
	const titleField = useRef<HTMLTextAreaElement>(null);
	const saveKeys = useShortcutHint("mod+enter");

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
		// Enter and Escape that only confirm or cancel an input method's candidate are not ours.
		if (event.nativeEvent.isComposing) {
			return;
		}
		if (event.key === "Escape") {
			onCancel();
		} else if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
			save(event);
		}
	};

	return (
		<form aria-label="Edit issue" onSubmit={save} className="enter mt-2 grid gap-3">
			<Label htmlFor={titleId} className="sr-only">
				Title
			</Label>
			<Textarea
				ref={titleField}
				id={titleId}
				rows={1}
				value={title}
				// A title is one line of text that wraps: Enter saves, and pasted newlines become spaces.
				onChange={(event) => setTitle(event.target.value.replaceAll("\n", " "))}
				onKeyDown={(event) =>
					event.key === "Enter" && !event.nativeEvent.isComposing ? save(event) : keys(event)
				}
				required
				maxLength={120}
				autoComplete="off"
				placeholder="Issue title"
				className="min-h-0 resize-none rounded-xl font-heading text-2xl md:text-2xl md:pointer-coarse:text-2xl"
			/>
			<CharactersLeft value={title} max={120} />
			<Select
				value={priority}
				onValueChange={(value) => value && setPriority(value)}
				items={priorities}
			>
				<SelectTrigger size="sm" aria-label="Priority" className="gap-2 rounded-full">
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
			<Label htmlFor={descriptionId} className="sr-only">
				Description
			</Label>
			<Textarea
				id={descriptionId}
				value={description}
				onChange={(event) => setDescription(event.target.value)}
				onKeyDown={keys}
				maxLength={2000}
				placeholder="Add a description"
				className="max-h-96 min-h-40 rounded-xl text-[0.9375rem] leading-7 md:text-[0.9375rem]"
			/>
			<div className="flex items-center justify-end gap-2">
				<p className="mr-auto text-xs text-muted-foreground pointer-coarse:hidden">
					{saveKeys.text} saves, Esc cancels
				</p>
				<Button type="button" variant="ghost" onClick={onCancel}>
					Cancel
				</Button>
				<Button type="submit" disabled={!title.trim()}>
					Save
				</Button>
			</div>
		</form>
	);
}
