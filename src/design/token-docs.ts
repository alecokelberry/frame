// What each semantic token is for. token-docs.test.ts fails when a token in src/index.css has no
// entry here (or the reverse), so the /design reference can't drift from the CSS.
export type TokenDoc = { group: string; use: string };

export const tokenDocs: Record<string, TokenDoc> = {
	background: { group: "Surface", use: "The page behind everything." },
	foreground: { group: "Text", use: "Body text and icons on the page." },
	card: { group: "Surface", use: "Cards and other raised panels." },
	"card-foreground": { group: "Text", use: "Text on a card." },
	popover: { group: "Surface", use: "Menus, popovers and dialogs." },
	"popover-foreground": { group: "Text", use: "Text in a popover." },
	muted: { group: "Surface", use: "Quiet bands, table headers and skeleton-like fills." },
	"muted-foreground": { group: "Text", use: "Secondary text and captions." },
	"subtle-foreground": {
		group: "Text",
		use: "Tertiary text, such as timestamps. Large text only.",
	},
	accent: { group: "Surface", use: "Hover wash on rows, menu items and ghost buttons." },
	"accent-foreground": { group: "Text", use: "Text on an accent wash." },
	selected: { group: "Surface", use: "Pressed and selected rows, items and tabs." },
	secondary: { group: "Surface", use: "Secondary buttons and chips." },
	"secondary-foreground": { group: "Text", use: "Text on a secondary button." },
	border: { group: "Line", use: "Hairlines between sections and around cards." },
	input: { group: "Line", use: "The edge of an empty form control. Passes 3:1 against the page." },
	primary: { group: "Action", use: "The main action, one per group. Gold." },
	"primary-hover": { group: "Action", use: "The main action while hovered." },
	"primary-active": { group: "Action", use: "The main action while pressed, and the brand mark." },
	"primary-foreground": { group: "Text", use: "Text on the main action." },
	link: { group: "Action", use: "Links and small gold text, darkened to pass 4.5:1." },
	ring: { group: "Line", use: "The focus outline. Passes 3:1 on every surface." },
	destructive: { group: "Status", use: "Errors and destructive actions." },
	"destructive-soft": { group: "Status", use: "A quiet fill behind an error." },
	success: { group: "Status", use: "Done and healthy." },
	"success-soft": { group: "Status", use: "A quiet fill behind a success." },
	warning: { group: "Status", use: "Needs attention soon." },
	"warning-soft": { group: "Status", use: "A quiet fill behind a warning." },
	info: { group: "Status", use: "Neutral notices." },
	"info-soft": { group: "Status", use: "A quiet fill behind a notice." },
	sidebar: { group: "Shell", use: "The sidebar surface." },
	"sidebar-foreground": { group: "Shell", use: "Text in the sidebar." },
	"sidebar-accent": { group: "Shell", use: "Hover and current item in the sidebar." },
	"sidebar-accent-foreground": { group: "Shell", use: "Text on the sidebar's hover wash." },
	"sidebar-border": { group: "Shell", use: "The sidebar's edge." },
	field: { group: "Component", use: "The fill of inputs, selects and text areas." },
	"field-disabled": { group: "Component", use: "The fill of a disabled field." },
	"input-hover": { group: "Component", use: "The edge of a form control while hovered." },
	"control-border": { group: "Component", use: "The edge of buttons and other controls." },
	"tab-active": { group: "Component", use: "The selected tab's fill." },
	"switch-off": { group: "Component", use: "A switch's track when off." },
	"switch-thumb": { group: "Component", use: "A switch's thumb." },
	tooltip: { group: "Component", use: "Tooltip fill." },
	"tooltip-foreground": { group: "Component", use: "Tooltip text." },
	skeleton: { group: "Component", use: "Loading placeholders." },
	overlay: { group: "Component", use: "The scrim behind dialogs, sheets and drawers." },
};

// Where things stack. ui-sdk popups, dialogs and toasts render in the top layer, so they ignore
// z-index. token-docs.test.ts fails on any z-index class that is not listed here.
export const layers = [
	{ name: "z-0", use: "Keeps a selected calendar range under its day number." },
	{ name: "z-1", use: "The navigation menu's indicator." },
	{ name: "z-10", use: "Sticky bars and parts that overlap a neighbor, like a focused toggle." },
	{ name: "z-20", use: "The /design header, above the page's own sticky bars." },
	{ name: "z-50", use: "The sidebar drawer and overlays that sit above the shell on phones." },
];

// Tailwind's defaults; the shell switches layout at md and the content column widens at lg.
export const breakpoints = [
	{ name: "sm", width: "40rem (640px)", use: "Forms go from stacked to side by side." },
	{
		name: "md",
		width: "48rem (768px)",
		use: "The sidebar becomes a fixed column; below it, a drawer.",
	},
	{ name: "lg", width: "64rem (1024px)", use: "Two-column specimens and wider tables." },
];
