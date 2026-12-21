// What shows when a screen fails. After a deploy the usual cause is a file that is gone, and
// that one reloads by itself.
import { TriangleAlertIcon } from "lucide-react";
import { useEffect } from "react";

import { StateScreen } from "@/components/state-screen";
import { Button } from "@/components/ui/button";
import { isLostFile, reloadOnce } from "@/lib/stale-build";

export function ErrorScreen({ error }: { error: unknown }) {
	useEffect(() => {
		if (isLostFile(error)) {
			reloadOnce();
		}
	}, [error]);
	return (
		<div className="px-6 py-10">
			<StateScreen
				icon={TriangleAlertIcon}
				heading="h1"
				title="Something went wrong"
				description="Reload the page to try again."
			>
				<Button variant="outline" onClick={() => location.reload()}>
					Reload
				</Button>
			</StateScreen>
		</div>
	);
}
