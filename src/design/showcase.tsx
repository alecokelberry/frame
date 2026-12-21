// The component half of /design: every component in each of its states. Hover, press and
// focus are shown still with data-force (see the variants in src/index.css); the rest are real.
import { useId, useState } from "react";
import {
	BellIcon,
	InboxIcon,
	InfoIcon,
	MoreHorizontalIcon,
	PlusIcon,
	SendIcon,
	Trash2Icon,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar";
import { PriorityIcon } from "@/components/priority-icon";
import { CharactersLeft } from "@/components/characters-left";
import { StateScreen } from "@/components/state-screen";
import { StatusIcon } from "@/components/status-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast, Toaster } from "@/components/ui/toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { Specimen } from "./specimen";

const forced = ["Default", "Hover", "Pressed", "Focus"] as const;
const force: Record<(typeof forced)[number], string | undefined> = {
	Default: undefined,
	Hover: "hover",
	Pressed: "hover active",
	Focus: "focus",
};
const variants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;

function StateLabel({ children }: { children: React.ReactNode }) {
	return <span className="text-xs text-muted-foreground">{children}</span>;
}

function Buttons() {
	return (
		<Specimen title="Button" wide>
			<div
				className="-mx-5 overflow-x-auto px-5"
				tabIndex={0}
				role="region"
				aria-label="Button states"
			>
				<table className="text-left">
					<thead>
						<tr>
							<th scope="col" className="sr-only">
								Variant
							</th>
							{[...forced, "Disabled", "Loading"].map((state) => (
								<th key={state} scope="col" className="px-2 pb-2 font-normal">
									<StateLabel>{state}</StateLabel>
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{variants.map((variant) => (
							<tr key={variant}>
								<th scope="row" className="pr-3 font-normal">
									<StateLabel>{variant}</StateLabel>
								</th>
								{forced.map((state) => (
									<td key={state} className="p-2">
										<Button variant={variant} data-force={force[state]} tabIndex={-1}>
											Continue
										</Button>
									</td>
								))}
								<td className="p-2">
									<Button variant={variant} disabled>
										Continue
									</Button>
								</td>
								<td className="p-2">
									<Button variant={variant} loading>
										Saving
									</Button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<div className="mt-6 flex flex-wrap items-center gap-3">
				<StateLabel>Sizes</StateLabel>
				<Button size="xs">Extra small</Button>
				<Button size="sm">Small</Button>
				<Button>Default</Button>
				<Button size="lg">
					<SendIcon data-icon="inline-start" />
					Large
				</Button>
				<Button size="icon-sm" variant="outline" aria-label="Add">
					<PlusIcon />
				</Button>
				<Button size="icon" variant="ghost" aria-label="Notifications">
					<BellIcon />
				</Button>
				<Button size="icon-lg" aria-label="Send">
					<SendIcon />
				</Button>
			</div>
		</Specimen>
	);
}

function Field({
	label,
	hint,
	error,
	children,
}: {
	label: string;
	hint?: string;
	error?: string;
	children: (ids: { id: string; describedBy?: string }) => React.ReactNode;
}) {
	const id = useId();
	const noteId = `${id}-note`;
	const note = error ?? hint;
	return (
		<div className="grid gap-1.5">
			<Label htmlFor={id}>{label}</Label>
			{children({ id, describedBy: note ? noteId : undefined })}
			{note && (
				<p
					id={noteId}
					className={error ? "text-xs text-destructive" : "text-xs text-muted-foreground"}
				>
					{note}
				</p>
			)}
		</div>
	);
}

function Inputs() {
	return (
		<Specimen title="Input and textarea" wide>
			<div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
				<Field label="Default" hint="Placeholder in the subtle text color.">
					{({ id, describedBy }) => (
						<Input id={id} aria-describedby={describedBy} placeholder="Project name" />
					)}
				</Field>
				<Field label="Hover">
					{({ id }) => <Input id={id} data-force="hover" defaultValue="Q3 vendor review" />}
				</Field>
				<Field label="Focus">
					{({ id }) => <Input id={id} data-force="focus" defaultValue="Q3 vendor review" />}
				</Field>
				<Field label="Disabled">
					{({ id }) => <Input id={id} disabled defaultValue="Locked by Sam" />}
				</Field>
				<Field label="Error" error="Use 3 or more characters.">
					{({ id, describedBy }) => (
						<Input id={id} aria-invalid aria-describedby={describedBy} defaultValue="Q3" />
					)}
				</Field>
				<Field label="Textarea">
					{({ id }) => <Textarea id={id} placeholder="Add a note for the team…" />}
				</Field>
			</div>
		</Specimen>
	);
}

const teams = [
	{ value: "design", label: "Design" },
	{ value: "ops", label: "Operations" },
	{ value: "people", label: "People" },
];

function Selects() {
	return (
		<Specimen title="Select">
			<div className="grid gap-5">
				<Field label="Team">
					{({ id }) => (
						<Select defaultValue="design" items={teams}>
							<SelectTrigger id={id} className="w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{teams.map((team) => (
									<SelectItem key={team.value} value={team.value}>
										{team.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
				</Field>
				<Field label="Disabled">
					{({ id }) => (
						<Select disabled items={teams}>
							<SelectTrigger id={id} className="w-full">
								<SelectValue placeholder="Choose a team" />
							</SelectTrigger>
							<SelectContent>
								{teams.map((team) => (
									<SelectItem key={team.value} value={team.value}>
										{team.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
				</Field>
			</div>
		</Specimen>
	);
}

function Toggles() {
	const [notify, setNotify] = useState(true);
	return (
		<Specimen title="Checkbox and switch">
			<div className="grid grid-cols-2 gap-x-6 gap-y-4">
				{[
					{ label: "Off", props: {} },
					{ label: "On", props: { defaultChecked: true } },
					{ label: "Focus", props: { "data-force": "focus" } },
					{
						label: "Disabled",
						props: { disabled: true, defaultChecked: true },
					},
					{ label: "Error", props: { "aria-invalid": true } },
				].map((row) => (
					<Label key={row.label}>
						<Checkbox {...row.props} />
						{row.label}
					</Label>
				))}
			</div>
			<div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4">
				<Label>
					<Switch checked={notify} onCheckedChange={setNotify} />
					Notify me
				</Label>
				<Label>
					<Switch />
					Off
				</Label>
				<Label>
					<Switch defaultChecked data-force="focus" />
					Focus
				</Label>
				<Label>
					<Switch disabled />
					Disabled
				</Label>
			</div>
		</Specimen>
	);
}

function FieldLimit() {
	return (
		<Specimen title="Nearly full field">
			<CharactersLeft value={"a".repeat(108)} max={120} />
			<CharactersLeft value={"a".repeat(119)} max={120} />
			<CharactersLeft value={"a".repeat(120)} max={120} />
		</Specimen>
	);
}

function TabsSpecimen() {
	return (
		<Specimen title="Tabs">
			<Tabs defaultValue="overview">
				<TabsList>
					<TabsTrigger value="overview">Overview</TabsTrigger>
					<TabsTrigger value="activity">Activity</TabsTrigger>
					<TabsTrigger value="files" disabled>
						Files
					</TabsTrigger>
				</TabsList>
				<TabsContent value="overview">
					<p className="text-muted-foreground">Selected tabs sit on a raised chip.</p>
				</TabsContent>
				<TabsContent value="activity">
					<p className="text-muted-foreground">Three updates this week.</p>
				</TabsContent>
			</Tabs>
			<Tabs defaultValue="all" className="mt-6">
				<TabsList variant="line">
					<TabsTrigger value="all">All</TabsTrigger>
					<TabsTrigger value="mine">Mine</TabsTrigger>
					<TabsTrigger value="shared">Shared</TabsTrigger>
				</TabsList>
				<TabsContent value="all">
					<p className="text-muted-foreground">The line variant underlines in gold.</p>
				</TabsContent>
				<TabsContent value="mine">
					<p className="text-muted-foreground">Two projects.</p>
				</TabsContent>
				<TabsContent value="shared">
					<p className="text-muted-foreground">Five projects.</p>
				</TabsContent>
			</Tabs>
			<Tabs defaultValue="open" className="mt-6">
				<TabsList variant="segmented" aria-label="Segmented">
					<TabsTrigger value="open">Open</TabsTrigger>
					<TabsTrigger value="closed">Closed</TabsTrigger>
					<TabsIndicator />
				</TabsList>
				<TabsContent value="open">
					<p className="text-muted-foreground">One marker slides to the selected tab.</p>
				</TabsContent>
				<TabsContent value="closed">
					<p className="text-muted-foreground">Nothing closed yet.</p>
				</TabsContent>
			</Tabs>
		</Specimen>
	);
}

function IssueMarks() {
	return (
		<Specimen title="Issue status and priority">
			<div className="flex flex-wrap items-center gap-4">
				{(
					[
						["open", "Open"],
						["in_progress", "In progress"],
						["done", "Done"],
					] as const
				).map(([status, label]) => (
					<span key={status} className="flex items-center gap-1.5">
						<StatusIcon status={status} />
						<StateLabel>{label}</StateLabel>
					</span>
				))}
				{(["low", "medium", "high"] as const).map((priority) => (
					<span key={priority} className="flex items-center gap-1.5">
						<PriorityIcon priority={priority} />
						<StateLabel>{priority}</StateLabel>
					</span>
				))}
			</div>
		</Specimen>
	);
}

function StateScreens() {
	return (
		<Specimen title="Empty and error screens">
			<StateScreen
				icon={InboxIcon}
				title="No issues yet"
				description="Create one to get started."
				className="mt-0"
			>
				<Button>New issue</Button>
			</StateScreen>
		</Specimen>
	);
}

function Badges() {
	return (
		<Specimen title="Badge">
			<div className="flex flex-wrap gap-2">
				<Badge>Gold</Badge>
				<Badge variant="secondary">Draft</Badge>
				<Badge variant="outline">Internal</Badge>
				<Badge variant="success">On track</Badge>
				<Badge variant="warning">At risk</Badge>
				<Badge variant="destructive">Blocked</Badge>
				<Badge variant="info">New</Badge>
			</div>
		</Specimen>
	);
}

function Avatars() {
	return (
		<Specimen title="Avatar">
			<div className="flex flex-wrap items-center gap-4">
				<Avatar size="sm">
					<AvatarFallback>SR</AvatarFallback>
				</Avatar>
				<Avatar>
					<AvatarFallback>JL</AvatarFallback>
				</Avatar>
				<Avatar size="lg">
					<AvatarFallback>MK</AvatarFallback>
				</Avatar>
				<AvatarGroup>
					<Avatar>
						<AvatarFallback>AO</AvatarFallback>
					</Avatar>
					<Avatar>
						<AvatarFallback>TB</AvatarFallback>
					</Avatar>
					<AvatarGroupCount>+4</AvatarGroupCount>
				</AvatarGroup>
			</div>
		</Specimen>
	);
}

function Skeletons() {
	return (
		<Specimen title="Skeleton">
			<div className="flex items-center gap-3" aria-hidden="true">
				<Skeleton className="size-10 rounded-full" />
				<div className="grid flex-1 gap-2">
					<Skeleton className="h-4 w-3/5" />
					<Skeleton className="h-3 w-2/5" />
				</div>
			</div>
			<p className="mt-3 text-xs text-muted-foreground">
				Pulses gently, and holds still with Reduce Motion on.
			</p>
		</Specimen>
	);
}

function CardSpecimen() {
	return (
		<Specimen title="Card">
			<Card size="sm" className="bg-background">
				<CardHeader>
					<CardTitle>Office move plan</CardTitle>
					<CardDescription>Updated 2 hours ago by Jo</CardDescription>
					<CardAction>
						<Badge variant="warning">At risk</Badge>
					</CardAction>
				</CardHeader>
				<CardContent className="text-muted-foreground">
					Movers booked for the 14th. Waiting on the new lease.
				</CardContent>
				<CardFooter className="justify-end gap-2">
					<Button variant="ghost" size="sm">
						Dismiss
					</Button>
					<Button size="sm">Open</Button>
				</CardFooter>
			</Card>
		</Specimen>
	);
}

function Overlays() {
	return (
		<Specimen title="Dialog, menu, tooltip and toast" wide>
			<div className="flex flex-wrap items-center gap-3">
				<Dialog>
					<DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Archive this project?</DialogTitle>
							<DialogDescription>
								It leaves everyone’s sidebar. You can restore it from Settings for 30 days.
							</DialogDescription>
						</DialogHeader>
						<DialogFooter>
							<DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
							<DialogClose render={<Button />}>Archive</DialogClose>
						</DialogFooter>
					</DialogContent>
				</Dialog>

				<DropdownMenu>
					<DropdownMenuTrigger render={<Button variant="outline" />}>
						<MoreHorizontalIcon data-icon="inline-start" />
						Open menu
					</DropdownMenuTrigger>
					<DropdownMenuContent className="w-52">
						<DropdownMenuGroup>
							<DropdownMenuLabel>Project</DropdownMenuLabel>
							<DropdownMenuItem>
								Rename
								<DropdownMenuShortcut>⌘R</DropdownMenuShortcut>
							</DropdownMenuItem>
							<DropdownMenuItem>Duplicate</DropdownMenuItem>
							<DropdownMenuItem disabled>Move to team</DropdownMenuItem>
						</DropdownMenuGroup>
						<DropdownMenuSeparator />
						<DropdownMenuItem variant="destructive">
							<Trash2Icon />
							Delete
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>

				<Tooltip toggleable>
					<TooltipTrigger render={<Button variant="ghost" size="icon" aria-label="About drafts" />}>
						<InfoIcon />
					</TooltipTrigger>
					<TooltipContent>Drafts are only visible to you.</TooltipContent>
				</Tooltip>

				<Button variant="secondary" onClick={() => toast.success("Changes saved")}>
					Success toast
				</Button>
				<Button
					variant="secondary"
					onClick={() =>
						toast.error("Couldn’t save changes", {
							description: "Check your connection.",
						})
					}
				>
					Error toast
				</Button>
			</div>
		</Specimen>
	);
}

export function Showcase() {
	return (
		<Toaster>
			<div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
				<Buttons />
				<Inputs />
				<Selects />
				<Toggles />
				<FieldLimit />
				<TabsSpecimen />
				<IssueMarks />
				<StateScreens />
				<Badges />
				<CardSpecimen />
				<Avatars />
				<Skeletons />
				<Overlays />
			</div>
		</Toaster>
	);
}
