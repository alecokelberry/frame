// A port nothing is using right now. Sessions on this Mac can run `pnpm review` or `pnpm lighthouse`
// at the same time, so a fixed port would send one session's browser to another session's server.
import { createServer } from "node:net";

export function freePort(): Promise<number> {
	return new Promise((resolve, reject) => {
		const server = createServer();
		server.on("error", reject);
		server.listen(0, () => {
			const address = server.address();
			server.close(() => {
				if (address !== null && typeof address === "object") {
					resolve(address.port);
				} else {
					reject(new Error("No free port"));
				}
			});
		});
	});
}
