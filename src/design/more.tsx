// The rest of /design: every other component, grouped the way the app uses them. Real content,
// no lorem ipsum; the awkward cases (long text, empty, error, loading) sit next to each component.
import { Fragment, useState } from "react";
import {
	BellIcon,
	CheckIcon,
	FileTextIcon,
	FolderIcon,
	InboxIcon,
	SearchIcon,
	TerminalIcon,
	XIcon,
} from "lucide-react";
import { todayDate } from "@ui-sdk/react/date";
import type { CalendarValue } from "@ui-sdk/react/calendar";

import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import {
	Attachment,
	AttachmentAction,
	AttachmentActions,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
} from "@/components/ui/attachment";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
	Breadcrumb,
	BreadcrumbEllipsis,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Bubble, BubbleContent, BubbleGroup } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { Calendar } from "@/components/ui/calendar";
import {
	Carousel,
	CarouselContent,
	CarouselItem,
	CarouselNext,
	CarouselPrevious,
} from "@/components/ui/carousel";
import {
	CodeBlock,
	CodeBlockActions,
	CodeBlockContent,
	CodeBlockCopyButton,
	CodeBlockHeader,
	CodeBlockTitle,
} from "@/components/ui/code-block";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from "@/components/ui/combobox";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandShortcut,
} from "@/components/ui/command";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "@/components/ui/field";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Input } from "@/components/ui/input";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	InputGroupText,
} from "@/components/ui/input-group";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSeparator,
	InputOTPSlot,
} from "@/components/ui/input-otp";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemSeparator,
	ItemTitle,
} from "@/components/ui/item";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarShortcut,
	MenubarTrigger,
} from "@/components/ui/menubar";
import { Message, MessageAvatar, MessageContent, MessageFooter } from "@/components/ui/message";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
	Pagination,
	PaginationContent,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationNext,
	PaginationPrevious,
} from "@/components/ui/pagination";
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverHeader,
	PopoverTitle,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import {
	Table,
	TableBody,
	TableCaption,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
	Trace,
	TraceCollapsible,
	TraceCollapsibleContent,
	TraceCollapsibleTrigger,
	TraceIcon,
	TraceLine,
	TraceTitle,
} from "@/components/ui/trace";
import { Specimen } from "./specimen";

const statuses = ["Planned", "In progress", "Done"];

