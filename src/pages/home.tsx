// The home page: a quiet welcome and the API status card.
import { FrameMark } from "@/components/frame-mark";
import { StatusCard } from "@/components/status-card";

export function HomePage() {
	return (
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
	);
}
