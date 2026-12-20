// useState that survives a reload: saved in localStorage and checked against a schema on
// the way back in, so an old or hand-edited value can never break the app.
import { useEffect, useState } from "react";
import type { z } from "zod/mini";

export function useStoredState<S extends z.ZodMiniType>(
	key: string,
	schema: S,
	fallback: z.infer<S>,
): [z.infer<S>, (value: z.infer<S>) => void] {
	const [value, setValue] = useState<z.infer<S>>(() => {
		try {
			const saved = localStorage.getItem(key);
			if (saved) {
				const parsed = schema.safeParse(JSON.parse(saved));
				if (parsed.success) {
					return parsed.data;
				}
			}
		} catch {
			// Blocked storage or bad JSON: start from the default.
		}
		return fallback;
	});

	useEffect(() => {
		try {
			localStorage.setItem(key, JSON.stringify(value));
		} catch {
			// Storage can be blocked (private mode); the choice still applies to this page.
		}
	}, [key, value]);

	return [value, setValue];
}
