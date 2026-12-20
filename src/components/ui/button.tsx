import * as React from "react";
import { Button as ButtonPrimitive } from "@ui-sdk/react/button";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Loader2Icon } from "lucide-react";

const buttonVariants = cva(
	"group/button relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow,scale] duration-(--duration-fast) ease-out outline-hidden select-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:scale-[0.98] data-disabled:pointer-events-none data-disabled:not-aria-busy:opacity-50 data-pending:cursor-progress aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default:
					"bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover active:bg-primary-active",
				outline:
					"border-control-border bg-card text-foreground shadow-xs hover:bg-accent active:bg-selected aria-expanded:bg-accent",
				secondary:
					"bg-secondary text-secondary-foreground hover:bg-selected active:bg-selected aria-expanded:bg-selected",
				ghost: "text-foreground hover:bg-accent active:bg-selected aria-expanded:bg-accent",
				destructive:
					"bg-destructive-soft text-destructive hover:border-destructive/50 active:border-destructive",
				link: "h-auto! px-0! text-link underline-offset-4 hover:underline",
			},
			size: {
				default:
					"h-(--control) px-3.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
				xs: "h-7 gap-1 rounded-md px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
				sm: "h-(--control-sm) gap-1 rounded-md px-3 text-[0.8125rem] [&_svg:not([class*='size-'])]:size-3.5",
				lg: "h-(--control-lg) gap-2 px-4 text-[0.9375rem]",
				icon: "size-(--control)",
				"icon-xs": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3",
				"icon-sm": "size-(--control-sm) rounded-md",
				"icon-lg": "size-(--control-lg)",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

function Button({
	className,
	variant = "default",
	size = "default",
	loading = false,
	disabled,
	children,
	...props
}: React.ComponentProps<typeof ButtonPrimitive> &
	VariantProps<typeof buttonVariants> & { loading?: boolean }) {
	return (
		<ButtonPrimitive
			className={cn(buttonVariants({ variant, size, className }))}
			disabled={disabled || loading}
			focusableWhenDisabled={loading || undefined}
			aria-busy={loading || undefined}
			{...props}
		>
			{loading && typeof children !== "function" ? (
				<>
					<Loader2Icon aria-hidden="true" className="animate-spin" />
					{children}
				</>
			) : (
				children
			)}
		</ButtonPrimitive>
	);
}

export { Button, buttonVariants };
