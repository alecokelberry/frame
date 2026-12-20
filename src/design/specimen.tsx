// A titled card around one component's states on /design.
export function Specimen({
	title,
	children,
	wide = false,
}: {
	title: string;
	children: React.ReactNode;
	wide?: boolean;
}) {
	return (
		<article
			aria-label={title}
			className={`min-w-0 rounded-2xl bg-card p-5 shadow-xs ring-1 ring-border ${wide ? "lg:col-span-2" : ""}`}
		>
			<h3 className="mb-4 text-sm font-medium">{title}</h3>
			{children}
		</article>
	);
}
