// What a web address that matches no screen shows: a way back, instead of a bare "Not Found".
import { Link } from "@tanstack/react-router";
import { CompassIcon } from "lucide-react";

import { StateScreen } from "@/components/state-screen";
import { Button } from "@/components/ui/button";

export function NotFound() {
	return (
		<StateScreen
			icon={CompassIcon}
			heading="h1"
			title="Page not found"
			description="There is nothing at this address. It may have moved or been mistyped."
			className="mt-16"
		>
			<Button render={<Link to="/issues" />}>Go to Issues</Button>
		</StateScreen>
	);
}
