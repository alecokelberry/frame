import type * as React from "react";
import { mergeProps, renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

const badgeVariants = cva(
	"group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 text-xs font-medium whitespace-nowrap transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:pointer-events-none [&>svg]:size-3!",
	{
		variants: {
			variant: {
				default: "bg-primary text-primary-foreground [a]:hover:bg-primary-hover",
				secondary: "bg-secondary text-secondary-foreground [a]:hover:bg-selected",
				outline: "border-control-border text-foreground [a]:hover:bg-accent",
				destructive: "bg-destructive-soft text-destructive",
				success: "bg-success-soft text-success",
				warning: "bg-warning-soft text-warning",
				info: "bg-info-soft text-info",
				ghost: "text-muted-foreground hover:bg-accent hover:text-foreground",
				link: "text-link underline-offset-4 hover:underline",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

function Badge({
	className,
	variant = "default",
	render,
	...props
}: React.ComponentProps<"span"> & { render?: RenderProp } & VariantProps<typeof badgeVariants>) {
	return renderElement(
		"span",
		mergeProps(
			{ "data-slot": "badge", "data-variant": variant },
			{
				className: cn(badgeVariants({ variant }), className),
			},
			props,
		),
		render,
	);
}

export { Badge, badgeVariants };
