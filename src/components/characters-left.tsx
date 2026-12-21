// Shows up only when a text field is nearly full, so typing never just stops without a word.
export function CharactersLeft({ value, max }: { value: string; max: number }) {
	const left = max - value.length;
	if (left > 20) {
		return null;
	}
	return (
		<p role="status" className="text-right text-xs text-muted-foreground tabular-nums">
			{left} {left === 1 ? "character" : "characters"} left
		</p>
	);
}
