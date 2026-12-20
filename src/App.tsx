// Frame's app shell: sidebar, a quiet top bar and an empty main area.
import { AppSidebar } from "@/components/app-sidebar";
import { FrameMark } from "@/components/frame-mark";
import { StatusCard } from "@/components/status-card";
import { ThemeMenu } from "@/components/theme-menu";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export function App() {
	return (
		<SidebarProvider>
			<AppSidebar />
			<SidebarInset>
				<header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 bg-background/90 px-3 backdrop-blur-sm md:px-5">
					<SidebarTrigger className="-ml-1.5 text-muted-foreground md:hidden" />
					<span className="text-sm font-medium text-muted-foreground">Home</span>
					<div className="ml-auto">
						<ThemeMenu />
					</div>
				</header>
				<div className="flex flex-1 flex-col items-center justify-center px-6 pb-[12vh] text-center">
					<FrameMark className="mb-6 size-9 text-primary-active" />
					<p className="mb-3 text-eyebrow font-semibold text-link uppercase">Acme Workspace</p>
					<h1 className="font-heading text-4xl font-normal tracking-tight text-balance md:text-display">
						Welcome back, Sam
					</h1>
					<p className="mt-3 max-w-md text-base text-pretty text-muted-foreground">
						Nothing here yet. Your workspace will fill in as Frame grows.
					</p>
					<div className="mt-10 flex w-full justify-center">
						<StatusCard />
					</div>
				</div>
			</SidebarInset>
		</SidebarProvider>
	);
}
