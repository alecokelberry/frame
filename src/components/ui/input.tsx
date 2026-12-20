import * as React from "react";
import { Input as InputPrimitive } from "@ui-sdk/react/input";
import { cn } from "cn";

function Input({ className, type, ...props }: React.ComponentProps<typeof InputPrimitive>) {
	return (
		<InputPrimitive
			type={type}
			className={cn(
				"h-(--control) w-full min-w-0 rounded-lg px-3 py-1 text-base file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground md:text-sm md:pointer-coarse:text-base border border-input bg-field text-foreground shadow-xs transition-[border-color,box-shadow,background-color] duration-(--duration-fast) ease-out outline-none placeholder:text-subtle-foreground hover:border-input-hover focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-field-disabled disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-destructive",
				className,
			)}
			{...props}
		/>
	);
}

export { Input };
