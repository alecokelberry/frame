// Frame's app shell: sidebar, a quiet top bar named after the page, and the page itself.
import { Outlet, useMatches, useParams } from "@tanstack/react-router";
import { lazy, Suspense, useEffect } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { NewIssueProvider } from "@/components/new-issue";
import { SearchProvider } from "@/components/search";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useFirstInput } from "@/hooks/use-first-input";
import { useScrolled } from "@/hooks/use-scrolled";
import { useIssuesQuery } from "@/lib/issues";

// Toasts only follow an action, so their code downloads at the first one.
// If it can't download (offline, or replaced by a deploy), the app carries on without toasts.
const Toaster = lazy(async () => {
	try {
		return { default: (await import("@/components/ui/toast")).Toaster };
	} catch {
		return { default: () => <></> };
	}
});

export function App() {
	const title = useMatches({
		select: (matches) => matches.findLast((match) => match.staticData.title)?.staticData.title,
	});

	// The page has its own heading; the top bar repeats it only once that has scrolled away.
	const scrolled = useScrolled(56);

	const used = useFirstInput();

	const issueId = useParams({ strict: false }).issueId;
	const { data: issues, isPending } = useIssuesQuery();
	const issueTitle = issues?.find((issue) => issue.id === issueId)?.title;
	// An issue's title can't be known until the list loads, and isn't "not found" before then.
	const pageTitle = issueId ? (issueTitle ?? (isPending ? undefined : "Issue not found")) : title;
	useEffect(() => {
		document.title = pageTitle ? `${pageTitle} · Frame` : "Frame";
	}, [pageTitle]);

	return (
		<SidebarProvider>
			<NewIssueProvider>
				<SearchProvider>
					<AppSidebar />
					<SidebarInset>
						<header
							data-scrolled={scrolled || undefined}
							className="group/header sticky top-0 z-10 border-b border-transparent bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md transition-colors duration-(--duration-base) data-scrolled:border-border"
						>
							<div className="flex h-14 items-center gap-2 px-3 md:px-5">
								<SidebarTrigger className="-ml-1.5 text-muted-foreground md:hidden" />
								<span className="translate-y-1 text-sm font-medium opacity-0 transition-[opacity,translate] duration-(--duration-base) ease-out group-data-scrolled/header:translate-y-0 group-data-scrolled/header:opacity-100">
									{title}
								</span>
								<div className="ml-auto">
									<ThemeToggle />
								</div>
							</div>
						</header>
						{/* Named for view transitions (index.css), so only the page changes and the shell holds still. */}
						<div className="flex flex-1 flex-col [view-transition-name:page]">
							<Outlet />
						</div>
					</SidebarInset>
					{used && (
						<Suspense>
							<Toaster />
						</Suspense>
					)}
				</SearchProvider>
			</NewIssueProvider>
		</SidebarProvider>
	);
}