export function MoreInputs() {
	const [date, setDate] = useState<CalendarValue>(todayDate());
	return (
		<>
			<Specimen title="Field group (form)">
				<FieldSet>
					<FieldLegend>Project details</FieldLegend>
					<FieldGroup>
						<Field>
							<FieldLabel htmlFor="more-name">Name</FieldLabel>
							<Input id="more-name" defaultValue="Kitchen remodel" />
							<FieldDescription>Shown in the sidebar and on every report.</FieldDescription>
						</Field>
						<Field data-invalid>
							<FieldLabel htmlFor="more-budget">Budget</FieldLabel>
							<Input id="more-budget" aria-invalid defaultValue="twelve" />
							<FieldError>Enter a number, like 12000.</FieldError>
						</Field>
						<Field orientation="horizontal" data-disabled>
							<RadioGroup defaultValue="planned" disabled aria-label="Status">
								{statuses.slice(0, 2).map((status) => (
									<Field key={status} orientation="horizontal" data-disabled>
										<RadioGroupItem value={status.toLowerCase()} id={`more-${status}`} />
										<FieldLabel htmlFor={`more-${status}`}>{status}</FieldLabel>
									</Field>
								))}
							</RadioGroup>
						</Field>
					</FieldGroup>
				</FieldSet>
			</Specimen>
			<Specimen title="Input group">
				<div className="flex flex-col gap-3">
					<InputGroup>
						<InputGroupAddon>
							<SearchIcon />
						</InputGroupAddon>
						<InputGroupInput placeholder="Search projects" aria-label="Search projects" />
						<InputGroupAddon align="inline-end">
							<InputGroupText>12 results</InputGroupText>
						</InputGroupAddon>
					</InputGroup>
					<InputGroup>
						<InputGroupInput defaultValue="frame.alecokelberry.workers.dev" aria-label="Address" />
						<InputGroupAddon align="inline-end">
							<InputGroupButton size="xs">Copy</InputGroupButton>
						</InputGroupAddon>
					</InputGroup>
					<ButtonGroup aria-label="View">
						<Button variant="outline">List</Button>
						<ButtonGroupSeparator />
						<Button variant="outline">Board</Button>
						<ButtonGroupSeparator />
						<Button variant="outline">Timeline</Button>
					</ButtonGroup>
				</div>
			</Specimen>
			<Specimen title="Choice controls">
				<div className="flex flex-col gap-4">
					<RadioGroup defaultValue="in-progress" aria-label="Status">
						{statuses.map((status) => (
							<Field key={status} orientation="horizontal">
								<RadioGroupItem
									value={status.toLowerCase().replace(" ", "-")}
									id={`radio-${status}`}
								/>
								<FieldLabel htmlFor={`radio-${status}`}>{status}</FieldLabel>
							</Field>
						))}
					</RadioGroup>
					<Slider defaultValue={[40]} thumbLabels={["Progress"]} />
					<Slider defaultValue={[20, 80]} thumbLabels={["Minimum budget", "Maximum budget"]} />
					<ToggleGroup defaultValue={["bold"]} aria-label="Formatting" variant="outline">
						<ToggleGroupItem value="bold" aria-label="Bold">
							B
						</ToggleGroupItem>
						<ToggleGroupItem value="italic" aria-label="Italic">
							I
						</ToggleGroupItem>
					</ToggleGroup>
					<Toggle aria-label="Notify me" variant="outline">
						<BellIcon />
						Notify me
					</Toggle>
				</div>
			</Specimen>
			<Specimen title="Native select, combobox and one-time code">
				<div className="flex flex-col gap-3">
					<NativeSelect aria-label="Status" defaultValue="Planned">
						{statuses.map((status) => (
							<NativeSelectOption key={status}>{status}</NativeSelectOption>
						))}
					</NativeSelect>
					<Combobox items={statuses}>
						<ComboboxInput placeholder="Pick a status" aria-label="Status" />
						<ComboboxContent>
							<ComboboxEmpty>No status matches.</ComboboxEmpty>
							<ComboboxList>
								{(item: string) => (
									<ComboboxItem key={item} value={item}>
										{item}
									</ComboboxItem>
								)}
							</ComboboxList>
						</ComboboxContent>
					</Combobox>
					<InputOTP maxLength={6} aria-label="Verification code">
						<InputOTPGroup>
							<InputOTPSlot index={0} />
							<InputOTPSlot index={1} />
							<InputOTPSlot index={2} />
						</InputOTPGroup>
						<InputOTPSeparator />
						<InputOTPGroup>
							<InputOTPSlot index={3} />
							<InputOTPSlot index={4} />
							<InputOTPSlot index={5} />
						</InputOTPGroup>
					</InputOTP>
				</div>
			</Specimen>
			<Specimen title="Calendar">
				<Calendar value={date} onValueChange={setDate} />
			</Specimen>
		</>
	);
}

