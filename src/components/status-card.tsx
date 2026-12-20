// A small card that calls GET /api/status through TanStack Query and shows its
// loading, error and success states.
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getStatus } from "@/lib/api";

const time = new Intl.DateTimeFormat(undefined, {
	hour: "numeric",
	minute: "2-digit",
	second: "2-digit",
});

export function StatusCard() {
	const status = useQuery({ queryKey: ["status"], queryFn: getStatus });

	return (
		<section
			aria-labelledby="status-title"
			aria-busy={status.isPending}
			className="w-full max-w-sm rounded-2xl border border-border bg-card px-5 py-4 text-left shadow-[0_1px_2px_oklch(0_0_0/0.04)]"
		>
			<div className="flex items-center gap-2">
				<span
					aria-hidden="true"
					className={
						status.isError
							? "size-2 rounded-full bg-destructive"
							: status.isSuccess
								? "size-2 rounded-full bg-primary"
								: "size-2 animate-pulse rounded-full bg-muted-foreground/50"
					}
				/>
				<h2
					id="status-title"
					className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
				>
					API
				</h2>
			</div>

			<div role="status" className="mt-2.5 min-h-[3.25rem]">
				{status.isPending && (
					<>
						<span className="sr-only">Checking the API…</span>
						<Skeleton className="h-5 w-40 bg-foreground/10" />
						<Skeleton className="mt-2 h-4 w-28 bg-foreground/10" />
					</>
				)}
				{status.isError && (
					<div className="flex items-start justify-between gap-4">
						<div>
							<p className="font-medium">Couldn’t reach the API</p>
							<p className="mt-0.5 text-sm text-muted-foreground">Try again in a moment.</p>
						</div>
						<Button
							variant="outline"
							className="h-10 shrink-0 px-3.5 md:h-8 md:px-3"
							onClick={() => status.refetch()}
							disabled={status.isFetching}
						>
							Retry
						</Button>
					</div>
				)}
				{status.isSuccess && (
					<>
						<p className="font-heading text-xl leading-snug">{status.data.message}</p>
						<p className="mt-0.5 text-sm text-muted-foreground">
							Answered at{" "}
							<time dateTime={status.data.servedAt}>
								{time.format(new Date(status.data.servedAt))}
							</time>
						</p>
					</>
				)}
			</div>
		</section>
	);
}
