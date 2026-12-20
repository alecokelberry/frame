import * as React from "react";
import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch";
import { cn } from "cn";

function Switch({
	className,
	size = "default",
	...props
}: React.ComponentProps<typeof SwitchPrimitive> & {
	size?: "sm" | "default";
}) {
	return (
		<SwitchPrimitive
			data-size={size}
			className={cn(
				"peer group/switch relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-(--duration-base) ease-out outline-hidden after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:ring-2 aria-invalid:ring-destructive data-[size=default]:h-5 data-[size=default]:w-9 data-[size=sm]:h-4 data-[size=sm]:w-7 data-checked:bg-primary hover:data-checked:bg-primary-hover data-unchecked:bg-switch-off hover:data-unchecked:bg-input-hover data-disabled:cursor-not-allowed data-disabled:opacity-50",
				className,
			)}
			{...props}
		>
			<SwitchThumb className="pointer-events-none block rounded-full bg-switch-thumb shadow-sm transition-[translate,background-color] duration-(--duration-base) ease-out group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 data-checked:bg-primary-foreground group-data-[size=default]/switch:data-checked:translate-x-4 group-data-[size=sm]/switch:data-checked:translate-x-3 data-unchecked:translate-x-0" />
		</SwitchPrimitive>
	);
}

export { Switch };