export function MoreNavigation() {
	return (
		<>
			<Specimen title="Breadcrumb and pagination">
				<div className="flex flex-col gap-5">
					<Breadcrumb>
						<BreadcrumbList>
							<BreadcrumbItem>
								<BreadcrumbLink href="#navigation">Projects</BreadcrumbLink>
							</BreadcrumbItem>
							<BreadcrumbSeparator />
							<BreadcrumbItem>
								<BreadcrumbEllipsis />
							</BreadcrumbItem>
							<BreadcrumbSeparator />
							<BreadcrumbItem>
								<BreadcrumbPage>
									Kitchen remodel with a very long project name that truncates
								</BreadcrumbPage>
							</BreadcrumbItem>
						</BreadcrumbList>
					</Breadcrumb>
					<Pagination>
						<PaginationContent>
							<PaginationItem>
								<PaginationPrevious href="#navigation" />
							</PaginationItem>
							<PaginationItem>
								<PaginationLink href="#navigation">1</PaginationLink>
							</PaginationItem>
							<PaginationItem>
								<PaginationLink href="#navigation" isActive>
									2
								</PaginationLink>
							</PaginationItem>
							<PaginationItem>
								<PaginationEllipsis />
							</PaginationItem>
							<PaginationItem>
								<PaginationNext href="#navigation" />
							</PaginationItem>
						</PaginationContent>
					</Pagination>
				</div>
			</Specimen>
			<Specimen title="Menubar and navigation menu">
				<div className="flex flex-col gap-5">
					<Menubar aria-label="Project actions">
						<MenubarMenu>
							<MenubarTrigger>File</MenubarTrigger>
							<MenubarContent>
								<MenubarItem>
									New project <MenubarShortcut>⌘N</MenubarShortcut>
								</MenubarItem>
								<MenubarItem>Export</MenubarItem>
							</MenubarContent>
						</MenubarMenu>
						<MenubarMenu>
							<MenubarTrigger>View</MenubarTrigger>
							<MenubarContent>
								<MenubarItem>Compact</MenubarItem>
								<MenubarItem>Comfortable</MenubarItem>
							</MenubarContent>
						</MenubarMenu>
					</Menubar>
					<div className="pb-24">
						<NavigationMenu>
							<NavigationMenuList>
								<NavigationMenuItem>
									<NavigationMenuTrigger>Reports</NavigationMenuTrigger>
									<NavigationMenuContent>
										<ul className="grid w-56 gap-1">
											<li>
												<NavigationMenuLink href="#navigation">Weekly summary</NavigationMenuLink>
											</li>
											<li>
												<NavigationMenuLink href="#navigation">Budget</NavigationMenuLink>
											</li>
										</ul>
									</NavigationMenuContent>
								</NavigationMenuItem>
								<NavigationMenuItem>
									<NavigationMenuLink href="#navigation">Docs</NavigationMenuLink>
								</NavigationMenuItem>
							</NavigationMenuList>
						</NavigationMenu>
					</div>
				</div>
			</Specimen>
		</>
	);
}

const rows = [
	{ name: "Kitchen remodel", status: "In progress", budget: "$12,000" },
	{ name: "Garden shed", status: "Planned", budget: "$2,400" },
	{ name: "Attic insulation", status: "Done", budget: "$3,100" },
];

