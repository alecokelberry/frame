import { useEffect, useState } from "react";

// True once the person has touched or typed anything. For code that only an action can need,
// so it never competes with the first screen.
export function useFirstInput(): boolean {
	const [used, setUsed] = useState(false);
	useEffect(() => {
		if (used) {
			return;
		}
		const events = ["pointerdown", "keydown", "click"] as const;
		const use = () => setUsed(true);
		for (const name of events) {
			addEventListener(name, use, { capture: true });
		}
		return () => {
			for (const name of events) {
				removeEventListener(name, use, { capture: true });
			}
		};
	}, [used]);
	return used;
}
