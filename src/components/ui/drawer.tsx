// A sheet that rises from the bottom edge and can be dragged away, for phone-sized menus.
import * as React from "react";
import * as DrawerPrimitive from "@ui-sdk/react/drawer";
import { cn } from "cn";

function Drawer({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Drawer>) {
	return <DrawerPrimitive.Drawer {...props} />;
}

function DrawerTrigger({ ...props }: React.ComponentProps<typeof DrawerPrimitive.DrawerTrigger>) {
	return <DrawerPrimitive.DrawerTrigger {...props} />;
}

function DrawerClose({ ...props }: React.ComponentProps<typeof DrawerPrimitive.DrawerClose>) {
	return <DrawerPrimitive.DrawerClose {...props} />;
}

function DrawerContent({
	className,
	children,
	...props
}: Omit<React.ComponentProps<typeof DrawerPrimitive.DrawerContent>, "children"> & {
	children?: React.ReactNode;
}) {
	return (
		<>
			<DrawerPrimitive.DrawerBackdrop className="fixed inset-0 z-50 bg-overlay" />
			<DrawerPrimitive.DrawerContent
				className={cn(
					"z-50 flex max-h-[85dvh] w-full flex-col rounded-t-2xl bg-popover pb-[env(safe-area-inset-bottom)] text-popover-foreground shadow-lg ring-1 ring-border outline-none",
					className,
				)}
				{...props}
			>
				<div
					aria-hidden="true"
					className="mx-auto mt-2 mb-1 h-1 w-9 shrink-0 rounded-full bg-border"
				/>
				{children}
			</DrawerPrimitive.DrawerContent>
		</>
	);
}

function DrawerTitle({
	className,
	...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerTitle>) {
	return (
		<DrawerPrimitive.DrawerTitle
			className={cn("font-heading text-base font-medium", className)}
			{...props}
		/>
	);
}

export { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger };
