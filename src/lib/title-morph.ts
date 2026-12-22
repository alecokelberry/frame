// An issue's title glides between its row in the list and the heading on its page (CSS view
// transitions; browsers without them just switch). Only one element may carry the name at a time.
const name = "issue-title";

let opened: string | undefined;

// The issue page reports which issue is open, so its row takes the title back on the way out.
export function rememberOpened(id: string): void {
	opened = id;
}

export function headingMorph() {
	return { viewTransitionName: name } as const;
}

export function rowMorph(id: string) {
	return id === opened ? headingMorph() : undefined;
}

// On a click, before the browser photographs the page: move the name to the clicked row's title.
export function claimMorph(row: HTMLElement): void {
	for (const title of document.querySelectorAll<HTMLElement>("[data-issue-title]")) {
		title.style.viewTransitionName = "";
	}
	const title = row.querySelector<HTMLElement>("[data-issue-title]");
	if (title) {
		title.style.viewTransitionName = name;
	}
}