export function MoreData() {
	return (
		<>
			<Specimen title="Table" wide>
				<Table>
					<TableCaption>Three made-up projects.</TableCaption>
					<TableHeader>
						<TableRow>
							<TableHead>Project</TableHead>
							<TableHead>Status</TableHead>
							<TableHead className="text-right">Budget</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map((row) => (
							<TableRow key={row.name}>
								<TableCell className="font-medium">{row.name}</TableCell>
								<TableCell>
									<Badge variant="secondary">{row.status}</Badge>
								</TableCell>
								<TableCell className="text-right">{row.budget}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</Specimen>
			<Specimen title="Item list">
				<ItemGroup>
					{rows.map((row, index) => (
						<Fragment key={row.name}>
							{index > 0 && <ItemSeparator />}
							<Item>
								<ItemMedia variant="icon">
									<FolderIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>{row.name}</ItemTitle>
									<ItemDescription>{row.status}</ItemDescription>
								</ItemContent>
								<ItemActions>
									<Badge variant="outline">{row.budget}</Badge>
								</ItemActions>
							</Item>
						</Fragment>
					))}
				</ItemGroup>
			</Specimen>
			<Specimen title="Accordion and collapsible">
				<div className="flex flex-col gap-4">
					<Accordion defaultValue={["why"]}>
						<AccordionItem value="why">
							<AccordionTrigger>Why gold?</AccordionTrigger>
							<AccordionContent>
								It marks the main action, focus and where you are.
							</AccordionContent>
						</AccordionItem>
						<AccordionItem value="dark">
							<AccordionTrigger>Is there a dark theme?</AccordionTrigger>
							<AccordionContent>
								Yes, and it follows your system until you pick one.
							</AccordionContent>
						</AccordionItem>
					</Accordion>
					<Collapsible>
						<CollapsibleTrigger render={<Button variant="outline" size="sm" />}>
							Show details
						</CollapsibleTrigger>
						<CollapsibleContent className="pt-2 text-sm text-muted-foreground">
							Everything here is made-up sample data.
						</CollapsibleContent>
					</Collapsible>
				</div>
			</Specimen>
			<Specimen title="Scroll area, aspect ratio and keys">
				<div className="flex flex-col gap-4">
					<ScrollArea className="h-24 rounded-lg border border-border">
						<ul className="flex flex-col gap-1 p-3 text-sm">
							{Array.from({ length: 12 }, (_, index) => (
								<li key={index}>Task {index + 1}</li>
							))}
						</ul>
					</ScrollArea>
					<AspectRatio ratio={16 / 9} className="rounded-lg bg-muted" />
					<p className="text-sm text-muted-foreground">
						Press{" "}
						<KbdGroup>
							<Kbd>⌘</Kbd>
							<Kbd>K</Kbd>
						</KbdGroup>{" "}
						to search.
					</p>
				</div>
			</Specimen>
			<Specimen title="Carousel and resizable panels">
				<div className="flex flex-col gap-6">
					<Carousel className="mx-10" aria-label="Highlights">
						<CarouselContent>
							{["Plan", "Build", "Ship"].map((step) => (
								<CarouselItem key={step}>
									<div className="flex h-20 items-center justify-center rounded-lg bg-muted text-sm">
										{step}
									</div>
								</CarouselItem>
							))}
						</CarouselContent>
						<CarouselPrevious />
						<CarouselNext />
					</Carousel>
					<ResizablePanelGroup
						orientation="horizontal"
						className="h-24 rounded-lg border border-border"
					>
						<ResizablePanel defaultSize="40%" className="p-3 text-sm">
							List
						</ResizablePanel>
						<ResizableHandle withHandle />
						<ResizablePanel defaultSize="60%" className="p-3 text-sm">
							Detail
						</ResizablePanel>
					</ResizablePanelGroup>
				</div>
			</Specimen>
		</>
	);
}

export function MoreFeedback() {
	return (
		<>
			<Specimen title="Alert">
				<div className="flex flex-col gap-3">
					<Alert>
						<CheckIcon />
						<AlertTitle>Saved</AlertTitle>
						<AlertDescription>Your changes are in.</AlertDescription>
					</Alert>
					<Alert variant="destructive">
						<XIcon />
						<AlertTitle>Couldn’t save</AlertTitle>
						<AlertDescription>Check your connection and try again.</AlertDescription>
					</Alert>
				</div>
			</Specimen>
			<Specimen title="Progress, spinner and empty">
				<div className="flex flex-col gap-5">
					<Progress value={62}>
						<ProgressLabel>Upload</ProgressLabel>
						<ProgressValue />
					</Progress>
					<div className="flex items-center gap-2 text-sm text-muted-foreground">
						<Spinner /> Loading projects
					</div>
					<Empty className="border border-dashed border-border">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<InboxIcon />
							</EmptyMedia>
							<EmptyTitle>No projects yet</EmptyTitle>
							<EmptyDescription>Projects you create show up here.</EmptyDescription>
						</EmptyHeader>
						<EmptyContent>
							<Button size="sm">New project</Button>
						</EmptyContent>
					</Empty>
				</div>
			</Specimen>
		</>
	);
}

export function MoreOverlays() {
	return (
		<>
			<Specimen title="Alert dialog, drawer and popover">
				<div className="flex flex-wrap gap-2">
					<AlertDialog>
						<AlertDialogTrigger render={<Button variant="destructive" />}>
							Delete project
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Delete this project?</AlertDialogTitle>
								<AlertDialogDescription>This can’t be undone.</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>Keep it</AlertDialogCancel>
								<AlertDialogAction>Delete</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
					<Drawer>
						<DrawerTrigger render={<Button variant="outline" />}>Open drawer</DrawerTrigger>
						<DrawerContent>
							<DrawerHeader>
								<DrawerTitle>Filters</DrawerTitle>
								<DrawerDescription>Narrow the list.</DrawerDescription>
							</DrawerHeader>
							<DrawerFooter>
								<DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
							</DrawerFooter>
						</DrawerContent>
					</Drawer>
					<Popover>
						<PopoverTrigger render={<Button variant="outline" />}>Popover</PopoverTrigger>
						<PopoverContent>
							<PopoverHeader>
								<PopoverTitle>Dimensions</PopoverTitle>
								<PopoverDescription>Set the size of the layer.</PopoverDescription>
							</PopoverHeader>
						</PopoverContent>
					</Popover>
					<HoverCard>
						<HoverCardTrigger render={<Button variant="link" />}>@dev</HoverCardTrigger>
						<HoverCardContent>
							<div className="flex items-center gap-3">
								<Avatar>
									<AvatarFallback>DV</AvatarFallback>
								</Avatar>
								<div className="text-sm">
									<p className="font-medium">dev@frame.test</p>
									<p className="text-muted-foreground">Made-up teammate</p>
								</div>
							</div>
						</HoverCardContent>
					</HoverCard>
				</div>
			</Specimen>
			<Specimen title="Command and context menu">
				<div className="flex flex-col gap-4">
					<Command className="rounded-lg border border-border">
						<CommandInput placeholder="Type a command" />
						<CommandEmpty>No results.</CommandEmpty>
						<CommandList>
							<CommandGroup heading="Go to">
								<CommandItem>
									Projects <CommandShortcut>G P</CommandShortcut>
								</CommandItem>
								<CommandItem>
									Design system <CommandShortcut>G D</CommandShortcut>
								</CommandItem>
							</CommandGroup>
						</CommandList>
					</Command>
					<ContextMenu>
						<ContextMenuTrigger className="flex h-16 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
							Right-click or long-press here
						</ContextMenuTrigger>
						<ContextMenuContent>
							<ContextMenuItem>Rename</ContextMenuItem>
							<ContextMenuItem>Duplicate</ContextMenuItem>
						</ContextMenuContent>
					</ContextMenu>
				</div>
			</Specimen>
		</>
	);
}

const snippet = `pnpm run check
pnpm test`;

export function MoreConversation() {
	return (
		<>
			<Specimen title="Messages and bubbles">
				<div className="flex flex-col gap-3">
					<Message align="end">
						<MessageContent>
							<BubbleGroup>
								<Bubble>
									<BubbleContent>Can you check the budget?</BubbleContent>
								</Bubble>
							</BubbleGroup>
						</MessageContent>
					</Message>
					<Message>
						<MessageAvatar>
							<Avatar>
								<AvatarFallback>FR</AvatarFallback>
							</Avatar>
						</MessageAvatar>
						<MessageContent>
							<Bubble variant="secondary">
								<BubbleContent>It’s $12,000, with $2,400 left.</BubbleContent>
							</Bubble>
							<MessageFooter>Just now</MessageFooter>
						</MessageContent>
					</Message>
					<Marker>
						<MarkerIcon>
							<CheckIcon />
						</MarkerIcon>
						<MarkerContent>Read 4 projects</MarkerContent>
					</Marker>
				</div>
			</Specimen>
			<Specimen title="Trace, attachment and code">
				<div className="flex flex-col gap-4">
					<Trace>
						<TraceCollapsible>
							<TraceCollapsibleTrigger>
								<TraceLine>
									<TraceIcon>
										<TerminalIcon />
									</TraceIcon>
									<TraceTitle>Ran the checks</TraceTitle>
								</TraceLine>
							</TraceCollapsibleTrigger>
							<TraceCollapsibleContent>All 436 tests passed.</TraceCollapsibleContent>
						</TraceCollapsible>
					</Trace>
					<Attachment>
						<AttachmentMedia>
							<FileTextIcon />
						</AttachmentMedia>
						<AttachmentContent>
							<AttachmentTitle>budget.pdf</AttachmentTitle>
							<AttachmentDescription>PDF · 2.4 MB</AttachmentDescription>
						</AttachmentContent>
						<AttachmentActions>
							<AttachmentAction aria-label="Remove budget.pdf">
								<XIcon />
							</AttachmentAction>
						</AttachmentActions>
					</Attachment>
					<CodeBlock>
						<CodeBlockHeader>
							<CodeBlockTitle>Terminal</CodeBlockTitle>
							<CodeBlockActions>
								<CodeBlockCopyButton value={snippet} />
							</CodeBlockActions>
						</CodeBlockHeader>
						<CodeBlockContent>{snippet}</CodeBlockContent>
					</CodeBlock>
				</div>
			</Specimen>
		</>
	);
}
