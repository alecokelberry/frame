// Frame's app shell: sidebar, a quiet top bar named after the page, and the page itself.
import { Outlet, useMatches } from "@tanstack/react-router";

import { AppSidebar } from "@/components/app-sidebar";
import { NewIssueProvider } from "@/components/new-issue";
import { SearchProvider } from "@/components/search";
import { ThemeMenu } from "@/components/theme-menu";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export function App() {
	const title = useMatches({
		select: (matches) => matches.findLast((match) => match.staticData.title)?.staticData.title,
	});

	return (
		<SidebarProvider>
			<NewIssueProvider>
				<SearchProvider>
					<AppSidebar />
					<SidebarInset>
						<header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 bg-background/90 px-3 backdrop-blur-sm md:px-5">
							<SidebarTrigger className="-ml-1.5 text-muted-foreground md:hidden" />
							<span className="text-sm font-medium text-muted-foreground">{title}</span>
							<div className="ml-auto">
								<ThemeMenu />
							</div>
						</header>
						<Outlet />
					</SidebarInset>
				</SearchProvider>
			</NewIssueProvider>
		</SidebarProvider>
	);
}
