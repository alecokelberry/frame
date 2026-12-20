// Up to two capital initials from a name ("Jo Lee") or an email ("jo.lee@example.com").
export function initials(nameOrEmail: string) {
	return nameOrEmail
		.replace(/@.*/, "")
		.split(/[\s._-]/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => String.fromCodePoint(part.codePointAt(0) ?? 0).toUpperCase())
		.join("");
}
