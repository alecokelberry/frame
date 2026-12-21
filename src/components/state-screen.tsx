// The one shape for empty, error and not-found screens: an icon tile, a title, a sentence and a way on.
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";

export function StateScreen({
	icon: Icon,
	title,
	heading,
	description,
	className,
	children,
}: {
	icon: LucideIcon;
	title: string;
	// The title's element, where the page needs a real heading.
	heading?: "h1" | "h2";
	description: string;
	className?: string;
	children?: ReactNode;
}) {
	const Title = heading;
	return (
		<Empty className={cn("mx-auto mt-10 max-w-md border-0", className)}>
			<EmptyHeader>
				<EmptyMedia
					variant="icon"
					className="size-11 rounded-xl text-muted-foreground ring-1 ring-border [&_svg:not([class*='size-'])]:size-5"
				>
					<Icon aria-hidden="true" />
				</EmptyMedia>
				{Title ? (
					<Title className="font-heading text-xl font-medium">{title}</Title>
				) : (
					<EmptyTitle className="text-xl">{title}</EmptyTitle>
				)}
				<EmptyDescription>{description}</EmptyDescription>
			</EmptyHeader>
			{children && (
				<EmptyContent className="flex-row justify-center gap-2">{children}</EmptyContent>
			)}
		</Empty>
	);
}
