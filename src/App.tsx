// Frame's app shell: sidebar, a quiet top bar named after the page, and the page itself.
import { Outlet, useMatches, useParams } from "@tanstack/react-router";
import { useEffect } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { NewIssueProvider } from "@/components/new-issue";
import { SearchProvider } from "@/components/search";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useIssuesQuery } from "@/lib/issues";

export function App() {
	const title = useMatches({
		select: (matches) => matches.findLast((match) => match.staticData.title)?.staticData.title,
	});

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
						<header className="sticky top-0 z-10 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
							<div className="flex h-14 items-center gap-2 px-3 md:px-5">
								<SidebarTrigger className="-ml-1.5 text-muted-foreground md:hidden" />
								<span className="text-sm font-medium text-muted-foreground">{title}</span>
								<div className="ml-auto">
									<ThemeToggle />
								</div>
							</div>
						</header>
						<Outlet />
					</SidebarInset>
				</SearchProvider>
			</NewIssueProvider>
		</SidebarProvider>
	);
}
