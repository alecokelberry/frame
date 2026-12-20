"use client";

import * as React from "react";
import { CheckboxIndicator, Checkbox as CheckboxPrimitive } from "@ui-sdk/react/checkbox";
import { cn } from "cn";
import { CheckIcon } from "lucide-react";

function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive>) {
	return (
		<CheckboxPrimitive
			className={cn(
				"peer relative flex size-[1.125rem] shrink-0 items-center justify-center rounded-[5px] border border-input bg-field shadow-xs transition-colors duration-(--duration-fast) outline-hidden after:absolute after:-inset-3 hover:border-input-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-destructive data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground hover:data-checked:border-primary-hover hover:data-checked:bg-primary-hover",
				className,
			)}
			{...props}
		>
			<CheckboxIndicator className="grid place-content-center text-current transition-none [&>svg]:size-3.5 [&>svg]:stroke-[3]">
				<CheckIcon />
			</CheckboxIndicator>
		</CheckboxPrimitive>
	);
}

export { Checkbox };
