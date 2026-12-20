// /design: Frame's living style guide. Tokens, contrast and components render from the same
// CSS and components the app uses, in whichever theme the menu picks.
import { ArrowLeftIcon } from "lucide-react";

import { FrameMark } from "@/components/frame-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
	Colors,
	ContrastTable,
	LayersAndBreakpoints,
	Motion,
	Section,
	Shape,
	TokenReference,
	Typography,
} from "./foundations";
import {
	MoreConversation,
	MoreData,
	MoreFeedback,
	MoreInputs,
	MoreNavigation,
	MoreOverlays,
} from "./more";
import { Showcase } from "./showcase";

const sections = [
	{ id: "color", label: "Color" },
	{ id: "tokens", label: "Tokens" },
	{ id: "contrast", label: "Contrast" },
	{ id: "type", label: "Type" },
	{ id: "shape", label: "Shape" },
	{ id: "motion", label: "Motion" },
	{ id: "layers", label: "Layers" },
	{ id: "components", label: "Components" },
	{ id: "inputs", label: "Inputs" },
	{ id: "navigation", label: "Navigation" },
	{ id: "data", label: "Data" },
	{ id: "feedback", label: "Feedback" },
	{ id: "overlays", label: "Overlays" },
	{ id: "conversation", label: "Conversation" },
	{ id: "shell", label: "Shell" },
];

const groups = [
	{
		id: "inputs",
		title: "Inputs",
		description: "Forms use Field, so labels, hints and errors are wired for you.",
		children: <MoreInputs />,
	},
	{
		id: "navigation",
		title: "Navigation",
		description: "Ways to move around and between pages.",
		children: <MoreNavigation />,
	},
	{
		id: "data",
		title: "Data display",
		description: "Tables, lists and containers, with the awkward cases beside them.",
		children: <MoreData />,
	},
	{
		id: "feedback",
		title: "Feedback",
		description: "Say what happened, what is loading and what is empty.",
		children: <MoreFeedback />,
	},
	{
		id: "overlays",
		title: "Overlays",
		description: "Each one opens from a real trigger. They render in the top layer.",
		children: <MoreOverlays />,
	},
	{
		id: "conversation",
		title: "Conversation",
		description: "Messages, traces and attachments for agent surfaces.",
		children: <MoreConversation />,
	},
];

export function StyleGuide() {
	return (
		<div className="min-h-dvh">
			<header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-sm">
				<div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 md:px-8">
					<a
						href="/"
						className="flex items-center gap-2 font-heading text-lg font-medium tracking-tight"
					>
						<FrameMark className="size-5 text-primary-active" />
						Frame
					</a>
					<span className="text-muted-foreground" aria-hidden="true">
						/
					</span>
					<span className="text-sm text-muted-foreground">Design system</span>
					<div className="ml-auto">
						<ThemeToggle />
					</div>
				</div>
				<nav aria-label="Sections" className="mx-auto max-w-6xl overflow-x-auto px-4 md:px-8">
					<ul className="flex gap-1 pb-2">
						{sections.map((section) => (
							<li key={section.id}>
								<a
									href={`#${section.id}`}
									className="inline-flex h-(--control-sm) items-center rounded-full px-3 text-sm whitespace-nowrap text-muted-foreground transition-colors duration-(--duration-fast) outline-hidden hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
								>
									{section.label}
								</a>
							</li>
						))}
					</ul>
				</nav>
			</header>

			<main className="mx-auto max-w-6xl px-4 pb-24 md:px-8">
				<div className="border-b border-border pt-14 pb-12 md:pt-20">
					<p className="text-eyebrow text-link font-semibold uppercase">Design system</p>
					<h1 className="md:text-display mt-3 max-w-3xl font-heading text-4xl font-normal tracking-tight text-balance">
						Gold on warm neutrals
					</h1>
					<p className="mt-4 max-w-2xl text-lg text-pretty text-muted-foreground">
						Quiet surfaces, a serif voice and one accent. Gold marks the main action, focus and
						where you are. It is never body text on white, and every pair here passes WCAG AA.
					</p>
				</div>

				<Section
					id="color"
					eyebrow="Foundations"
					title="Color"
					description="Primitives are raw ramps. Components only use semantic tokens, which each theme maps to a primitive."
				>
					<Colors />
				</Section>

				<Section
					id="tokens"
					eyebrow="Foundations"
					title="Tokens"
					description="Every semantic token, what it is for and what it is in this theme. A test fails if one is missing here. The same tokens are exported for design tools in tokens/frame.tokens.json."
				>
					<TokenReference />
				</Section>

				<Section
					id="contrast"
					eyebrow="Foundations"
					title="Contrast"
					description="Text needs 4.5:1 and control edges and focus rings 3:1. Computed live from this page's CSS; a test checks the same pairs in both themes."
				>
					<ContrastTable />
				</Section>

				<Section id="type" eyebrow="Foundations" title="Type">
					<Typography />
				</Section>

				<Section id="shape" eyebrow="Foundations" title="Shape and depth">
					<Shape />
				</Section>

				<Section id="motion" eyebrow="Foundations" title="Motion">
					<Motion />
				</Section>

				<Section
					id="layers"
					eyebrow="Foundations"
					title="Layers and breakpoints"
					description="Popups, dialogs and toasts use the browser's top layer, so z-index only orders the page itself."
				>
					<LayersAndBreakpoints />
				</Section>

				<Section
					id="components"
					eyebrow="Components"
					title="Every component, every state"
					description="Hover, pressed and focus are pinned for comparison. Hover only applies where a pointer can hover, so taps never leave a stuck highlight."
				>
					<Showcase />
				</Section>

				{groups.map((group) => (
					<Section
						key={group.id}
						id={group.id}
						eyebrow="Components"
						title={group.title}
						description={group.description}
					>
						<div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
							{group.children}
						</div>
					</Section>
				))}

				<Section
					id="shell"
					eyebrow="Layout"
					title="Shell"
					description="A collapsible sidebar, a quiet top bar and a centered column, like claude.ai. On phones the sidebar becomes a drawer."
				>
					<Button render={<a href="/" />} variant="outline">
						<ArrowLeftIcon data-icon="inline-start" />
						Open the app
					</Button>
				</Section>
			</main>
		</div>
	);
}
