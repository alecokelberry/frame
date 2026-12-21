"use client";

import * as React from "react";
import * as TabsPrimitive from "@ui-sdk/react/tabs";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

function Tabs({
	className,
	orientation = "horizontal",
	...props
}: React.ComponentProps<typeof TabsPrimitive.Tabs>) {
	return (
		<TabsPrimitive.Tabs
			orientation={orientation}
			className={cn("group/tabs flex gap-2 data-horizontal:flex-col", className)}
			{...props}
		/>
	);
}

const tabsListVariants = cva(
	"group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-1 text-muted-foreground group-data-horizontal/tabs:h-(--control-lg) group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none",
	{
		variants: {
			variant: {
				default: "bg-muted",
				line: "gap-1 bg-transparent",
				// A track whose one marker (TabsIndicator) slides to the selected tab.
				segmented: "relative gap-0.5 rounded-xl bg-muted",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

function TabsList({
	className,
	variant = "default",
	...props
}: React.ComponentProps<typeof TabsPrimitive.TabsList> & VariantProps<typeof tabsListVariants>) {
	return (
		<TabsPrimitive.TabsList
			data-variant={variant}
			className={cn(tabsListVariants({ variant }), className)}
			{...props}
		/>
	);
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.TabsTab>) {
	return (
		<TabsPrimitive.TabsTab
			className={cn(
				"relative inline-flex h-full flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-[color,background-color,box-shadow] duration-(--duration-fast) ease-out outline-hidden group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				"group-data-[variant=default]/tabs-list:data-[selected]:bg-tab-active group-data-[variant=default]/tabs-list:data-[selected]:text-foreground group-data-[variant=default]/tabs-list:data-[selected]:shadow-sm",
				"group-data-[variant=line]/tabs-list:data-[selected]:text-foreground",
				"group-data-[variant=segmented]/tabs-list:z-1 group-data-[variant=segmented]/tabs-list:rounded-lg group-data-[variant=segmented]/tabs-list:data-[selected]:text-foreground",
				"after:absolute after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-2 group-data-horizontal/tabs:after:-bottom-1 group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-1 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[selected]:after:opacity-100",
				className,
			)}
			{...props}
		/>
	);
}

function TabsIndicator({
	className,
	...props
}: React.ComponentProps<typeof TabsPrimitive.TabsIndicator>) {
	return (
		<TabsPrimitive.TabsIndicator
			data-slot="tabs-indicator"
			className={cn(
				"absolute top-(--active-tab-top) left-(--active-tab-left) h-(--active-tab-height) w-(--active-tab-width) rounded-lg bg-tab-active shadow-sm transition-[left,width] duration-(--duration-slow) ease-in-out not-data-visible:hidden data-[activation-direction=none]:transition-none forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight] forced-colors:outline-solid",
				className,
			)}
			{...props}
		/>
	);
}

function TabsContent({
	className,
	...props
}: React.ComponentProps<typeof TabsPrimitive.TabsPanel>) {
	return (
		<TabsPrimitive.TabsPanel
			className={cn("flex-1 text-sm outline-hidden", className)}
			{...props}
		/>
	);
}

export { Tabs, TabsIndicator, TabsList, TabsTrigger, TabsContent, tabsListVariants };
