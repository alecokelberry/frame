// Changing an issue from a list moves or hides its row, so a toast says what happened and
// offers to undo it.
import { issueStatuses, useIssueActions } from "@/lib/issues";
import type { Issue, IssueStatus } from "@/lib/issues";

export function useAnnouncedActions() {
	const { apply } = useIssueActions();

	async function change(
		message: string,
		id: string,
		next: Parameters<typeof apply>[1],
		undo: Parameters<typeof apply>[1],
	) {
		const sent = apply(id, next);
		// Watched from the start, so a quick refusal is never unhandled.
		sent.catch(() => {});
		// Without the toast code the change still happens, or is put back.
		const module = await import("@/components/ui/toast").catch(() => null);
		if (!module) {
			return;
		}
		const { toast } = module;
		// One toast per issue: a second change replaces the first.
		const toastId = `issue-${id}`;
		const failed = () =>
			void toast.error("Couldn’t save that change. It has been put back.", {
				id: toastId,
				action: undefined,
			});
		toast(message, {
			id: toastId,
			type: "default",
			action: { label: "Undo", onAction: () => void apply(id, undo).catch(failed) },
		});
		await sent.catch(failed);
	}

	return {
		setStatus: (issue: Issue, status: IssueStatus) =>
			void change(
				`${issue.id} marked ${issueStatuses[status].label.toLowerCase()}`,
				issue.id,
				{ status },
				{ status: issue.status },
			),
		setPinned: (issue: Issue, pinned: boolean) =>
			void change(
				`${issue.id} ${pinned ? "pinned" : "unpinned"}`,
				issue.id,
				{ pinned },
				{ pinned: issue.pinned },
			),
	};
}
