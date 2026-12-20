import * as React from "react";
import { cn } from "cn";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
	return (
		<textarea
			data-slot="textarea"
			className={cn(
				"flex field-sizing-content min-h-20 w-full rounded-lg px-3 py-2 text-base md:text-sm md:pointer-coarse:text-base border border-input bg-field text-foreground shadow-xs transition-[border-color,box-shadow,background-color] duration-(--duration-fast) ease-out outline-none placeholder:text-subtle-foreground hover:border-input-hover focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-field-disabled disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-destructive",
				className,
			)}
			{...props}
		/>
	);
}

export { Textarea };
