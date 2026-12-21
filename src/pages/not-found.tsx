// What a web address that matches no screen shows: a way back, instead of a bare "Not Found".
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader } from "@/components/ui/empty";

export function NotFound() {
	return (
		<Empty className="mx-auto mt-16 max-w-md border-0">
			<EmptyHeader>
				<h1 className="font-heading text-2xl font-normal tracking-tight">Page not found</h1>
				<EmptyDescription>
					There is nothing at this address. It may have moved or been mistyped.
				</EmptyDescription>
			</EmptyHeader>
			<EmptyContent>
				<Button render={<Link to="/issues" />}>Go to Issues</Button>
			</EmptyContent>
		</Empty>
	);
}
