// The Passkeys section in Settings: the passkeys on this account, with Remove for each and Add a
// passkey. The last one can't be removed (the Worker refuses too): there are no passwords, so
// that would lock the account out.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { passkeysKey } from "@/lib/api";
import { getAuthClient } from "@/lib/auth-client";

async function listPasskeys() {
	const result = await (await getAuthClient()).passkey.listUserPasskeys();
	if (result.error) {
		throw new Error(result.error.message);
	}
	return result.data;
}

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function PasskeyRow({
	id,
	name,
	createdAt,
	canRemove,
	onRemove,
}: {
	id: string;
	name: string;
	createdAt: Date | null;
	canRemove: boolean;
	onRemove: (id: string) => Promise<void>;
}) {
	return (
		<li className="flex min-h-14 items-center justify-between gap-4 py-3">
			<div className="min-w-0">
				<p className="truncate text-base md:text-sm md:font-medium">{name}</p>
				{createdAt ? (
					<p className="text-sm text-muted-foreground">Added {dateFormat.format(createdAt)}</p>
				) : null}
			</div>
			<AlertDialog>
				<AlertDialogTrigger
					render={<Button variant="secondary" disabled={!canRemove} />}
					aria-label={`Remove ${name}`}
				>
					Remove
				</AlertDialogTrigger>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Remove this passkey?</AlertDialogTitle>
						<AlertDialogDescription>
							You won’t be able to sign in with “{name}” any more.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Keep it</AlertDialogCancel>
						<AlertDialogAction variant="destructive" onClick={() => void onRemove(id)}>
							Remove
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</li>
	);
}

export function Passkeys() {
	const queryClient = useQueryClient();
	const passkeys = useQuery({ queryKey: passkeysKey, queryFn: listPasskeys });
	const [note, setNote] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	// One action at a time: overlapping passkey prompts would confuse the note.
	async function run(action: () => Promise<string>, failure: string) {
		setBusy(true);
		setNote(null);
		try {
			setNote(await action());
		} catch {
			setNote(failure);
		} finally {
			setBusy(false);
			await queryClient.invalidateQueries({ queryKey: passkeysKey });
		}
	}

	const remove = (id: string) =>
		run(async () => {
			const result = await (await getAuthClient()).passkey.deletePasskey({ id });
			return result.error ? "Couldn’t remove that passkey." : "Passkey removed.";
		}, "Couldn’t remove that passkey.");

	const add = () =>
		run(async () => {
			const result = await (await getAuthClient()).passkey.addPasskey();
			return result?.error ? "Couldn’t add a passkey." : "Passkey added.";
		}, "Couldn’t add a passkey.");

	const list = passkeys.data ?? [];
	return (
		<div>
			{passkeys.isError ? (
				<p className="py-3 text-base text-muted-foreground md:text-sm">
					Couldn’t load your passkeys.
				</p>
			) : passkeys.data ? (
				<ul className="divide-y divide-border">
					{list.map((passkey, index) => (
						<PasskeyRow
							key={passkey.id}
							id={passkey.id}
							name={passkey.name || `Passkey ${index + 1}`}
							createdAt={passkey.createdAt ? new Date(passkey.createdAt) : null}
							canRemove={list.length > 1 && !busy}
							onRemove={remove}
						/>
					))}
				</ul>
			) : (
				<Skeleton className="my-3 h-10 w-full" />
			)}
			{passkeys.data && list.length === 1 ? (
				<p className="pb-2 text-sm text-muted-foreground">
					Add another passkey to be able to remove this one.
				</p>
			) : null}
			<div className="flex items-center gap-3 border-t border-border first:border-t-0">
				<Button
					variant="ghost"
					disabled={busy}
					onClick={() => void add()}
					className="-ml-4 h-13 flex-1 justify-start gap-3 rounded-none px-4 focus-visible:-outline-offset-2 md:h-12"
				>
					<PlusIcon aria-hidden="true" />
					Add a passkey
				</Button>
				<p role="status" className="text-sm text-muted-foreground">
					{note}
				</p>
			</div>
		</div>
	);
}
