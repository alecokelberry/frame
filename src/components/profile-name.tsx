// The Full name row in Settings: edit it and Save. The name lives on the Better Auth user; the
// Worker trims it and allows 1 to 100 characters. Saving asks /api/me again so the sidebar's
// avatar initials follow.
import { useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAuthClient } from "@/lib/auth-client";

type Note = { kind: "saved" | "error"; text: string } | null;

export function ProfileName({ name }: { name: string }) {
	const queryClient = useQueryClient();
	const inputId = useId();
	const [value, setValue] = useState(name);
	const [saving, setSaving] = useState(false);
	const [note, setNote] = useState<Note>(null);
	const trimmed = value.trim();
	const changed = trimmed !== name;
	const valid = trimmed.length >= 1 && trimmed.length <= 100;

	async function save() {
		setSaving(true);
		setNote(null);
		try {
			const result = await (await getAuthClient()).updateUser({ name: trimmed });
			if (result.error) {
				throw new Error(result.error.message);
			}
			await queryClient.invalidateQueries({ queryKey: ["me"] });
			setValue(trimmed);
			setNote({ kind: "saved", text: "Saved" });
		} catch {
			setNote({ kind: "error", text: "Couldn’t save your name. Try again." });
		} finally {
			setSaving(false);
		}
	}

	return (
		<form
			className="flex flex-col gap-2 py-3"
			onSubmit={(event) => {
				event.preventDefault();
				if (changed && valid && !saving) {
					void save();
				}
			}}
		>
			<label htmlFor={inputId} className="text-base md:text-sm md:font-medium">
				Full name
			</label>
			<div className="flex gap-2">
				<Input
					id={inputId}
					value={value}
					maxLength={100}
					autoComplete="name"
					onChange={(event) => {
						setValue(event.target.value);
						setNote(null);
					}}
				/>
				{changed && (
					<Button type="submit" variant="secondary" disabled={!valid || saving}>
						{saving ? "Saving…" : "Save"}
					</Button>
				)}
			</div>
			{note && (
				<p
					role={note.kind === "error" ? "alert" : "status"}
					className={`text-sm ${note.kind === "error" ? "text-destructive" : "text-muted-foreground"}`}
				>
					{note.text}
				</p>
			)}
		</form>
	);
}
