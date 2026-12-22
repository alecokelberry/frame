// Shows up only when a text field is nearly full, so typing never just stops without a word.
// Screen readers hear it at a few points, not on every keystroke, from a region that is always
// there (one added with its text already inside often goes unread).
function spoken(left: number): string {
	if (left > 20) {
		return "";
	}
	if (left > 10) {
		return "20 characters or fewer left";
	}
	return left > 0 ? "10 characters or fewer left" : "No characters left";
}

export function CharactersLeft({ value, max }: { value: string; max: number }) {
	const left = max - value.length;
	return (
		<>
			<p role="status" className="sr-only">
				{spoken(left)}
			</p>
			{left <= 20 && (
				<p aria-hidden="true" className="text-right text-xs text-muted-foreground tabular-nums">
					{left} {left === 1 ? "character" : "characters"} left
				</p>
			)}
		</>
	);
}
