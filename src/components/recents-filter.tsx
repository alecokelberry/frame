// The filter menu on the sidebar's Recents: Status, Priority, Last activity, Group by and
// Sort by. Desktop gets a dropdown with submenus; phones get a bottom sheet that drills in,
// like claude.ai's.
import { ArrowLeftIcon, CheckIcon, ChevronRightIcon, ListFilterIcon } from "lucide-react";
import { useState } from "react";
import type { ComponentProps } from "react";

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { SidebarGroupAction } from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/use-mobile";
import {
	defaultRecentsView,
	isDefaultView,
	issuePriorities,
	issueSorts,
	issueStatuses,
} from "@/lib/issues";
import type { RecentsView } from "@/lib/issues";

type Choice<K extends keyof RecentsView> = { value: RecentsView[K]; label: string };
type Field = {
	[K in keyof RecentsView]: { field: K; label: string; choices: Array<Choice<K>> };
}[keyof RecentsView];

const all = { value: "all", label: "All" } as const;

const fields: Array<Field> = [
	{
		field: "status",
		label: "Status",
		choices: [
			all,
			...(["open", "in_progress", "done"] as const).map((value) => ({
				value,
				label: issueStatuses[value].label,
			})),
		],
	},
	{
		field: "priority",
		label: "Priority",
		choices: [
			all,
			...(["high", "medium", "low"] as const).map((value) => ({
				value,
				label: issuePriorities[value].label,
			})),
		],
	},
	{
		field: "activity",
		label: "Last activity",
		choices: [
			{ value: "1d", label: "1d" },
			{ value: "3d", label: "3d" },
			{ value: "7d", label: "7d" },
			{ value: "30d", label: "30d" },
			all,
		],
	},
	{
		field: "groupBy",
		label: "Group by",
		choices: [
			{ value: "none", label: "None" },
			{ value: "status", label: "Status" },
			{ value: "priority", label: "Priority" },
		],
	},
	{
		field: "sort",
		label: "Sort by",
		choices: (["updated", "created", "priority"] as const).map((value) => ({
			value,
			label: issueSorts[value].label,
		})),
	},
];

// Group by and Sort by sit below a divider, as in claude.ai.
const dividerBefore = "groupBy";

function currentLabel(item: Field, view: RecentsView) {
	return item.choices.find((choice) => choice.value === view[item.field])?.label;
}

// Sets one field. `choices` is checked, so a stray value can't get in.
function setField(item: Field, value: string | null, view: RecentsView): RecentsView {
	const choice = item.choices.find((candidate) => candidate.value === value);
	return choice ? { ...view, [item.field]: choice.value } : view;
}

type Props = { view: RecentsView; onViewChange: (view: RecentsView) => void };

// The menu hands its trigger props (ref, click, aria-*) to this element, so pass them on.
function Trigger({
	filtered,
	...props
}: { filtered: boolean } & ComponentProps<typeof SidebarGroupAction>) {
	return (
		<SidebarGroupAction
			{...props}
			aria-label={filtered ? "Filter recents (filters on)" : "Filter recents"}
			title="Filter recents"
			className="max-md:top-2.5 max-md:size-8 max-md:right-2"
		>
			<ListFilterIcon />
			{filtered && (
				<span
					aria-hidden="true"
					className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-primary"
				/>
			)}
		</SidebarGroupAction>
	);
}

function FilterDropdown({ view, onViewChange }: Props) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger render={<Trigger filtered={!isDefaultView(view)} />} />
			<DropdownMenuContent align="start" className="w-56">
				{fields.map((item) => (
					<div key={item.field}>
						{item.field === dividerBefore && <DropdownMenuSeparator />}
						<DropdownMenuSub>
							<DropdownMenuSubTrigger className="[&>svg]:ml-0">
								{item.label}
								<span className="ml-auto pl-4 text-muted-foreground">
									{currentLabel(item, view)}
								</span>
							</DropdownMenuSubTrigger>
							<DropdownMenuSubContent className="min-w-36">
								<DropdownMenuRadioGroup
									value={view[item.field]}
									onValueChange={(value) => onViewChange(setField(item, value, view))}
								>
									{item.choices.map((choice) => (
										<DropdownMenuRadioItem key={choice.value} value={choice.value}>
											{choice.label}
										</DropdownMenuRadioItem>
									))}
								</DropdownMenuRadioGroup>
							</DropdownMenuSubContent>
						</DropdownMenuSub>
					</div>
				))}
				<DropdownMenuSeparator />
				<DropdownMenuItem
					disabled={isDefaultView(view)}
					onClick={() => onViewChange(defaultRecentsView)}
				>
					Reset filters
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const rowClass =
	"flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-base outline-none active:bg-accent focus-visible:ring-2 focus-visible:ring-ring";

function FilterSheet({ view, onViewChange }: Props) {
	const [open, setOpen] = useState(false);
	const [page, setPage] = useState<keyof RecentsView | null>(null);
	const item = fields.find((candidate) => candidate.field === page);

	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					setPage(null);
				}
			}}
			side="bottom"
		>
			<DrawerTrigger render={<Trigger filtered={!isDefaultView(view)} />} />
			<DrawerContent className="px-2 pb-3">
				<DrawerTitle className="sr-only">{item ? item.label : "Filter recents"}</DrawerTitle>
				{item ? (
					<div role="group" aria-label={item.label}>
						<button
							type="button"
							className={`${rowClass} text-muted-foreground`}
							onClick={() => setPage(null)}
						>
							<ArrowLeftIcon aria-hidden="true" className="size-4" />
							{item.label}
						</button>
						{item.choices.map((choice) => {
							const selected = choice.value === view[item.field];
							return (
								<button
									key={choice.value}
									type="button"
									role="menuitemradio"
									aria-checked={selected}
									className={rowClass}
									onClick={() => {
										onViewChange(setField(item, choice.value, view));
										setPage(null);
									}}
								>
									{choice.label}
									{selected && (
										<CheckIcon aria-hidden="true" className="ml-auto size-4 text-link" />
									)}
								</button>
							);
						})}
					</div>
				) : (
					<div role="menu" aria-label="Filter recents">
						{fields.map((entry) => (
							<div key={entry.field}>
								{entry.field === dividerBefore && <div className="mx-3 my-1 h-px bg-border" />}
								<button
									type="button"
									role="menuitem"
									className={rowClass}
									onClick={() => setPage(entry.field)}
								>
									{entry.label}
									<span className="ml-auto text-muted-foreground">{currentLabel(entry, view)}</span>
									<ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
								</button>
							</div>
						))}
						<div className="mx-3 my-1 h-px bg-border" />
						<button
							type="button"
							role="menuitem"
							className={`${rowClass} disabled:opacity-50`}
							disabled={isDefaultView(view)}
							onClick={() => onViewChange(defaultRecentsView)}
						>
							Reset filters
						</button>
					</div>
				)}
			</DrawerContent>
		</Drawer>
	);
}

export function RecentsFilter(props: Props) {
	return useIsMobile() ? <FilterSheet {...props} /> : <FilterDropdown {...props} />;
}
